import type { BodyType, Pose, Sex } from './types';

export const VIEW_W = 240;
export const VIEW_H = 400;
/** Horizontal centre of the figure. */
export const CX = 120;

/** Key vertical landmarks of the figure. */
export const Y = {
  head: 78,
  neck: 104,
  shoulder: 130,
  waist: 232,
  hem: 240,
  crotch: 262,
  knee: 300,
  ankle: 350,
  ground: 372,
} as const;

export interface Pt {
  x: number;
  y: number;
}

export type Side = 'left' | 'right';
export const SIDES: Side[] = ['left', 'right'];
export const dir = (side: Side) => (side === 'left' ? -1 : 1);

export interface BodyGeometry {
  /** Half widths of shoulders, waist and hips. */
  sh: number;
  wh: number;
  hh: number;
  armW: number;
  /** How far the belly bulges past the shoulder-to-waist line. */
  belly: number;
  pose: Pose;
  /** Side whose hand holds an item, if any. */
  holding?: Side;
}

const BODIES: Record<BodyType, Omit<BodyGeometry, 'pose' | 'holding'>> = {
  slim: { sh: 40, wh: 30, hh: 32, armW: 16, belly: 0 },
  regular: { sh: 46, wh: 36, hh: 36, armW: 18, belly: 0 },
  athletic: { sh: 52, wh: 34, hh: 36, armW: 21, belly: 0 },
  broad: { sh: 54, wh: 44, hh: 42, armW: 22, belly: 2 },
  plus: { sh: 50, wh: 50, hh: 48, armW: 22, belly: 16 },
};

export function getGeometry(sex: Sex, bodyType: BodyType, pose: Pose = 'standing', holding?: Side): BodyGeometry {
  const base = BODIES[bodyType] ?? BODIES.regular;
  if (sex === 'woman') {
    return { ...base, sh: base.sh - 4, wh: base.wh - 4, hh: base.hh + 2, armW: base.armW - 2, pose, holding };
  }
  return { ...base, pose, holding };
}

/** The hand that holds an item: the left one when the right arm is waving. */
export const holdingSide = (pose: Pose): Side => (pose === 'wave' ? 'left' : 'right');

export const lerp = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

export const toPath = (pts: Pt[]) => `M${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L')} Z`;

export const toPolyline = (pts: Pt[]) => pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

/** Shoulder, elbow and wrist of one arm for the current pose. */
export function armPoints(g: BodyGeometry, side: Side): Pt[] {
  const s = dir(side);
  const { sh, wh, hh, armW, pose } = g;
  const shoulder = { x: CX + s * (sh - armW / 2), y: Y.shoulder + 12 };
  const straight = (): Pt[] => {
    // A rounder belly pushes the elbows out.
    const wrist = { x: CX + s * (sh + 6 + g.belly * 0.6), y: Y.waist };
    const elbow = { x: CX + s * (sh + 4 + g.belly), y: (shoulder.y + wrist.y) / 2 };
    return [shoulder, elbow, wrist];
  };
  // A hand holding something hangs naturally instead of resting on a hip or in a pocket.
  if (side === g.holding && (pose === 'hips' || pose === 'pockets')) return straight();
  switch (pose) {
    case 'wave':
      if (side === 'right') return [shoulder, { x: CX + sh + 24, y: Y.shoulder + 36 }, { x: CX + sh + 20, y: Y.head - 6 }];
      return straight();
    case 'raised':
      return [shoulder, { x: CX + s * (sh + 22), y: Y.shoulder - 14 }, { x: CX + s * (sh + 14), y: Y.head - 18 }];
    case 'hips':
      return [shoulder, { x: CX + s * (sh + 22), y: Y.shoulder + 52 }, { x: CX + s * (wh + 2), y: Y.waist - 6 }];
    case 'pockets':
      return [shoulder, { x: CX + s * (sh + 10), y: Y.shoulder + 54 }, { x: CX + s * (hh - 8), y: Y.hem + 10 }];
    case 'crossed':
      return [shoulder, { x: CX + s * (sh + 2), y: Y.shoulder + 64 }, { x: CX - s * (sh - 10), y: Y.shoulder + 50 }];
    default:
      return straight();
  }
}

