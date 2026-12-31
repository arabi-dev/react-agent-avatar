import { type BufferGeometry, Matrix4, Quaternion, Vector3 } from 'three';
import { type BodyGeometry, dir, type Side, SIDES, Y } from '../../geometry';
import { sleeveSpec } from '../../parts/Clothes';
import type { AvatarFullConfig } from '../../types';
import type { P3, Ring } from '../geo';
import { armPoints3, H, Swing } from '../parts/Body3D';
import { Solid } from '../prims';
import type { Kind } from './material';
import { creases, rounded, shell, type Shell, sweep } from './form';
import { bell, clamp, meshSdf, mix, rod, roundBox, type Sdf, smin, smooth } from './sdf';

type C = AvatarFullConfig;
export interface P {
  c: C;
  g: BodyGeometry;
}

/** How much longer the legs are than those of the other looks. The upper body stands that much higher. */
export const LEG = 26;
/** How much longer the neck is. */
export const NECK = 3.5;
const S = Y.shoulder;

/** Slimmer build than the other looks, so the head and hands stand out. */
export function gameGeometry(g: BodyGeometry): BodyGeometry {
  return { ...g, sh: g.sh * 0.86, wh: g.wh * 0.8, hh: g.hh * 0.78, armW: g.armW * 0.82, belly: g.belly * 0.75 };
}

const deep = (rx: number) => Math.max(15.5, rx * 0.56);
export const NECK_R = 9.6;

// ---------------------------------------------------------------- torso

/** Folds of cloth: pulled from the armpits, bunched at the waist, hanging at the hem. */
function folds(a: number, y: number, bottom: number, amount: number): number {
  const side = Math.abs(Math.sin(a));
  const waist = H(Y.waist - 16);
  const pit = H(S + 34);
  const bunch = creases(a, y, 9, Math.sign(a) * 1.2, 3) * bell(y, waist, 17) * (0.35 + side) * 1.15;
  const pull = creases(a, y, 10, Math.sign(a) * -2.2, 11) * bell(y, pit, 17) * smooth(0.3, 0.95, side) * 1.2;
  const hang = Math.sin(a * 7 + 1.3 * Math.sin(a * 3)) * bell(y, bottom, 17) * 0.75;
  return amount * (bunch + pull + hang);
}

interface TorsoSpec {
  /** 2D height of the hem. */
  hem?: number;
  /** Thickness of the cloth. */
  extra?: number;
  fold?: number;
  /** Half angle of the opening down the front, by height. */
  gap?: (y: number) => number;
  gapKey?: string;
  /** Drawn in at the hem, as by a ribbed band. */
  cinch?: number;
  /** 2D height where the garment ends at the top. */
  top?: number;
  /** Widening of a long hem. */
  flare?: number;
  /** Where the cloth is cut away: 0 to 1 by angle and height. It sinks under the skin there. */
  cut?: (a: number, y: number) => number;
}

