import { useFrame } from '@react-three/fiber';
import { type ReactNode, useRef } from 'react';
import type { Group } from 'three';
import { isLight, shade } from '../../color';
import { armPoints, type BodyGeometry, CX, dir, type Side, SIDES, Y } from '../../geometry';
import { coversBottom, sleeveSpec } from '../../parts/Clothes';
import type { AvatarFullConfig } from '../../types';
import { ellipse, loft, loftSurface, type P2, type P3, quad, type Ring, type Surface } from '../geo';
import { useLook } from '../look';
import { Ball, Band, Box, Cyl, Dot, Limb, Patch, Solid, Stroke } from '../prims';

type C = AvatarFullConfig;
interface P {
  c: C;
  g: BodyGeometry;
}

/** Height above the ground of a 2D drawing height. */
export const H = (y: number) => Y.ground - y;
const S = Y.shoulder;
const depthOf = (rx: number) => Math.max(17, rx * 0.52);

/** Rings of the torso from `bottomY` up to the neck, `extra` wider than the body. */
export function torsoRings(g: BodyGeometry, bottomY: number = Y.hem, extra = 0): Ring[] {
  const { sh, wh, hh, belly } = g;
  const ring = (y: number, rx: number, rz = depthOf(rx), z = 0): Ring => ({ y: H(y), rx: rx + extra, rz: rz + extra, z });
  const rings: Ring[] = [];
  const hips = Math.max(wh, hh);
  if (bottomY > Y.waist + 4) {
    // Past the waist, follow the hips.
    rings.push(ring(bottomY, hips + (bottomY - Y.waist) * 0.12));
    if (bottomY > Y.hem + 4) rings.push(ring(Y.hem, hips + 1));
    rings.push(ring(Y.waist - 10, wh));
  } else {
    rings.push(ring(bottomY, wh));
  }
  const mid = (S + Y.waist) / 2 + 10;
  rings.push(ring(mid, (sh + wh) / 2 + belly * 0.6, depthOf((sh + wh) / 2) + belly * 0.7, belly * 0.5));
  rings.push(ring(S + 18, sh));
  rings.push(ring(S + 5, sh - 5, depthOf(sh) * 0.94));
  rings.push(ring(S, sh - 15, depthOf(sh) * 0.8));
  rings.push({ y: H(S - 4), rx: 13 + extra, rz: 12 + extra });
  return rings;
}

interface Shape {
  key: string;
  rings: Ring[];
  surface: Surface;
}
const shapes = new Map<string, Shape>();

/** Torso rings and their front surface, shared by every avatar of the same build. */
export function torsoShape(g: BodyGeometry, bottomY: number = Y.hem, extra = 0): Shape {
  const key = `${g.sh}|${g.wh}|${g.hh}|${g.belly}|${bottomY}|${extra}`;
  let s = shapes.get(key);
  if (!s) {
    const rings = torsoRings(g, bottomY, extra);
    s = { key, rings, surface: loftSurface(rings) };
    shapes.set(key, s);
  }
  return s;
}

function ringAt(rings: Ring[], y: number, extra: number): Ring {
  let i = 0;
  while (i < rings.length - 2 && y > rings[i + 1].y) i++;
  const a = rings[i];
  const b = rings[i + 1];
  const t = Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y || 1)));
  return { y, rx: a.rx + (b.rx - a.rx) * t + extra, rz: a.rz + (b.rz - a.rz) * t + extra, z: (a.z ?? 0) + ((b.z ?? 0) - (a.z ?? 0)) * t };
}

/** A band around the torso between two drawing heights (ribbing, a belt, a stripe). */
function TorsoBand({ shape, from, to, color, extra = 0.9 }: { shape: Shape; from: number; to: number; color: string; extra?: number }) {
  const lo = H(Math.max(from, to));
  const hi = H(Math.min(from, to));
  const rings = [ringAt(shape.rings, lo, extra), ringAt(shape.rings, (lo + hi) / 2, extra), ringAt(shape.rings, hi, extra)];
  return <Solid geometry={loft(`band|${shape.key}|${from}|${to}|${extra}`, rings)} color={color} outline={false} />;
}

/** Point of a 2D drawing position on the torso: x from the centre, y as in the 2D avatar. */
const t2 = (x: number, y: number): P2 => [x, H(y)];

export function Neck({ c, short = false }: { c: C; short?: boolean }) {
  return <Limb a={[0, H(short ? Y.neck + 14 : S + 8), 0]} b={[0, H(Y.neck - 8), 0]} ra={9.5} color={c.faceColor} />;
}