/** Hand centre: the wrist pushed a little further along the forearm. */
export function handCenter(g: BodyGeometry, side: Side): Pt {
  const [, elbow, wrist] = armPoints(g, side);
  const dx = wrist.x - elbow.x;
  const dy = wrist.y - elbow.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: wrist.x + (dx / len) * 7, y: wrist.y + (dy / len) * 7 };
}

/** Angle in degrees of the forearm (0 = pointing right, 90 = pointing down). */
export function forearmAngle(g: BodyGeometry, side: Side): number {
  const [, elbow, wrist] = armPoints(g, side);
  return (Math.atan2(wrist.y - elbow.y, wrist.x - elbow.x) * 180) / Math.PI;
}

/** The first `t` (0..1) of a polyline, measured by length. */
export function partialPolyline(pts: Pt[], t: number): Pt[] {
  const segs = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y));
  let remaining = segs.reduce((a, b) => a + b, 0) * Math.max(0, Math.min(1, t));
  const out = [pts[0]];
  for (let i = 0; i < segs.length; i++) {
    if (remaining >= segs[i]) {
      out.push(pts[i + 1]);
      remaining -= segs[i];
    } else {
      out.push(lerp(pts[i], pts[i + 1], remaining / segs[i]));
      break;
    }
  }
  return out;
}

/** Outline of one leg (including its half of the hips), cut at `bottomY`. */
export function legPoints(g: BodyGeometry, side: Side, bottomY: number = Y.ankle, inset = 0): Pt[] {
  const s = dir(side);
  const innerTop = { x: CX, y: Y.crotch };
  const innerBot = { x: CX + s * 4, y: Y.ankle };
  const outerTop = { x: CX + s * g.hh, y: Y.waist + 20 };
  const outerBot = { x: CX + s * (g.hh - 8 - inset), y: Y.ankle };
  const ib = lerp(innerTop, innerBot, (bottomY - innerTop.y) / (innerBot.y - innerTop.y));
  const ob = lerp(outerTop, outerBot, (bottomY - outerTop.y) / (outerBot.y - outerTop.y));
  return [{ x: CX + s * g.wh, y: Y.waist }, { x: CX, y: Y.waist }, innerTop, ib, ob, outerTop];
}

/** Centre of the ankle, where a shoe sits. */
export function footCenter(g: BodyGeometry, side: Side): Pt {
  return { x: CX + dir(side) * ((g.hh - 4) / 2 + 2), y: Y.ankle };
}

/** Torso outline from the shoulders down to `bottomY`. */
export function torsoPath(g: BodyGeometry, bottomY: number = Y.hem, extra = 0): string {
  const { sh, wh } = g;
  const top = Y.shoulder;
  // Below the waist, follow the hips so long garments do not cut into the legs.
  const below = bottomY > Y.waist;
  const bottomHalf = below ? Math.max(wh, g.hh) + extra + (bottomY - Y.waist) * 0.12 : wh + extra;
  return [
    `M${CX - sh},${top + 18}`,
    `Q${CX - sh},${top + 2} ${CX - sh + 16},${top}`,
    `L${CX + sh - 16},${top}`,
    `Q${CX + sh},${top + 2} ${CX + sh},${top + 18}`,
    below
      ? `Q${CX + (sh + wh) / 2 + extra + g.belly},${(top + Y.waist) / 2 + 10} ${CX + wh + extra},${Y.waist - 10}`
      : `Q${CX + (sh + bottomHalf) / 2 + g.belly},${(top + bottomY) / 2 + 10} ${CX + bottomHalf},${bottomY}`,
    below ? `L${CX + bottomHalf},${bottomY}` : '',
    `L${CX - bottomHalf},${bottomY}`,
    below
      ? `L${CX - wh - extra},${Y.waist - 10} Q${CX - (sh + wh) / 2 - extra - g.belly},${(top + Y.waist) / 2 + 10} ${CX - sh},${top + 18}`
      : `Q${CX - (sh + bottomHalf) / 2 - g.belly},${(top + bottomY) / 2 + 10} ${CX - sh},${top + 18}`,
    'Z',
  ]
    .filter(Boolean)
    .join(' ');
}
