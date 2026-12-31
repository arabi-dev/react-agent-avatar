import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group, Mesh, Vector3 } from 'three';
import { shade } from '../../color';
import type { AvatarFullConfig, EyeStyle } from '../../types';
import { ellipse, join, type P2, type P3, quad, type Surface } from '../geo';
import { useLook } from '../look';
import { Ball, Dot, Patch, Solid, useOwned } from '../prims';
import { eyeball, eyeMaterial, lidGeometry } from './eyes';
import { addSweep, Builder } from './form';
import { bell, clamp, mix, smooth } from './sdf';
import { beardLine, beardMask, earGeometry, EYE, furGeometry, MOUTH_Y, skullGeometry, skullOf } from './skull';

type C = AvatarFullConfig;
interface P {
  c: C;
}

const SIDES = [-1, 1] as const;

export function Skull({ c }: P) {
  return <Solid geometry={skullGeometry(c)} color={c.faceColor} kind="skin" />;
}

/** Where an ear joins the head. */
export function earAt(c: C): { x: number; size: number } {
  const s = skullOf(c);
  let x = 45;
  while (x > 20 && s.form(x, -4, -3) > 0) x -= 0.5;
  return { x, size: c.earSize === 'big' ? 1.2 : 0.86 };
}

export function Ears({ c }: P) {
  const { x, size } = earAt(c);
  return (
    <>
      {SIDES.map((k) => (
        <Solid key={k} geometry={earGeometry()} position={[k * (x - 0.4), -4, -3]} rotation={[0, k * -0.35, 0]} scale={[k * size, size, size]} color={shade(c.faceColor, -0.04)} kind="skin" />
      ))}
    </>
  );
}

interface LineSpec {
  s: Surface;
  pts: P2[];
  /** Width along the line, from 0 to 1. */
  w: (t: number) => number;
  /** Thickness relative to the width. */
  flat?: number;
  lift?: number;
  relief?: (a: number, t: number) => number;
}

const front = (p: Vector3): Vector3 => p.clone().setY(0).setZ(p.z + 12).normalize();

/** Line of changing width lying on the face: a brow, a lip, a moustache. */
function Line({ s, pts, w, flat = 0.6, lift = 0, relief, color, kind }: LineSpec & { color: string; kind: 'hair' | 'lip' | 'rubber' }) {
  const g = useOwned(
    () => {
      const b = new Builder();
      addSweep(b, pts.map(([x, y]): P3 => [x, y, s(x, y) + lift]), { r: w, flat, relief, up: front, rows: 34, seg: 14 });
      return b.build();
    },
    `${JSON.stringify(pts)}|${lift}|${flat}|${[0, 0.25, 0.5, 0.75, 1].map(w).join()}`,
    s,
  );
  return <Solid geometry={g} color={color} kind={kind} />;
}

/** Swells in the middle and thins out to both ends. */
const taper = (w: number, end = 0.25) => (t: number) => w * mix(end, 1, Math.sin(Math.PI * clamp(t)) ** 0.7);

// ---------------------------------------------------------------- eyes

interface EyeSpec {
  /** Angles in radians: how far the lids are open above and below the middle. */
  up: number;
  low: number;
  /** Size of the iris on the eyeball. */
  iris: number;
  /** Tilt of the opening: up towards the temples. */
  slant?: number;
  look?: number;
  /** Stretches the eye. */
  tall?: number;
}

const EYES: Record<EyeStyle, EyeSpec> = {
  circle: { up: 0.62, low: 0.56, iris: 0.6 },
  oval: { up: 0.8, low: 0.66, iris: 0.6, tall: 1.12 },
  wide: { up: 1.02, low: 0.86, iris: 0.5 },
  lashes: { up: 0.74, low: 0.56, iris: 0.64, slant: 0.12 },
  sleepy: { up: 0.14, low: 0.6, iris: 0.6, slant: -0.06 },
  side: { up: 0.64, low: 0.56, iris: 0.56, look: 0.48 },
  wink: { up: 0.62, low: 0.56, iris: 0.6 },
  smile: { up: 0, low: 0, iris: 0.6 },
  happy: { up: 0, low: 0, iris: 0.6 },
  closed: { up: 0, low: 0, iris: 0.6 },
};