export function GroundShadow() {
  return (
    <mesh position={[0, 1, 4]} rotation={[-Math.PI / 2, 0, 0]} scale={[72, 34, 1]} dispose={null}>
      <circleGeometry args={[1, 40]} />
      <meshBasicMaterial color="#000000" transparent opacity={0.12} depthWrite={false} />
    </mesh>
  );
}

// ---------------------------------------------------------------- arms

const len3 = (a: P3, b: P3) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
const lerp3 = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Shoulder, elbow and wrist of one arm. The 2D pose gives x and y; depth is added here. */
export function armPoints3(g: BodyGeometry, side: Side): P3[] {
  const s = dir(side);
  const [sh, el, wr] = armPoints(g, side).map((p): P3 => [p.x - CX, H(p.y), 0]);
  const chest = depthOf(g.sh) + g.belly * 0.6;
  const holdingHere = side === g.holding;
  const straight = g.pose === 'standing' || (g.pose === 'wave' && side === 'left') || (holdingHere && (g.pose === 'hips' || g.pose === 'pockets'));
  if (straight) {
    if (holdingHere) {
      // Bend the forearm forward so the item is held in front of the body.
      const fore = len3(el, wr);
      el[2] = -2;
      return [sh, el, [el[0] - s * 3, el[1] - fore * 0.3, fore * 0.95]];
    }
    wr[2] = 3;
    return [sh, el, wr];
  }
  switch (g.pose) {
    case 'wave':
    case 'raised':
      el[2] = 3;
      wr[2] = 8;
      break;
    case 'hips':
      el[2] = -8;
      wr[2] = 8;
      break;
    case 'pockets':
      el[2] = -4;
      wr[2] = depthOf(g.hh) * 0.75;
      break;
    case 'crossed':
      el[2] = 12;
      wr[2] = chest + g.armW * (side === 'right' ? 1.1 : 0.55);
      break;
  }
  return [sh, el, wr];
}

/** Hand centre: the wrist pushed a little further along the forearm. */
export function handCenter3(g: BodyGeometry, side: Side): P3 {
  const [, el, wr] = armPoints3(g, side);
  const l = len3(el, wr) || 1;
  return lerp3(el, wr, 1 + 7 / l);
}

/** The first `t` (0..1) of a line of points, measured by length. */
function partial3(pts: P3[], t: number): P3[] {
  const segs = pts.slice(1).map((p, i) => len3(pts[i], p));
  let remaining = segs.reduce((a, b) => a + b, 0) * Math.max(0, Math.min(1, t));
  const out = [pts[0]];
  for (let i = 0; i < segs.length; i++) {
    if (remaining >= segs[i]) {
      out.push(pts[i + 1]);
      remaining -= segs[i];
    } else {
      out.push(lerp3(pts[i], pts[i + 1], remaining / segs[i]));
      break;
    }
  }
  return out;
}

function Chain({ pts, r, color }: { pts: P3[]; r: number; color: string }) {
  return (
    <>
      {pts.slice(1).map((p, i) => (
        <Limb key={`${i}${p.join()}`} a={pts[i]} b={p} ra={r} color={color} />
      ))}
    </>
  );
}

/** A waving arm swings from the shoulder when the avatar is animated. */
export function Swing({ pivot, on, children }: { pivot: P3; on: boolean; children: ReactNode }) {
  const ref = useRef<Group>(null);
  const { animated } = useLook();
  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.z = on && animated ? Math.sin(clock.elapsedTime * 6) * 0.13 : 0;
  });
  return (
    <group ref={ref} position={pivot}>
      <group position={[-pivot[0], -pivot[1], -pivot[2]]}>{children}</group>
    </group>
  );
}