/** The trunk in a garment, from the hem to the neck. */
export function torso(c: C, g: BodyGeometry, { hem = Y.hem, extra = 1.6, fold = 1, gap, gapKey = '', cinch = 0, top = S - 7, flare = 0, cut: away }: TorsoSpec = {}): Shell {
  const { sh, wh, hh, belly } = g;
  const woman = c.sex === 'woman';
  const key = ['torso', sh, wh, hh, belly, woman, hem, extra, fold, gapKey, cinch, top, flare, !!away].join('|');
  const r = (y: number, rx: number, rz = deep(rx), z = 0): Ring => ({ y: H(y), rx: rx + extra, rz: rz + extra, z });
  const rings: Ring[] = [];
  const hips = Math.max(hh + 1, wh);
  if (hem > Y.hem + 8) rings.push(r(hem, hips + 2 + flare, deep(hips) + 1 + flare * 0.7), r(Y.crotch - 4, hips + 1.5 + flare * 0.2, deep(hips) + 1));
  else rings.push(r(hem, hips + 2.2 - cinch, deep(hips) + 2 - cinch));
  if (cinch) rings.push(r(hem - 7, hips + 2.4, deep(hips) + 2));
  rings.push(r(Y.waist - 12, wh + (cinch ? 2.4 : 0.8), deep(wh) + belly * 0.35, belly * 0.4));
  rings.push(r((S + Y.waist) / 2 + 12, mix(wh, sh * 0.92, 0.3) + belly * 0.4, deep(wh) + belly * 0.8, belly * 0.55));
  rings.push(r(S + 32, sh * 0.93, deep(sh) + belly * 0.15, belly * 0.1));
  rings.push(r(S + 15, sh * 0.92, deep(sh) * 0.96));
  rings.push(r(S + 6, sh * 0.76, deep(sh) * 0.82));
  rings.push(r(S - 1, sh * 0.5, deep(sh) * 0.66));
  rings.push(r(S - 7, NECK_R + 2.4, NECK_R + 2.4));
  const cut = rings.filter((q) => q.y < H(top) - 1);
  if (top > S - 7) {
    const i = cut.length;
    const [a, b] = [rings[i - 1], rings[i]];
    const t = (H(top) - a.y) / (b.y - a.y);
    cut.push({ y: H(top), rx: mix(a.rx, b.rx, t), rz: mix(a.rz, b.rz, t), z: mix(a.z ?? 0, b.z ?? 0, t) });
  }
  const bottom = H(hem);
  return shell(key, top > S - 7 ? cut : rings, {
    gap,
    seg: away ? 180 : undefined,
    rows: away ? 110 : undefined,
    dip: gap || away || top > S - 7 ? 0 : 4,
    relief: (a, y) => {
      const x = Math.sin(a);
      const front = Math.max(0, Math.cos(a));
      const chest = woman ? 4.6 * bell(y, H(S + 37), 13) * (bell(Math.abs(x), 0.45, 0.32) + 0.25) * front : 1.7 * bell(y, H(S + 30), 13) * bell(Math.abs(x), 0.42, 0.34) * front;
      return chest + folds(a, y, bottom, fold) - (away ? 5 * away(a, y) : 0);
    },
  });
}

export function Neck({ c, short = false }: { c: C; short?: boolean }) {
  // The head sits higher than in the other looks, so there is a neck to see.
  const y0 = H(short ? Y.neck + 20 : S + 16);
  const y1 = H(Y.neck - 12);
  const wide = c.sex === 'woman' ? 8 : NECK_R;
  return <Solid geometry={sweep(`neck|${short}|${wide}`, [[0, y0, -2], [0, (y0 + y1) / 2, -1], [0, y1, 1]], { r: (t) => wide * (1 + 0.32 * (1 - t) ** 3), rows: 12 })} color={c.faceColor} kind="skin" />;
}

// ---------------------------------------------------------------- hands

type Grip = 'relaxed' | 'open' | 'hold' | 'fist';

/** Bend of each finger joint, and spread, per hand shape. */
const GRIPS: Record<Grip, { bend: number[]; spread: number; thumb: P3[] }> = {
  relaxed: { bend: [0.28, 0.5, 0.35], spread: 0.05, thumb: [[4.2, 3.4, -1], [7.4, 7.6, -3], [7.6, 11.4, -4.6]] },
  open: { bend: [0.02, 0.1, 0.08], spread: 0.17, thumb: [[4.2, 3.2, -0.6], [9, 6.6, -1.6], [12, 10.2, -2]] },
  hold: { bend: [0.75, 1.0, 0.6], spread: 0.02, thumb: [[4.2, 3.6, -1.6], [6.4, 7, -5.4], [4.6, 9.8, -8.4]] },
  fist: { bend: [1.35, 1.5, 1.1], spread: 0, thumb: [[4.4, 3.4, -1.4], [6.2, 7.2, -4.4], [2.6, 9.4, -7]] },
};