/** Lashes along the edge of a lid, on a unit eyeball: a dark line that thickens outwards. */
function lashGeometry(k: number, long: boolean, bend: number, key: string) {
  const make = () => {
    const b = new Builder();
    const at = (a: number, r = 1.1): P3 => {
      const e = bend * Math.cos(a) ** 1.2;
      return [Math.sin(a) * r * Math.cos(e), Math.sin(e) * r, Math.cos(a) * r * Math.cos(e)];
    };
    const pts = Array.from({ length: 13 }, (_, i) => at(-1.22 + (2.44 * i) / 12));
    addSweep(b, pts, { r: (t) => 0.085 * (0.35 + 0.65 * smooth(0, 0.7, k > 0 ? t : 1 - t)) * Math.sqrt(Math.sin(Math.PI * clamp(t, 0.02, 0.98))), rows: 26, seg: 8 });
    if (long) {
      for (const a of [0.35, 0.68, 1.0]) {
        const p = at(k * a, 1.1);
        const q = at(k * (a + 0.2), 1.42);
        addSweep(b, [p, [(p[0] + q[0]) / 2 + k * 0.03, (p[1] + q[1]) / 2 + 0.05, (p[2] + q[2]) / 2 + 0.04], [q[0], q[1] + 0.3, q[2]]], { r: (t) => 0.055 * (1 - t) + 0.006, rows: 8, seg: 6 });
      }
    }
    return b.build();
  };
  return { make, key: `${k}|${long}|${bend}|${key}` };
}

function Lash({ k, long = false, bend = 0 }: { k: number; long?: boolean; bend?: number }) {
  const { make, key } = lashGeometry(k, long, bend, 'lash');
  return <Solid geometry={useOwned(make, key)} color="#1B1412" kind="rubber" />;
}

function Eye({ c, k, spec, shut }: P & { k: 1 | -1; spec: EyeSpec; shut?: number }) {
  const s = skullOf(c).surface;
  const { animated, pointer } = useLook();
  const ball = useRef<Mesh>(null);
  const upper = useRef<Group>(null);
  const woman = c.sex === 'woman';
  const closed = shut !== undefined;
  const z = s(EYE.x, EYE.y) - EYE.r * (closed ? 0.74 : 0.6);
  const look = spec.look ?? 0;
  const opened = -spec.up;
  useFrame(({ clock }) => {
    if (closed || !ball.current || !upper.current) return;
    const t = clock.elapsedTime % 4.2;
    const blink = animated && t < 0.18 ? Math.sin((t / 0.18) * Math.PI) : 0;
    upper.current.rotation.x = mix(opened, spec.low * 0.9, blink);
    const { x, y } = animated && pointer?.current ? pointer.current : { x: 0, y: 0 };
    ball.current.rotation.set(y * 0.22 + 0.02, look + x * 0.32 - k * 0.03, 0);
  });
  const skin = shade(c.faceColor, closed ? -0.09 : -0.05);
  return (
    <group position={[k * EYE.x, EYE.y, z]} scale={[EYE.r, EYE.r * (spec.tall ?? 1), EYE.r]} rotation={[0, k * 0.16, k * (spec.slant ?? (woman ? 0.1 : 0.03))]}>
      {!closed && <mesh ref={ball} geometry={eyeball()} material={eyeMaterial(c.eyeColor, spec.iris)} rotation={[0.02, look - k * 0.03, 0]} receiveShadow dispose={null} />}
      {!closed && <Ball at={[0.2 + look * 0.8, 0.27, 0.955 - look * 0.2]} r={[0.13, 0.13, 0.05]} color="#FFFFFF" flat />}
      {!closed && <Ball at={[-0.15 + look * 0.8, -0.2, 0.975 - look * 0.2]} r={[0.055, 0.055, 0.02]} color="#FFFFFF" flat opacity={0.7} />}
      {/* A shut lid comes down over the whole eye; an open one is tilted back. */}
      <group ref={upper} rotation={[closed ? 0.62 : opened, 0, 0]}>
        <Solid geometry={lidGeometry()} color={skin} kind="skin" />
        {!closed && <Lash k={k} long={c.eyeStyle === 'lashes'} />}
      </group>
      <group rotation={[closed ? 0.5 : spec.low, 0, 0]} scale={[0.955, -0.955, 0.955]}>
        <Solid geometry={lidGeometry()} color={c.faceColor} kind="skin" />
      </group>
      {closed && <Lash k={k} bend={shut} long={woman} />}
    </group>
  );
}

