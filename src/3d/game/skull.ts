import { type BufferGeometry, Vector3 } from 'three';
import type { AvatarFullConfig, FaceShape, NoseStyle } from '../../types';
import { cached, type P3, type Surface } from '../geo';
import { HEADS } from '../head';
import { Builder, hash } from './form';
import { bell, clamp, ellipsoid, meshSdf, mix, ringForm, rod, type Sdf, smax, smin, smooth, sphere } from './sdf';

type C = AvatarFullConfig;

export const EYE = { x: 14.2, y: -2.2, r: 9.9 };
export const MOUTH_Y = -25.5;

interface Jaw {
  /** Half width of the lower face, how far it reaches down, chin width. */
  w: number;
  drop: number;
  chin: number;
  /** Size of the corners of the jaw. */
  corner: number;
  cheek: number;
}

const JAWS: Record<FaceShape, Jaw> = {
  oval: { w: 27.5, drop: 0, chin: 7.5, corner: 0, cheek: 9 },
  round: { w: 32, drop: -1, chin: 8, corner: 0, cheek: 12 },
  long: { w: 26, drop: 4, chin: 8, corner: 3, cheek: 7.5 },
  square: { w: 29, drop: 0, chin: 11, corner: 9.5, cheek: 8 },
  heart: { w: 24.5, drop: 1, chin: 6, corner: 0, cheek: 10 },
};

/** The nose as a form of its own; `x` is already mirrored. */
function noseForm(style: NoseStyle): Sdf {
  const make = (bridge: number, tip: P3, tipR: number, wing: P3, wingR: number): Sdf => (x, y, z) => {
    const ridge = rod(x, y, z, [0, 5, 29], [0, tip[1] + 2, tip[2] - 1.5], bridge * 0.8, bridge);
    const ball = sphere(x, y - tip[1], z - tip[2], tipR);
    const side = ellipsoid(x - wing[0], y - wing[1], z - wing[2], wingR, wingR * 0.85, wingR * 1.15);
    const nostril = ellipsoid(x - wing[0] * 0.62, y - wing[1] + wingR * 0.95, z - wing[2] - 1.6, wingR * 0.5, wingR * 0.5, wingR * 0.7);
    return smax(smin(smin(ridge, ball, 4), side, 2.4), -nostril, 1.2);
  };
  switch (style) {
    case 'long':
      return make(3.3, [0, -14.5, 37.5], 4.1, [4, -15, 33.5], 2.9);
    case 'pointed':
      return make(2.7, [0, -11.5, 41], 2.9, [3.5, -13, 34.5], 2.6);
    case 'round':
      return make(2.8, [0, -12, 37.5], 5.6, [4.9, -13, 33.5], 3.2);
    case 'wide':
      return make(3.4, [0, -13, 36], 4.6, [6.3, -14, 33], 3.7);
    case 'button':
      return make(1.9, [0, -11, 36.8], 3.7, [3, -12, 33.5], 2.3);
    default:
      return make(2.4, [0, -11.5, 37], 3.7, [3.4, -12.5, 33.5], 2.6);
  }
}

function skullForm(shape: FaceShape, nose: NoseStyle, woman: boolean): Sdf {
  const h = HEADS[shape] ?? HEADS.oval;
  const j = JAWS[shape] ?? JAWS.oval;
  const noseAt = noseForm(nose);
  const brow = woman ? 3 : 4.2;
  const jawW = woman ? j.w - 1 : j.w;
  return (sx, y, z) => {
    const x = Math.abs(sx);
    let d = ellipsoid(x, y - 6, z + 1.5, h.rx, h.ryT - 6, h.rz - 0.5);
    d = smin(d, ellipsoid(x, y + 14, z - 6, jawW, 25 + j.drop, 25.5), 12);
    if (j.corner) d = smin(d, sphere(x - 19, y + 25, z - 6, j.corner), 12);
    d = smin(d, ellipsoid(x, y + 34 + j.drop, z - 21, j.chin, 6, 7), 10);
    d = smin(d, ellipsoid(x - 17, y + 13, z - 21.5, j.cheek, 8, 8.5), 8);
    // Brow, and the hollows the eyes sit in.
    d = smin(d, rod(x, y, z, [4, 8.5, 30.5], [19, 9.5, 25], brow, brow * 0.7), 7);
    d = smax(d, -ellipsoid(x - EYE.x, y - EYE.y, z - 35.5, 11.5, 9.6, 8), 4);
    // The mouth sits on a soft mound.
    d = smin(d, ellipsoid(x, y - MOUTH_Y, z - 24.5, 11, 7.5, 8.2), 7);
    d = smax(d, -ellipsoid(x, y + 32.5, z - 36.5, 8, 2, 3), 4);
    return smin(d, noseAt(x, y, z), 3);
  };
}