/** A hand: the wrist at the origin, fingers along y, the thumb on the x side and the palm facing -z. */
function handGeometry(grip: Grip): BufferGeometry {
  const { bend, spread, thumb } = GRIPS[grip];
  const fingers = [
    { x: 4.3, y: 10.8, len: 8.2, r: 1.95 },
    { x: 1.45, y: 11.6, len: 9.2, r: 2.0 },
    { x: -1.45, y: 11.2, len: 8.5, r: 1.92 },
    { x: -4.2, y: 10, len: 6.8, r: 1.7 },
  ].map(({ x, y, len, r }, i) => {
    const joints: P3[] = [[x, y, 0]];
    let angle = 0;
    [0.42, 0.32, 0.26].forEach((part, k) => {
      angle += bend[k] * (1 + i * 0.07);
      const p = joints[k];
      const l = len * part;
      joints.push([p[0] + Math.sin((1.5 - i) * spread) * l * Math.cos(angle), p[1] + Math.cos(angle) * l, p[2] - Math.sin(angle) * l]);
    });
    return { joints, r };
  });
  const form: Sdf = (x, y, z) => {
    let d = roundBox(x, y - 6.4 + Math.abs(x) * 0.12, z + 0.2, 5.9, 5.2, 2.7, 2.4);
    d = smin(d, rod(x, y, z, [0, -4, 0], [0, 3, 0], 3.9, 3.9), 4);
    d = smin(d, rod(x, y, z, [3.2, 2.6, -1], [4.4, 6, -1.4], 2.4), 2.5);
    let f = 99;
    for (const { joints: j, r } of fingers) {
      let q = 99;
      for (let k = 0; k < 3; k++) q = smin(q, rod(x, y, z, j[k], j[k + 1], r * (1 - k * 0.07), r * (0.95 - k * 0.07)), 0.4);
      f = smin(f, q, 0.35);
    }
    d = smin(d, f, 1.3);
    const t = smin(rod(x, y, z, thumb[0], thumb[1], 2.5, 2.1), rod(x, y, z, thumb[1], thumb[2], 2.1, 1.75), 0.6);
    return smin(d, t, 1.4);
  };
  return meshSdf(`hand|${grip}`, form, [-9, -8.5, -13], [15, 24, 5], 0.62);
}

const unit = (v: P3) => new Vector3(...v).normalize();

/** Which way the fingers, the thumb and the palm point for a pose. */
function handPose(g: BodyGeometry, side: Side): { grip: Grip; thumb: P3; palm: P3 } {
  const s = dir(side);
  if (side === g.holding) return { grip: 'hold', thumb: [0, 1, 0], palm: [-s, 0, 0.2] };
  if ((g.pose === 'wave' && side === 'right') || g.pose === 'raised') return { grip: 'open', thumb: [-s, 0, 0.25], palm: [0, 0, 1] };
  if (g.pose === 'hips') return { grip: 'fist', thumb: [0, 0.3, -1], palm: [-s, -0.4, 0] };
  if (g.pose === 'crossed') return { grip: 'relaxed', thumb: [0, 1, 0.2], palm: [0, 0, -1] };
  return { grip: 'relaxed', thumb: [-s * 0.35, 0, 1], palm: [-s, 0, -0.3] };
}

const handSize = (c: C, g: BodyGeometry) => 0.86 + g.armW * 0.012 - (c.sex === 'woman' ? 0.08 : 0);

function Hand({ c, g, side }: P & { side: Side }) {
  const [, el, wr] = armPoints3(g, side);
  const { grip, thumb, palm } = handPose(g, side);
  const f = unit([wr[0] - el[0], wr[1] - el[1], wr[2] - el[2]]);
  if (g.pose === 'hips' && side !== g.holding) f.set(-dir(side) * 0.35, -0.8, 0.5).normalize();
  const t = unit(thumb);
  t.addScaledVector(f, -t.dot(f)).normalize();
  const back = new Vector3().crossVectors(t, f);
  // The model has its palm at -z; mirror it when this hand needs it on the other side.
  const mirror = back.dot(unit(palm)) > 0 ? -1 : 1;
  const q = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(t, f, back));
  const size = handSize(c, g);
  return <Solid geometry={handGeometry(grip)} position={wr} quaternion={q} scale={[size, size, size * mirror]} color={c.faceColor} kind="skin" />;
}

// ---------------------------------------------------------------- arms

/** Arm line with a rounded elbow. */
function armLine([a, e, w]: P3[]): P3[] {
  const m = (p: P3, q: P3, t: number): P3 => [mix(p[0], q[0], t), mix(p[1], q[1], t), mix(p[2], q[2], t)];
  return [a, m(a, e, 0.45), m(a, e, 0.82), m(m(a, w, 0.5), e, 0.86), m(e, w, 0.18), m(e, w, 0.55), w];
}

const lengthOf = (pts: P3[]) => pts.slice(1).reduce((l, p, i) => l + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2]), 0);

/** The first `t` of a line. */
function partOf(pts: P3[], t: number): P3[] {
  let left = lengthOf(pts) * clamp(t);
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const l = lengthOf([pts[i - 1], pts[i]]);
    if (left <= l) {
      const u = left / l;
      out.push([0, 1, 2].map((q) => mix(pts[i - 1][q], pts[i][q], u)) as P3);
      break;
    }
    out.push(pts[i]);
    left -= l;
  }
  return out;
}