export function Eyes({ c }: P) {
  const spec = EYES[c.eyeStyle] ?? EYES.circle;
  // Which way the line of a shut eye curves: up when laughing, down when at rest.
  const shut = { smile: 0.3, happy: -0.5, closed: -0.34 }[c.eyeStyle as 'smile' | 'happy' | 'closed'];
  return (
    <>
      {SIDES.map((k) => (
        <Eye key={k} c={c} k={k} spec={spec} shut={c.eyeStyle === 'wink' && k === 1 ? 0.28 : shut} />
      ))}
    </>
  );
}

export function EyeBrows({ c }: P) {
  if (c.eyeBrowStyle === 'none') return null;
  const s = skullOf(c).surface;
  const y = EYE.y + 13.2;
  const w = { thick: 3, thin: 1.1 }[c.eyeBrowStyle as 'thick' | 'thin'] ?? (c.sex === 'woman' ? 1.55 : 2.2);
  const color = shade(c.hairColor, -0.22);
  const strand = (a: number, t: number) => 0.1 * w * Math.cos(a * 5 + t * 14);
  if (c.eyeBrowStyle === 'unibrow') {
    const pts = join(quad([-22, y - 3], [-13, y + 3.5], [-4, y - 1], 6), quad([-4, y - 1], [0, y - 2.5], [4, y - 1], 4), quad([4, y - 1], [13, y + 3.5], [22, y - 3], 6));
    return <Line s={s} pts={pts} w={(t) => 2.2 * (0.7 + 0.5 * bell(Math.abs(t - 0.5), 0.2, 0.14)) * Math.min(1, 0.2 + 6 * Math.min(t, 1 - t))} flat={0.7} lift={0.4} relief={strand} color={color} kind="hair" />;
  }
  return (
    <>
      {SIDES.map((k) => {
        const inner = k * 5.5;
        const outer = k * 22;
        const mid = k * 15;
        const line = (a: number, b: number, d: number) => quad([inner, y + a], [mid, y + b], [outer, y + d], 8);
        const pts = {
          raised: line(2, 10, 0),
          angry: line(-3.8, 2.5, 3.4),
          sad: line(3.2, 2.6, -4.2),
          thin: line(-0.5, 7, -2.4),
        }[c.eyeBrowStyle as 'raised' | 'angry' | 'sad' | 'thin'] ?? line(-0.8, 5, -2.6);
        // Full at the nose, thin at the temple.
        return <Line key={k} s={s} pts={pts} w={(t) => w * Math.min(1, 0.45 + 5 * t) * (1 - 0.8 * smooth(0.45, 1, t))} flat={0.7} lift={0.35} relief={strand} color={color} kind="hair" />;
      })}
    </>
  );
}

// ---------------------------------------------------------------- mouth