export interface Skull {
  key: string;
  form: Sdf;
  surface: Surface;
  /** Distance from the centre of the head to its skin, in a direction. */
  reach: (d: Vector3, from?: number) => number;
}

const skulls = new Map<string, Skull>();

export function skullOf(c: C): Skull {
  const key = `${c.faceShape}|${c.noseStyle}|${c.sex}`;
  let s = skulls.get(key);
  if (s) return s;
  const form = skullForm(c.faceShape, c.noseStyle, c.sex === 'woman');
  const depths = new Map<number, number>();
  s = {
    key,
    form,
    surface: (x, y) => {
      const k = Math.round(x * 20) * 10007 + Math.round(y * 20);
      let z = depths.get(k);
      if (z === undefined) {
        z = 60;
        for (let i = 0; i < 60 && z > 0; i++) {
          const d = form(x, y, z);
          if (d < 0.02) break;
          z -= Math.max(0.05, d * 0.8);
        }
        z = Math.max(0, z);
        depths.set(k, z);
      }
      return z;
    },
    reach: (d, from = 62) => {
      let r = from;
      for (let i = 0; i < 60 && r > 0; i++) {
        const v = form(d.x * r, d.y * r, d.z * r);
        if (Math.abs(v) < 0.02) break;
        r -= v * 0.8;
      }
      return r;
    },
  };
  skulls.set(key, s);
  return s;
}

/** Directions over the whole head, packed closer together on the face. */
function eachDirection(cols: number, rows: number, visit: (d: Vector3, i: number, j: number) => void): void {
  const d = new Vector3();
  for (let i = 0; i <= rows; i++) {
    const v = (i / rows) * 2 - 1;
    const theta = Math.PI * (0.5 + 0.5 * (0.62 * v + 0.38 * v ** 3)) + 0.12 * (1 - v * v);
    for (let j = 0; j < cols; j++) {
      const u = (j / cols) * 2 - 1;
      const phi = Math.PI * (0.5 * u + 0.5 * u ** 3);
      d.set(Math.sin(theta) * Math.sin(phi), Math.cos(theta), Math.sin(theta) * Math.cos(phi));
      visit(d, i, j);
    }
  }
}

const COLS = 168;
const ROWS = 116;

/** Distances from the head centre to the skin, for every direction of `eachDirection`. */
const reaches = new Map<string, Float32Array>();
function reachesOf(s: Skull): Float32Array {
  let r = reaches.get(s.key);
  if (!r) {
    const all = new Float32Array((ROWS + 1) * COLS);
    let near = 50;
    eachDirection(COLS, ROWS, (d, i, j) => {
      const at = i * COLS + j;
      // Both halves of a head are the same.
      if (j > COLS / 2) all[at] = all[i * COLS + (COLS - j)];
      else {
        const from = near + 5;
        near = s.reach(d, s.form(d.x * from, d.y * from, d.z * from) > 0 ? from : 62);
        all[at] = near;
      }
    });
    if (reaches.size > 60) reaches.clear();
    reaches.set(s.key, all);
    r = all;
  }
  return r;
}

/** Where a beard grows: 1 on the jaw and chin, 0 on bare skin. */
export function beardMask(d: Vector3, line: (a: number) => number): number {
  const a = Math.atan2(d.x, d.z);
  // The mouth stays clear.
  const lips = Math.hypot(d.x / 0.3, (d.y + 0.62) / 0.13);
  return smooth(0.0, 0.1, line(a) - d.y) * smooth(0.75, 1.15, d.z > 0 ? lips : 2) * smooth(1.85, 1.6, Math.abs(a));
}

/** Top edge of a full beard: under the nose, along the cheeks, up to the ears. */
export const beardLine = (a: number) => {
  const u = Math.abs(a);
  return mix(-0.46, -0.6, smooth(0.1, 0.45, u)) + 0.62 * smooth(0.45, 1.35, u);
};