/** Cloth by top: how loose the sleeve is and what it is made of. */
const LOOSE: Partial<Record<C['topStyle'], number>> = { hoodie: 3.4, sweater: 3, jacket: 3.2, cardigan: 2.6, labCoat: 2.8, blazer: 2.2, suit: 2.2, tshirt: 3, striped: 3, graphic: 3, jersey: 3.4, polo: 2.4, turtleneck: 1.4, vneck: 2.4 };

export function topKind(c: C): Kind {
  switch (c.topStyle) {
    case 'sweater':
    case 'cardigan':
    case 'turtleneck':
      return 'knit';
    case 'overalls':
      return 'cloth';
    default:
      return 'cloth';
  }
}

export function Arms({ c, g }: P) {
  const sleeve = sleeveSpec(c);
  const r = g.armW / 2;
  const kind = topKind(c);
  const strong = c.bodyType === 'athletic' ? 1.12 : 1;
  return (
    <>
      {SIDES.map((side, i) => {
        const pts = armPoints3(g, side);
        const line = armLine(pts);
        const key = `${side}|${g.pose}|${side === g.holding}|${g.sh}|${g.wh}|${g.hh}|${g.armW}|${g.belly}`;
        const hidden = g.pose === 'pockets' && side !== g.holding;
        const wrist = 4.4 * handSize(c, g);
        const arm = (t: number) => mix(r * strong * (0.97 + 0.07 * bell(t, 0.24, 0.18) - 0.07 * bell(t, 0.5, 0.1)), wrist, smooth(0.52, 0.97, t));
        const long = sleeve.length > 0.7;
        const loose = LOOSE[c.topStyle] ?? 1.8;
        const len = sleeve.length;
        const cuffed = sleeve.cuff && len > 0.1;
        const cuffAt = len > 0.7 ? 0.075 : 0.05;
        const folded = (a: number, t: number) => {
          const at = t * len;
          const elbow = bell(at, 0.5, 0.16) * creases(a, at * 100, 9, 1.4, i * 5 + 1) * 1.5;
          const end = long ? bell(at, len - 0.12, 0.12) * creases(a, at * 100, 7.5, 0.8, i * 5 + 2) * 1.4 : 0;
          const hang = long ? 0 : bell(t, 1, 0.5) * Math.sin(a * 4 + 1) * 0.45;
          return (elbow + end) * 0.62 + hang;
        };
        const covered = len > 0 ? partOf(line, len) : [];
        const cloth = (t: number) => {
          const at = t * len;
          const body = arm(at) + loose * (0.55 + 0.45 * smooth(0, 0.35, t));
          return long && cuffed ? body + 0.9 * bell(at, len - 0.13, 0.07) : body;
        };
        return (
          <Swing key={side} pivot={pts[0]} on={g.pose === 'wave' && side === 'right'}>
            <Solid geometry={sweep(`arm|${key}|${strong}`, line, { r: rounded(arm, 0.08, 0.03) })} color={c.faceColor} kind="skin" />
            {covered.length > 1 && <Solid geometry={sweep(`sleeve|${key}|${strong}|${len}|${loose}|${!!cuffed}`, covered, { r: rounded(cloth, 0.1 / len, 0.012), relief: folded, rows: long ? 76 : 40, seg: 32 })} color={sleeve.color} kind={kind} />}
            {cuffed && sleeve.cuff && (
              <Solid
                geometry={sweep(`cuff|${key}|${len}|${loose}`, cuffLine(line, len - cuffAt, len + 0.012), { r: rounded(() => cloth(1) + (long ? -0.4 : 0.5), 0.18, 0.18), relief: kind === 'knit' || c.topStyle === 'hoodie' || c.topStyle === 'jacket' ? (a) => 0.22 * Math.cos(a * 18) : undefined, rows: 12, seg: 72 })}
                color={sleeve.cuff}
                kind={kind}
              />
            )}
            {!hidden && <Hand c={c} g={g} side={side} />}
          </Swing>
        );
      })}
    </>
  );
}

function cuffLine(line: P3[], from: number, to: number): P3[] {
  const end = (t: number) => partOf(line, t).slice(-1)[0];
  return [end(from), end((from + to) / 2), end(to)];
}