/** An open mouth: dark inside, with teeth and tongue, framed by lips. */
function OpenMouth({ s, top, low, lip, teeth, tongue, thick }: { s: Surface; top: P2[]; low: P2[]; lip: string; teeth?: number; tongue?: number; thick: number }) {
  const outline = join(top, [...low].reverse());
  const half = Math.abs(top[0][0]);
  // Teeth hang from the upper lip and stop short of the corners.
  const cut = teeth ? join(top.map(([x, y]): P2 => [x * 0.93, y - 0.3]), [...top].reverse().map(([x, y]): P2 => [x * 0.93, y - teeth * Math.sqrt(Math.max(0.05, 1 - (x / half) ** 2)) - 0.3])) : undefined;
  const bottom = low[Math.floor(low.length / 2)][1];
  return (
    <>
      <Patch s={s} pts={outline} lift={0.15} rings={6} color="#4A0F18" kind="lip" />
      {cut && <Patch s={s} pts={cut} lift={0.55} rings={5} rim={0.4} color="#FFFFFF" kind="plastic" />}
      {tongue && <Dot s={s} x={0} y={bottom + 2.2} rx={half * 0.55} ry={tongue} depth={1.3} lift={0.1} color="#E0637A" kind="lip" />}
      <Line s={s} pts={top} w={taper(thick, 0.45)} flat={0.85} lift={0.25} color={lip} kind="lip" />
      <Line s={s} pts={low} w={taper(thick * 1.25, 0.4)} flat={0.85} lift={0.25} color={lip} kind="lip" />
    </>
  );
}

export function Mouth({ c }: P) {
  const base = skullOf(c).surface;
  const beard = c.facialHairStyle === 'beard' || c.facialHairStyle === 'longBeard';
  const s = base;
  const m = MOUTH_Y;
  const woman = c.sex === 'woman';
  const painted = c.mouthStyle === 'lipstick';
  // Lips are a rosier version of the skin.
  const lip = painted ? '#C2185B' : blend(c.faceColor, woman ? '#C4495A' : '#A8524A', woman ? 0.5 : beard ? 0.45 : 0.3);
  const thick = (woman ? 1.55 : 1.15) * (painted ? 1.15 : 1);

  /** Closed lips around a line. */
  const closed = (pts: P2[], full = 1) => {
    const w = thick * full;
    return (
      <>
        <Line s={s} pts={pts.map(([x, y], i): P2 => [x * 0.94, y + w * 0.95 - (i === (pts.length - 1) / 2 ? w * 0.25 : 0)])} w={taper(w, 0.2)} flat={0.8} color={lip} kind="lip" />
        <Line s={s} pts={pts.map(([x, y]): P2 => [x * 0.8, y - w * 1.15])} w={taper(w * 1.35, 0.15)} flat={0.85} color={lip} kind="lip" />
        <Line s={s} pts={pts} w={taper(0.6, 0.35)} flat={0.8} lift={w * 0.5} color={shade(lip, -0.62)} kind="rubber" />
      </>
    );
  };
  switch (c.mouthStyle) {
    case 'laugh':
      return <OpenMouth s={s} lip={lip} thick={thick} teeth={4.4} tongue={3.4} top={quad([-12.5, m + 4], [0, m + 0.5], [12.5, m + 4], 14)} low={quad([-12.5, m + 4], [0, m - 18], [12.5, m + 4], 14)} />;
    case 'grin':
      return <OpenMouth s={s} lip={lip} thick={thick} teeth={6.6} top={quad([-13, m + 4], [0, m - 1.5], [13, m + 4], 14)} low={quad([-13, m + 4], [0, m - 11.5], [13, m + 4], 14)} />;
    case 'open':
      return <OpenMouth s={s} lip={lip} thick={thick} teeth={2.4} tongue={2.6} top={quad([-7, m], [0, m + 6.5], [7, m], 12)} low={quad([-7, m], [0, m - 13], [7, m], 12)} />;
    case 'surprised':
      return <OpenMouth s={s} lip={lip} thick={thick * 1.1} top={ellipse(0, m - 1.5, 4.3, 5, 12, Math.PI, 0)} low={ellipse(0, m - 1.5, 4.3, 5.6, 12, Math.PI, Math.PI * 2)} />;
    case 'tongue':
      return (
        <>
          <OpenMouth s={s} lip={lip} thick={thick} teeth={3} top={quad([-11.5, m + 3.5], [0, m + 0.5], [11.5, m + 3.5], 14)} low={quad([-11.5, m + 3.5], [0, m - 13], [11.5, m + 3.5], 14)} />
          <Ball at={[1, m - 7, s(0, m - 6) + 1.2]} r={[5, 6.4, 2.3]} rot={[0.35, 0, 0.06]} color="#EC6F86" kind="lip" />
          <Ball at={[1.1, m - 6.4, s(0, m - 6) + 2.9]} r={[0.5, 4.2, 0.9]} rot={[0.35, 0, 0.06]} color="#C94F68" kind="lip" />
        </>
      );
    case 'smirk':
      return closed(join(quad([-9, m - 1], [-2, m - 3.2], [3, m - 1.6], 6), quad([3, m - 1.6], [8, m + 0.4], [11.5, m + 4], 6)));
    case 'frown':
      return closed(quad([-9, m - 4], [0, m + 3.5], [9, m - 4], 12));
    case 'neutral':
      return closed(quad([-8.5, m - 0.8], [0, m - 0.2], [8.5, m - 0.8], 12));
    case 'peace':
      return closed(quad([-7, m + 0.6], [0, m - 3], [7, m + 0.6], 12), 1.1);
    case 'lipstick':
      return closed(quad([-10, m + 1.8], [0, m - 3.4], [10, m + 1.8], 12), 1.15);
    default:
      return closed(quad([-11, m + 3.6], [0, m - 6.4], [11, m + 3.6], 12));
  }
}