/** The bare head, with warmer cheeks, nose and eyelids painted in. */
export function skullGeometry(c: C): BufferGeometry {
  const s = skullOf(c);
  const blush = c.skinDetail === 'blush';
  const stubble = c.facialHairStyle === 'stubble';
  return cached(`skull|${s.key}|${blush}|${stubble}`, () => {
    const b = new Builder();
    const r = reachesOf(s);
    eachDirection(COLS, ROWS, (d, i, j) => {
      const q = r[i * COLS + j];
      const x = d.x * q;
      const y = d.y * q;
      const z = d.z * q;
      b.vertex(x, y, z);
      const ax = Math.abs(x);
      const front = smooth(0, 15, z);
      const cheek = bell(Math.hypot(ax - 20, (y + 14) * 1.15), 0, blush ? 9 : 10) * (blush ? 0.95 : 0.34);
      const tip = bell(Math.hypot(x, y + 13), 0, 6) * 0.3;
      const lid = bell(Math.hypot((ax - EYE.x) * 0.8, y - EYE.y), 0, 10) * 0.16;
      const warm = clamp(cheek + tip + lid) * front;
      const beard = stubble ? 0.42 * beardMask(d, beardLine) * (0.8 + 0.4 * hash(i * 311 + j)) : 0;
      const at = b.col.length - 3;
      b.col[at] = 1 - 0.02 * warm - beard;
      b.col[at + 1] = 1 - 0.36 * warm - beard * 0.94;
      b.col[at + 2] = 1 - 0.34 * warm - beard * 0.86;
    });
    b.grid(0, ROWS + 1, COLS, true);
    // The grid runs from the crown down, so its triangles face inwards.
    b.idx.reverse();
    return b.build();
  });
}

/**
 * Hair growing out of the skin: a full beard, or a moustache. The part outside
 * `mask` is tucked under the skin.
 */
export function furGeometry(c: C, key: string, mask: (d: Vector3) => number, thick: number, drop = 0): BufferGeometry {
  const s = skullOf(c);
  return cached(`fur|${s.key}|${key}`, () => {
    const b = new Builder();
    const r = reachesOf(s);
    eachDirection(COLS, ROWS, (d, i, j) => {
      const q = r[i * COLS + j];
      const m = mask(d);
      const a = Math.atan2(d.x, d.z + 0.3);
      // Strands run down and gather towards the chin.
      const strand = Math.sin(a * 46 + 5 * Math.sin(d.y * 7 + a * 3)) * 0.5 + Math.sin(a * 21 - d.y * 9) * 0.5;
      // Thin at the sideburns, full at the chin.
      const deep = thick * mix(1, 0.3, smooth(0.6, 1.35, Math.abs(a)));
      const out = m > 0.02 ? q + m * deep * (1 + 0.22 * strand) - 0.6 * (1 - m) : q - 2.5;
      const low = drop && d.y < -0.35 ? ((-d.y - 0.35) / 0.65) ** 1.6 * m * smooth(1.5, 0.5, Math.abs(Math.atan2(d.x, d.z + 0.3))) : 0;
      b.vertex(d.x * out * (1 - low * 0.22), d.y * out - drop * low * (1 + 0.07 * strand), d.z * out + drop * low * 0.12, 0.94 + 0.12 * strand * m);
    });
    b.grid(0, ROWS + 1, COLS, true);
    b.idx.reverse();
    return b.build();
  });
}

/** Hair cut close to the skin: the scalp above a hairline, `lift` thick. The rest is hidden inside the head. */
export function scalpGeometry(c: C, key: string, line: (a: number) => number, lift: number): BufferGeometry {
  const s = skullOf(c);
  return cached(`scalp|${s.key}|${key}`, () => {
    const b = new Builder();
    const r = reachesOf(s);
    eachDirection(COLS, ROWS, (d, i, j) => {
      const m = smooth(-0.035, 0.035, d.y - line(Math.atan2(d.x, d.z)));
      const q = r[i * COLS + j] + (m > 0.01 ? mix(-0.5, lift, m) : -8);
      b.vertex(d.x * q, d.y * q, d.z * q, 0.9 + 0.2 * hash(i * 523 + j * 7));
    });
    b.grid(0, ROWS + 1, COLS, true);
    b.idx.reverse();
    return b.build();
  });
}

/** Right ear, with its folded rim and the hollow inside. Its centre is at the origin. */
export function earGeometry(): BufferGeometry {
  return meshSdf(
    'ear',
    (x, y, z) => {
      // Tilted back and turned a little to the front.
      const v = y - z * 0.2;
      const w = z + y * 0.2;
      const egg = 1 + v * 0.028;
      let d = ellipsoid(x - 1, v, w, 3.1, 10, 6.2 * egg);
      d = smax(d, -ellipsoid(x - 4.6, v - 0.4, w - 1, 3.2, 6.6, 3.7 * egg), 1.6);
      const rim = ringForm(w / (0.66 * egg), v, x - 2.6, 8.8, 1.5);
      d = smin(d, smax(rim, -(v + 6), 2) * 0.7, 1.5);
      d = smin(d, sphere(x - 1.4, v + 8.2, w - 1.2, 2.6), 2.5);
      return smin(d, sphere(x - 1.6, v + 1, w - 5, 1.7), 2);
    },
    [-5, -14, -12],
    [8, 14, 12],
    0.7,
  );
}

