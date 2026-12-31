import type { BufferGeometry, Vector3 } from 'three';
import type { FaceShape } from '../types';
import { shell, type Surface } from './geo';

/** Size of a head: half width, height above and below the centre, half depth. */
export interface HeadDims {
  rx: number;
  ryT: number;
  ryB: number;
  rz: number;
  /** Widens or narrows the head at a height (-1 chin, 1 crown). */
  f: (dy: number) => number;
}

const plain = () => 1;

export const HEADS: Record<FaceShape, HeadDims> = {
  oval: { rx: 36, ryT: 40, ryB: 40, rz: 36, f: plain },
  round: { rx: 39, ryT: 39, ryB: 39, rz: 38, f: plain },
  long: { rx: 33.5, ryT: 41, ryB: 44, rz: 35, f: plain },
  square: { rx: 36, ryT: 40, ryB: 40, rz: 36, f: (dy) => 1 + (dy < 0 ? 0.2 : 0.05) * Math.sin(Math.PI * Math.abs(dy)) },
  heart: { rx: 37.5, ryT: 40, ryB: 41, rz: 36, f: (dy) => (dy < 0 ? 1 - 0.32 * dy * dy : 1 + 0.04 * Math.sin(Math.PI * dy)) },
};

/** Point of the head surface in a direction, relative to the head centre. */
export function headPoint(h: HeadDims, d: Vector3, out: Vector3, scale = 1): Vector3 {
  const f = h.f(d.y) * scale;
  return out.set(d.x * h.rx * f, d.y * (d.y >= 0 ? h.ryT : h.ryB) * scale, d.z * h.rz * f);
}

/** Half width of the head at a height. */
export function headHalfWidth(h: HeadDims, y: number): number {
  const dy = Math.max(-0.99, Math.min(0.99, y / (y >= 0 ? h.ryT : h.ryB)));
  return h.rx * h.f(dy) * Math.sqrt(1 - dy * dy);
}

const surfaces = new Map<string, Surface>();

/** Front of the head, optionally blown up by `scale` (for things lying on a beard). */
export function headSurface(shape: FaceShape, scale = 1): Surface {
  const key = `${shape}|${scale}`;
  let s = surfaces.get(key);
  if (!s) {
    const h = HEADS[shape] ?? HEADS.oval;
    s = (x, y) => {
      const dy = Math.max(-0.99, Math.min(0.99, y / ((y >= 0 ? h.ryT : h.ryB) * scale)));
      const f = h.f(dy) * scale;
      const dx = x / (h.rx * f);
      return h.rz * f * Math.sqrt(Math.max(0, 1 - dy * dy - dx * dx));
    };
    surfaces.set(key, s);
  }
  return s;
}

export function headGeometry(shape: FaceShape): BufferGeometry {
  const h = HEADS[shape] ?? HEADS.oval;
  return shell(`head|${shape}`, (d, out) => headPoint(h, d, out));
}

const ease = (t: number) => t * t * (3 - 2 * t);

/**
 * Edge of a cap of hair as a height (-1 chin, 1 crown) for each angle around
 * the head: `front` at the forehead, `side` over the ears, `back` at the nape.
 */
export const hairline = (front: number, side: number, back: number) => (a: number) => {
  const u = Math.abs(a) / (Math.PI / 2);
  return u <= 1 ? front + (side - front) * u ** 2.6 : side + (back - side) * ease(u - 1);
};

export interface CapSpec {
  /** Names the shape; caps with the same key share geometry. */
  key: string;
  /** Edge of the cap for an angle around the head (0 front, ±π back). */
  line: (a: number) => number;
  /** Size relative to the head. */
  thick: number;
  /** Extra height at the crown. */
  top?: number;
  /** Cover what is below the line (a beard) instead of what is above it. */
  below?: boolean;
  /** How far a beard hangs under the chin. */
  drop?: number;
  /** Extra volume towards the back of the head. */
  back?: number;
  /** Size, relative to the head, of the hidden part. It has to stay inside the hollows of a sculpted face. */
  tuck?: number;
}

const HSEG = 36;

/**
 * A layer over part of the head: hair, a beard, a head cloth. The part outside
 * the line is tucked inside the head, which leaves a clean thick edge.
 */
export function capGeometry(shape: FaceShape, spec: CapSpec): BufferGeometry {
  const h = HEADS[shape] ?? HEADS.oval;
  const margin = (1.5 * Math.PI) / HSEG;
  return shell(
    `cap|${shape}|${spec.key}|${spec.tuck}`,
    (d, out) => {
      const a = Math.atan2(d.x, d.z);
      const theta = Math.acos(Math.max(-1, Math.min(1, d.y)));
      const limit = Math.acos(Math.max(-1, Math.min(1, spec.line(a))));
      const past = spec.below ? limit - theta : theta - limit;
      if (past > margin) {
        headPoint(h, d, out, spec.tuck ?? 0.93);
        return;
      }
      if (past > 0) {
        // Just outside: pull the vertex onto the line so the edge is smooth.
        const s = Math.sin(limit);
        d.set(s * Math.sin(a), Math.cos(limit), s * Math.cos(a));
      }
      headPoint(h, d, out, spec.thick);
      if (spec.top && d.y > 0) out.y += spec.top * d.y ** 1.5;
      if (spec.back && d.z < 0) out.z += spec.back * d.z;
      if (spec.drop && d.y < -0.3) {
        const t = (-d.y - 0.3) / 0.7;
        out.y -= spec.drop * t * t;
        out.z += spec.drop * 0.2 * t * Math.max(0, d.z);
      }
    },
    56,
    HSEG,
  );
}

/** A head cloth that covers everything but an oval opening for the face. */
export function wrapGeometry(shape: FaceShape, thick: number, tuck = 0.93): BufferGeometry {
  const h = HEADS[shape] ?? HEADS.oval;
  const ax = 0.8;
  const ay = 0.82;
  const cy = -0.08;
  return shell(`wrap|${shape}|${thick}|${tuck}`, (d, out) => {
    if (d.z > 0) {
      const u = d.x / ax;
      const v = (d.y - cy) / ay;
      const r = Math.hypot(u, v);
      if (r < 0.86) {
        headPoint(h, d, out, tuck);
        return;
      }
      if (r < 1) {
        const x = (ax * u) / r;
        const y = cy + (ay * v) / r;
        d.set(x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y)));
      }
    }
    headPoint(h, d, out, thick);
    if (d.y > 0) out.y += 6 * d.y ** 1.5;
  });
}