export function Arms({ c, g }: P) {
  const sleeve = sleeveSpec(c);
  const r = g.armW / 2;
  return (
    <>
      {SIDES.map((side) => {
        const pts = armPoints3(g, side);
        const hand = handCenter3(g, side);
        const handHidden = g.pose === 'pockets' && side !== g.holding;
        const covered = sleeve.length > 0 ? partial3(pts, sleeve.length) : [];
        const cuff = sleeve.cuff && sleeve.length > 0.1 ? [partial3(pts, sleeve.length - 0.07), covered].map((l) => l[l.length - 1]) : undefined;
        return (
          <Swing key={side} pivot={pts[0]} on={g.pose === 'wave' && side === 'right'}>
            <Chain pts={pts} r={r} color={c.faceColor} />
            {covered.length > 1 && <Chain pts={covered} r={r + 2} color={sleeve.color} />}
            {cuff && sleeve.cuff && <Limb a={cuff[0]} b={cuff[1]} ra={r + 2.5} color={sleeve.cuff} />}
            {!handHidden && <Ball at={hand} r={r + 2} color={c.faceColor} />}
          </Swing>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------- legs and bottoms

interface Leg {
  top: P3;
  bottom: P3;
  rTop: number;
  rBottom: number;
}

function leg(g: BodyGeometry, side: Side): Leg {
  const s = dir(side);
  return {
    top: [(s * g.hh) / 2, H(Y.crotch) + 8, 0],
    bottom: [s * ((g.hh - 4) / 2 + 1), H(Y.ankle) + 2, 0],
    rTop: g.hh / 2,
    rBottom: (g.hh - 12) / 2 + 1.5,
  };
}

/** Point and radius of a leg at a 2D drawing height. */
function legAt(l: Leg, y: number): { at: P3; r: number } {
  const t = Math.max(0, Math.min(1, (l.top[1] - H(y)) / (l.top[1] - l.bottom[1])));
  return { at: lerp3(l.top, l.bottom, t), r: l.rTop + (l.rBottom - l.rTop) * t };
}

export function Legs({ c, g }: P) {
  return (
    <>
      {SIDES.map((side) => {
        const l = leg(g, side);
        return <Limb key={side} a={l.top} b={l.bottom} ra={l.rTop} rb={l.rBottom} color={c.faceColor} />;
      })}
    </>
  );
}

function Pelvis({ g, color }: { g: BodyGeometry; color: string }) {
  const d = depthOf(g.hh) + 1.2;
  const rings: Ring[] = [
    { y: H(Y.crotch + 10), rx: g.hh * 0.72, rz: d * 0.8 },
    { y: H(Y.crotch - 2), rx: g.hh + 0.8, rz: d },
    { y: H(Y.waist + 18), rx: g.hh + 1, rz: d },
    { y: H(Y.waist - 2), rx: g.wh + 1, rz: depthOf(g.wh) + 1 },
  ];
  return <Solid geometry={loft(`pelvis|${g.hh}|${g.wh}`, rings)} color={color} />;
}

/** Trouser legs down to `cutY`, with the hips. */
function Trousers({ g, color, cutY, inset = 0 }: { g: BodyGeometry; color: string; cutY: number; inset?: number }) {
  return (
    <>
      <Pelvis g={g} color={color} />
      {SIDES.map((side) => {
        const l = leg(g, side);
        const end = legAt(l, cutY);
        return <Limb key={side} a={l.top} b={end.at} ra={l.rTop + 1.6} rb={end.r + 1.6 - inset * 0.4} color={color} />;
      })}
    </>
  );
}

function Skirt({ g, color, bottomY, flare, pleat }: { g: BodyGeometry; color: string; bottomY: number; flare: number; pleat: string }) {
  const rings: Ring[] = [
    { y: H(bottomY), rx: flare, rz: flare * 0.66 },
    { y: H((bottomY + Y.waist) / 2), rx: (flare + g.wh) / 2 + 3, rz: ((flare + g.wh) / 2 + 3) * 0.64 },
    { y: H(Y.waist - 2), rx: g.wh + 1.5, rz: depthOf(g.wh) + 1.5 },
  ];
  const s = loftSurface(rings);
  return (
    <>
      <Solid geometry={loft(`skirt|${g.wh}|${bottomY}|${flare}`, rings)} color={color} />
      {[-1, 0, 1].map((k) => (
        <Stroke key={k} s={s} w={1.5} lift={0.3} color={pleat} pts={[t2(k * 12, Y.hem + 6), t2(k * 16, (Y.hem + bottomY) / 2), t2(k * 20, bottomY - 3)]} />
      ))}
    </>
  );
}

export function Bottom({ c, g }: P) {
  if (coversBottom(c)) return null;
  const color = c.bottomColor;
  const dark = shade(color, -0.2);
  const light = shade(color, 0.35);
  const style = c.bottomStyle;
  if (style === 'skirt' || style === 'longSkirt') {
    const short = style === 'skirt';
    // Under a lab coat the skirt hangs straighter, so it stays inside the coat.
    const flare = c.topStyle === 'labCoat' ? g.hh + 4 : g.hh + (short ? 14 : 20);
    return <Skirt g={g} color={color} pleat={dark} bottomY={short ? Y.crotch + 40 : Y.ankle - 14} flare={flare} />;
  }
  const cutY = style === 'shorts' ? Y.crotch + 30 : Y.ankle - 2;
  const inset = style === 'leggings' ? 4 : style === 'joggers' ? 3 : 0;
  return (
    <>
      <Trousers g={g} color={color} cutY={cutY} inset={inset} />
      {SIDES.map((side) => {
        const s = dir(side);
        const l = leg(g, side);
        const end = legAt(l, cutY);
        const knee = legAt(l, Y.knee);
        const cuffR = end.r + 1.6 - inset * 0.4;
        return (
          <group key={side}>
            {style === 'shorts' && <Cyl at={[end.at[0], end.at[1] + 1, 0]} r={cuffR + 0.9} h={3} color={dark} />}
            {(style === 'jeans' || style === 'ripped') && <Cyl at={[end.at[0], end.at[1] + 3, 0]} r={cuffR + 0.9} h={5} color={light} />}
            {style === 'joggers' && <Cyl at={[end.at[0], end.at[1] + 3, 0]} r={cuffR + 1.4} h={8} color={dark} />}
            {style === 'ripped' && (
              <>
                <Ball at={[knee.at[0], knee.at[1], knee.r + 1.2]} r={[6, 2.8, 1.6]} color={c.faceColor} outline={false} />
                <Ball at={[knee.at[0] + 2, H(Y.crotch + 14), legAt(l, Y.crotch + 14).r + 1.1]} r={[4, 1.9, 1.5]} color={c.faceColor} outline={false} />
              </>
            )}
            {style === 'cargo' && (
              <>
                <Box at={[knee.at[0] + s * (knee.r + 2.5), H(285), 0]} size={[5, 22, 15]} color={dark} />
                <Box at={[knee.at[0] + s * (knee.r + 3), H(275), 0]} size={[5.5, 7, 16.5]} color={shade(color, -0.32)} />
              </>
            )}
            {style === 'leggings' && <Limb a={[knee.at[0] + s * (knee.r - 1), H(Y.crotch + 6), 2]} b={[end.at[0] + s * (end.r - 0.5), H(Y.ankle - 10), 2]} ra={1} color={light} outline={false} opacity={0.6} />}
          </group>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------- shoes

export function Shoes({ c, g }: P) {
  const color = c.shoeColor;
  const dark = shade(color, -0.3);
  const w = g.hh;
  const hw = w / 2;
  const A = H(Y.ankle);
  const soleColor = isLight(color) ? '#D1D5DB' : '#FFFFFF';
  return (
    <>
      {SIDES.map((side) => {
        const s = dir(side);
        const x = s * ((g.hh - 4) / 2 + 3);
        // biome-ignore lint/correctness/useJsxKeyInIterable: always rendered inside the keyed <group> below.
        const foot = <Ball at={[x, A - 10, 6]} r={[hw - 3, 9.5, w * 0.52]} color={c.faceColor} />;
        const shoe = (height = 12, length = 0.62, z = 7) => <Ball at={[x, A - 21 + height, z]} r={[hw, height, w * length]} color={color} />;
        const sole = (col: string, length = 0.62, z = 7) => <Ball at={[x, A - 18, z]} r={[hw + 1, 3.6, w * length + 1]} color={col} />;
        switch (c.shoeStyle) {
          case 'boots':
            return (
              <group key={side}>
                <Limb a={[x, A - 10, 0]} b={[x, A + 26, 0]} ra={hw - 1} color={color} />
                {shoe()}
                <Cyl at={[x, A + 27, 0]} r={hw + 0.5} h={6} color={dark} />
                {sole(dark)}
              </group>
            );
          case 'formal':
            return (
              <group key={side}>
                {shoe(9.5, 0.7, 9)}
                {sole(dark, 0.7, 9)}
                <Ball at={[x - s * 2, A - 6, 18]} r={[hw * 0.4, 2, 5]} color="#FFFFFF" opacity={0.3} />
              </group>
            );
          case 'loafers':
            return (
              <group key={side}>
                {shoe(9, 0.66, 8)}
                {sole(dark, 0.66, 8)}
                <Limb a={[x - hw + 4, A - 7, 12]} b={[x + hw - 4, A - 7, 12]} ra={2} color={dark} outline={false} />
              </group>
            );
          case 'heels':
            return (
              <group key={side}>
                {foot}
                <Ball at={[x, A - 15, 14]} r={[hw - 2, 6.5, w * 0.36]} color={color} />
                <Limb a={[x, A - 20, -9]} b={[x, A - 8, -7]} ra={1.8} rb={3} color={dark} />
                <Limb a={[x - hw + 4, A - 2, 4]} b={[x + hw - 4, A - 2, 4]} ra={1.3} color={color} outline={false} />
              </group>
            );
          case 'flats':
            return (
              <group key={side}>
                {foot}
                <Ball at={[x, A - 15, 8]} r={[hw - 1.5, 6, w * 0.56]} color={color} />
                <Ball at={[x, A - 10, 22]} r={2.2} color={dark} outline={false} />
              </group>
            );
          case 'sandals':
            return (
              <group key={side}>
                {foot}
                <Limb a={[x - hw + 3, A - 6, 12]} b={[x + hw - 3, A - 6, 12]} ra={2.6} color={color} outline={false} />
                {sole(dark)}
              </group>
            );
          case 'barefoot':
            return (
              <group key={side}>
                {foot}
                {[-2, -1, 0, 1, 2].map((i) => (
                  <Ball key={i} at={[x + i * (w / 7.5), A - 15, w * 0.52 + 4 - Math.abs(i)]} r={i === 0 ? 2.6 : 2.2} color={shade(c.faceColor, -0.08)} outline={false} />
                ))}
              </group>
            );
          case 'highTops':
            return (
              <group key={side}>
                <Limb a={[x, A - 8, 0]} b={[x, A + 14, 0]} ra={hw - 1.5} color={color} />
                {shoe()}
                {sole(soleColor)}
                <Ball at={[x + s * (hw - 1.5), A + 8, 0]} r={[1.5, 3.6, 3.6]} color={soleColor} outline={false} />
                {[14, 8, 2].map((dy) => (
                  <Limb key={dy} a={[x - 4, A + dy - 4, hw - 1]} b={[x + 4, A + dy - 4, hw - 1]} ra={0.9} color={soleColor} outline={false} />
                ))}
              </group>
            );
          default: {
            const lace = isLight(color) ? '#6B7280' : '#FFFFFF';
            return (
              <group key={side}>
                {shoe()}
                {sole(soleColor)}
                {[0, 1].map((i) => (
                  <Limb key={i} a={[x - w / 6, A - 1 - i * 2.5, 12 + i * 6]} b={[x + w / 6, A - 1 - i * 2.5, 12 + i * 6]} ra={1} color={lace} outline={false} />
                ))}
              </group>
            );
          }
        }
      })}
    </>
  );
}

// ---------------------------------------------------------------- tops

function Crew({ c, s, trim, width = 11, depth = 16 }: { c: C; s: Surface; trim: string; width?: number; depth?: number }) {
  const curve = quad(t2(-width, S), t2(0, S + depth), t2(width, S), 10);
  return (
    <>
      <Patch s={s} pts={curve} color={c.faceColor} lift={0.5} />
      <Stroke s={s} w={2} lift={0.7} color={trim} pts={curve} />
    </>
  );
}

function VNeck({ c, s, trim, depth = 22 }: { c: C; s: Surface; trim: string; depth?: number }) {
  const pts = [t2(-12, S), t2(0, S + depth), t2(12, S)];
  return (
    <>
      <Patch s={s} pts={pts} color={c.faceColor} lift={0.5} />
      <Stroke s={s} w={2} lift={0.7} color={trim} pts={[t2(-12, S), t2(-6, S + depth / 2), t2(0, S + depth), t2(6, S + depth / 2), t2(12, S)]} />
    </>
  );
}

function star(cx: number, cy: number, r: number): P2[] {
  const pts: P2[] = [];
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return pts;
}

function Lapels({ s, color, bottom }: { s: Surface; color: string; bottom: number }) {
  return (
    <>
      {[-1, 1].map((k) => (
        <Patch key={k} s={s} lift={1.1} color={color} pts={[t2(k * 15, S), t2(k * 24, S + 20), t2(k * 8, S + 40), t2(0, bottom), t2(k * 5, S + 30)]} />
      ))}
    </>
  );
}

export function TiePatch({ s, color, top, length, lift = 1 }: { s: Surface; color: string; top: number; length: number; lift?: number }) {
  return (
    <>
      <Patch s={s} lift={lift + 0.3} color={shade(color, -0.2)} pts={[t2(-4.5, top), t2(4.5, top), t2(3, top + 7), t2(-3, top + 7)]} />
      <Patch s={s} lift={lift} color={color} pts={[t2(-3, top + 7), t2(3, top + 7), t2(6.5, top + length - 8), t2(0, top + length), t2(-6.5, top + length - 8)]} />
    </>
  );
}

const rect = (x1: number, y1: number, x2: number, y2: number): P2[] => [t2(x1, y1), t2(x2, y1), t2(x2, y2), t2(x1, y2)];

export function Top({ c, g }: P) {
  const color = c.topColor;
  const dark = shade(color, -0.18);
  const light = shade(color, 0.2);
  const accent = c.topAccentColor;
  const { sh, wh, hh } = g;
  const shape = torsoShape(g, Y.hem, 2);
  const s = shape.surface;
  const torso = <Solid geometry={loft(`torso|${shape.key}`, shape.rings)} color={color} />;
  const hem = (height: number) => <TorsoBand shape={shape} from={Y.hem - height} to={Y.hem} color={dark} />;
  const dots = (pts: P2[], r: number, col: string) => pts.map(([x, y]) => <Dot key={`${x}|${y}`} s={s} x={x} y={H(y)} rx={r} depth={r * 0.6} lift={0.4} color={col} />);

  switch (c.topStyle) {
    case 'tank': {
      const skin = torsoShape(g, Y.hem, 0);
      const body = torsoShape(g, Y.hem, 2);
      const cut = body.rings.filter((r) => r.y < H(S + 26));
      const rings = [...cut, ringAt(body.rings, H(S + 26), 0)];
      return (
        <>
          <Solid geometry={loft(`torso|${skin.key}`, skin.rings)} color={c.faceColor} />
          <Solid geometry={loft(`tank|${body.key}`, rings)} color={color} />
          {[-1, 1].map((k) => (
            <Stroke key={k} s={skin.surface} w={9} lift={0.8} color={color} pts={[t2(k * (sh - 22), S + 30), t2(k * (sh - 21), S + 14), t2(k * (sh - 20), S + 3)]} />
          ))}
        </>
      );
    }
    case 'vneck':
      return (
        <>
          {torso}
          <VNeck c={c} s={s} trim={dark} />
        </>
      );
    case 'polo':
      return (
        <>
          {torso}
          <Patch s={s} pts={[t2(-9, S), t2(0, S + 16), t2(9, S)]} color={c.faceColor} lift={0.5} />
          {[-1, 1].map((k) => (
            <Patch key={k} s={s} lift={1} color={accent} pts={[t2(k * 16, S - 3), t2(k * 2, S), t2(k * 8, S + 15)]} />
          ))}
          <Stroke s={s} w={1.5} color={dark} pts={[t2(0, S + 16), t2(0, S + 34)]} />
          {dots([[0, S + 22], [0, S + 30]], 1.8, accent)}
        </>
      );
    case 'striped':
      return (
        <>
          {torso}
          {Array.from({ length: 9 }, (_, i) => S + 10 + i * 12)
            .filter((y) => y + 5 < Y.hem)
            .map((y) => (
              <TorsoBand key={y} shape={shape} from={y} to={y + 5} color={accent} extra={0.5} />
            ))}
          <Crew c={c} s={s} trim={dark} />
        </>
      );
    case 'graphic':
      return (
        <>
          {torso}
          <Patch s={s} lift={0.5} color={accent} pts={ellipse(0, H(S + 44), 15, 15, 24)} />
          <Patch s={s} lift={0.9} color={color} pts={star(0, H(S + 45), 10)} />
          <Crew c={c} s={s} trim={dark} />
        </>
      );
    case 'jersey':
      return (
        <>
          {torso}
          <VNeck c={c} s={s} trim={accent} depth={16} />
          <Stroke s={s} w={5} lift={0.5} color={accent} pts={[t2(-8, S + 40), t2(8, S + 40), t2(1, S + 66)]} />
          {[-1, 1].map((k) => (
            <Stroke key={k} s={s} w={3} color={accent} pts={[t2(k * (sh - 6), S + 30), t2(k * (wh - 1), Y.waist - 10), t2(k * (wh - 1), Y.hem - 2)]} />
          ))}
        </>
      );
    case 'shirt':
      return (
        <>
          {torso}
          <Patch s={s} pts={[t2(-8, S), t2(0, S + 12), t2(8, S)]} color={c.faceColor} lift={0.5} />
          {[-1, 1].map((k) => (
            <Patch key={k} s={s} lift={1} color={light} pts={[t2(k * 15, S - 4), t2(k * 1, S + 1), t2(k * 7, S + 14)]} />
          ))}
          <Stroke s={s} w={1.2} color={dark} pts={[t2(0, S + 12), t2(0, S + 60), t2(0, Y.hem - 1)]} />
          {dots([0, 1, 2, 3, 4].map((i): P2 => [2.5, S + 20 + i * 19]), 1.7, dark)}
          <Stroke s={s} w={1.2} color={dark} closed pts={rect(10, S + 24, 24, S + 38)} />
        </>
      );
    case 'turtleneck':
      return (
        <>
          {torso}
          <Limb a={[0, H(S + 2), 0]} b={[0, H(S - 16), 0]} ra={13.5} color={shade(color, -0.08)} />
        </>
      );
    case 'sweater':
      return (
        <>
          {torso}
          {hem(9)}
          {[-16, -8, 0, 8, 16].map((x) => (
            <Stroke key={x} s={s} w={4} color={dark} pts={[t2(x - 2, S + 46), t2(x + 2, S + 46)]} />
          ))}
          <Crew c={c} s={s} trim={dark} />
        </>
      );
    case 'hoodie':
      return (
        <>
          {torso}
          <Band s={s} lift={0.9} color={dark} outer={quad(t2(-26, S + 2), t2(0, S + 34), t2(26, S + 2), 12)} inner={quad(t2(-11, S - 4), t2(0, S + 14), t2(11, S - 4), 12)} />
          <Patch s={s} lift={0.6} color={c.faceColor} pts={quad(t2(-11, S - 4), t2(0, S + 14), t2(11, S - 4), 10)} />
          {[-1, 1].map((k) => (
            <Stroke key={k} s={s} w={2} lift={1.2} color={accent} pts={[t2(k * 7, S + 12), t2(k * 8, S + 40)]} />
          ))}
          <Patch s={s} lift={0.6} color={dark} opacity={0.6} pts={[t2(-24, Y.hem - 8), t2(-18, Y.hem - 40), t2(18, Y.hem - 40), t2(24, Y.hem - 8)]} />
          {hem(6)}
          <Ball at={[0, H(S + 2), -depthOf(sh) + 2]} r={[sh * 0.55, 15, 12]} color={dark} />
        </>
      );
    case 'cardigan':
      return (
        <>
          {torso}
          <Patch s={s} lift={0.5} color={accent} pts={[t2(-14, S), t2(14, S), t2(6, Y.hem), t2(-6, Y.hem)]} />
          <Patch s={s} lift={0.8} color={c.faceColor} pts={quad(t2(-9, S), t2(0, S + 10), t2(9, S), 8)} />
          {[-1, 1].map((k) => (
            <Stroke key={k} s={s} w={3} lift={0.8} color={dark} pts={[t2(k * 14, S), t2(k * 10, S + 55), t2(k * 6, Y.hem)]} />
          ))}
          {dots([0, 1, 2, 3].map((i): P2 => [-12 + i * 1.8, S + 34 + i * 18]), 2.2, dark)}
          {hem(7)}
          <Patch s={s} lift={0.6} color={dark} opacity={0.5} pts={rect(18, S + 62, 32, S + 74)} />
        </>
      );
    case 'jacket':
      return (
        <>
          {torso}
          <Crew c={c} s={s} trim={dark} />
          <Stroke s={s} w={6} lift={1} color={dark} pts={quad(t2(-17, S - 3), t2(0, S + 12), t2(17, S - 3), 10)} />
          <Stroke s={s} w={1.6} lift={0.6} color="#D1D5DB" pts={[t2(0, S + 9), t2(0, S + 60), t2(0, Y.hem - 1)]} />
          <Dot s={s} x={0} y={H(S + 22)} rx={2} ry={4} depth={1.4} lift={0.8} color="#D1D5DB" />
          {[-1, 1].map((k) => (
            <Stroke key={k} s={s} w={2} color={dark} pts={[t2(k * (sh - 16), S + 40), t2(k * 14, S + 36)]} />
          ))}
          {hem(8)}
        </>
      );
    case 'blazer':
    case 'suit': {
      const suit = c.topStyle === 'suit';
      return (
        <>
          {torso}
          <Patch s={s} lift={0.5} color={suit ? '#FFFFFF' : accent} pts={[t2(-15, S), t2(15, S), t2(0, S + 62)]} />
          <Patch s={s} lift={0.8} color={c.faceColor} pts={quad(t2(-8, S), t2(0, S + 9), t2(8, S), 8)} />
          {suit && <TiePatch s={s} color={accent} top={S + 3} length={54} lift={0.9} />}
          <Lapels s={s} color={dark} bottom={S + 62} />
          <Stroke s={s} w={1.5} color={dark} pts={[t2(0, S + 62), t2(0, S + 85), t2(0, Y.hem - 1)]} />
          {dots([[-3, S + 74], [-3, S + 90]], 2.5, dark)}
          <Stroke s={s} w={2} color={dark} pts={[t2(wh - 20, S + 30), t2(wh - 6, S + 30)]} />
          {suit && <Patch s={s} lift={0.8} color="#FFFFFF" pts={[t2(wh - 19, S + 29), t2(wh - 15, S + 24), t2(wh - 12, S + 29)]} />}
        </>
      );
    }
    case 'labCoat': {
      const bottom = Y.knee - 4;
      const coat = torsoShape(g, bottom, 4);
      const cs = coat.surface;
      const outline = (pts: P2[]) => <Stroke s={cs} w={1.4} color={dark} closed pts={pts} />;
      return (
        <>
          <Solid geometry={loft(`torso|${coat.key}`, coat.rings)} color={color} />
          <Patch s={cs} lift={0.5} color={accent} pts={[t2(-15, S), t2(15, S), t2(0, S + 58)]} />
          <Patch s={cs} lift={0.8} color={c.faceColor} pts={quad(t2(-8, S), t2(0, S + 9), t2(8, S), 8)} />
          <Lapels s={cs} color={shade(color, -0.1)} bottom={S + 58} />
          <Stroke s={cs} w={1.5} color={dark} pts={[t2(0, S + 58), t2(0, Y.waist), t2(0, bottom - 1)]} />
          {[0, 1, 2].map((i) => (
            <Dot key={i} s={cs} x={-4} y={H(S + 70 + i * 20)} rx={2.3} depth={1.4} lift={0.4} color={dark} />
          ))}
          {outline(rect(-hh + 2, Y.waist + 8, -hh + 22, Y.waist + 24))}
          {outline(rect(hh - 22, Y.waist + 8, hh - 2, Y.waist + 24))}
          {outline(rect(12, S + 28, 26, S + 39))}
          <Stroke s={cs} w={2} lift={0.8} color="#2563EB" pts={[t2(16, S + 26), t2(16, S + 34)]} />
        </>
      );
    }
    case 'dress': {
      const bodice = torsoShape(g, Y.waist + 2, 2);
      return (
        <>
          <Skirt g={g} color={color} pleat={dark} bottomY={Y.knee} flare={Math.max(wh, hh) + 18} />
          <Solid geometry={loft(`torso|${bodice.key}`, bodice.rings)} color={color} />
          <Patch s={bodice.surface} lift={0.5} color={c.faceColor} pts={quad(t2(-17, S), t2(0, S + 24), t2(17, S), 10)} />
          <TorsoBand shape={bodice} from={Y.waist - 5} to={Y.waist + 2} color={accent} extra={1} />
        </>
      );
    }
    case 'overalls': {
      const shirt = torsoShape(g, Y.waist, 2);
      const ss = shirt.surface;
      return (
        <>
          <Trousers g={g} color={color} cutY={Y.ankle - 2} />
          <Solid geometry={loft(`torso|${shirt.key}`, shirt.rings)} color={accent} />
          <Crew c={c} s={ss} trim={shade(accent, -0.15)} />
          <Patch s={ss} lift={1} color={color} pts={[t2(-wh + 6, S + 34), t2(wh - 6, S + 34), t2(wh - 1, Y.waist - 1), t2(-wh + 1, Y.waist - 1)]} />
          {[-1, 1].map((k) => (
            <group key={k}>
              <Stroke s={ss} w={7} lift={1} color={color} pts={[t2(k * (wh - 8), S + 36), t2(k * (wh - 3), S + 18), t2(k * (sh - 18), S + 2)]} />
              <Dot s={ss} x={k * (wh - 9)} y={H(S + 38)} rx={2.5} depth={2} lift={2.5} color="#F59E0B" />
            </group>
          ))}
          <Stroke s={ss} w={1.4} lift={1.4} color={dark} closed pts={rect(-10, S + 46, 10, S + 62)} />
        </>
      );
    }
    default:
      return (
        <>
          {torso}
          <Crew c={c} s={s} trim={dark} />
        </>
      );
  }
}