function blend(a: string, b: string, t: number): string {
  const n = (h: string) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
  if (!/^#[0-9a-f]{6}$/i.test(a)) return b;
  const [p, q] = [n(a), n(b)];
  return `#${p.map((v, i) => Math.round(mix(v, q[i], t)).toString(16).padStart(2, '0')).join('')}`;
}

// ---------------------------------------------------------------- facial hair

function Moustache({ c, color, curl = false }: P & { color: string; curl?: boolean }) {
  const s = skullOf(c).surface;
  const strand = (a: number, t: number) => 0.32 * Math.sin(a * 4 + t * 9);
  return (
    <>
      {SIDES.map((k) => {
        const pts: P2[] = curl
          ? [[k * 0.4, -19], [k * 7, -19.5], [k * 14, -22.5], [k * 19.5, -21.5], [k * 21, -17], [k * 18, -15]]
          : [[k * 0.4, -18.6], [k * 6, -19], [k * 11.5, -22], [k * 15, -27]];
        return <Line key={k} s={s} pts={pts} w={(t) => (curl ? 2.9 : 3.4) * (0.72 + 0.4 * bell(t, 0.3, 0.25)) * (1 - 0.92 * smooth(curl ? 0.35 : 0.45, 1, t))} flat={0.7} lift={0.9} relief={strand} color={color} kind="hair" />;
      })}
    </>
  );
}

export function FacialHair({ c }: P) {
  const color = c.hairColor;
  const s = skullOf(c).surface;
  switch (c.facialHairStyle) {
    case 'beard':
      return (
        <>
          <Solid geometry={furGeometry(c, 'beard', (d) => beardMask(d, beardLine), 3.6, 7)} color={color} kind="hair" />
          <Moustache c={c} color={color} />
        </>
      );
    case 'longBeard':
      return (
        <>
          <Solid geometry={furGeometry(c, 'longBeard', (d) => beardMask(d, beardLine), 4.4, 34)} color={color} kind="hair" />
          <Moustache c={c} color={color} />
        </>
      );
    case 'mustache':
      return <Moustache c={c} color={color} />;
    case 'goatee':
      return (
        <>
          <Solid geometry={furGeometry(c, 'goatee', (d) => beardMask(d, beardLine) * smooth(0.42, 0.26, Math.abs(d.x)), 3.6, 7)} color={color} kind="hair" />
          <Moustache c={c} color={color} />
        </>
      );
    case 'handlebar':
      return <Moustache c={c} color={color} curl />;
    case 'chinstrap':
      return <Solid geometry={furGeometry(c, 'chinstrap', (d) => beardMask(d, (a) => -0.84 + 0.86 * smooth(0.5, 1.5, Math.abs(a))), 2)} color={color} kind="hair" />;
    case 'soulPatch':
      return <Dot s={s} x={0} y={-33} rx={2.6} ry={3.2} depth={1.5} color={color} kind="hair" />;
    default:
      return null;
  }
}

