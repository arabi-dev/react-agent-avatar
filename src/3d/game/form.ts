import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from 'three';
import { cached, type P3, type Ring, type Surface } from '../geo';
import { clamp, mix, smooth } from './sdf';

/** A repeatable number from 0 to 1 for a whole number, so no avatar changes between draws. */
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Lattice values seen lately, as x, y, z and value: neighbouring points ask for the same ones. */
const seen = new Float64Array(4 * 8192).fill(Number.NaN);
/** Repeatable number for a corner of the noise grid. */
function lattice(x: number, y: number, z: number): number {
  const i = ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & 8191) * 4;
  if (seen[i] !== x || seen[i + 1] !== y || seen[i + 2] !== z) {
    seen[i] = x;
    seen[i + 1] = y;
    seen[i + 2] = z;
    seen[i + 3] = hash(x * 1.7 + y * 57.3 + z * 113.9);
  }
  return seen[i + 3];
}
/** Smooth noise from 0 to 1. */
export function noise(x: number, y: number, z: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const ease = (t: number) => t * t * (3 - 2 * t);
  const u = ease(x - xi);
  const v = ease(y - yi);
  const w = ease(z - zi);
  const row = (j: number, k: number) => mix(lattice(xi, yi + j, zi + k), lattice(xi + 1, yi + j, zi + k), u);
  return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w);
}

/**
 * Crease pattern of cloth, from about -0.5 to 1: long, broken ridges that wander
 * around the body. `a` is the angle around, `h` the place along, `slant` tilts them.
 */
export function creases(a: number, h: number, size: number, slant: number, seed: number): number {
  const s = Math.sin(a);
  const c = Math.cos(a);
  const bend = noise(s * 1.1 + seed, h * 0.03, c * 1.1) * 2.4;
  const v = noise(s * 0.9 + 7, (h + slant * s * 10) / size + bend, c * 0.9 + seed);
  const ridge = 1 - Math.abs(2 * v - 1);
  return ridge * ridge * 1.5 - 0.5;
}

/** Collects triangles of many pieces into one mesh, with a brightness per vertex. */
export class Builder {
  pos: number[] = [];
  col: number[] = [];
  idx: number[] = [];

  vertex(x: number, y: number, z: number, light = 1): number {
    this.pos.push(x, y, z);
    this.col.push(light, light, light);
    return this.pos.length / 3 - 1;
  }

  /** Rows of `seg` vertices, joined around when `wrap` is set. */
  grid(first: number, rows: number, seg: number, wrap: boolean): void {
    for (let i = 0; i < rows - 1; i++)
      for (let j = 0; j < (wrap ? seg : seg - 1); j++) {
        const a = first + i * seg + j;
        const c = first + i * seg + ((j + 1) % seg);
        this.idx.push(a, c, a + seg, a + seg, c, c + seg);
      }
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
}

export interface SweepSpec {
  /** Radius along the way, from 0 at the start to 1 at the end. */
  r: (t: number) => number;
  /** Pushes the surface out or in, for folds: angle around, then place along the way. */
  relief?: (a: number, t: number) => number;
  /** Thickness across the other axis, relative to the radius. */
  flat?: number;
  /** Brightness along the way. */
  light?: (t: number, a: number) => number;
  /** Direction the wide side faces away from. */
  up?: (p: Vector3) => Vector3;
  rows?: number;
  seg?: number;
}

const P = new Vector3();
const T = new Vector3();
const N = new Vector3();
const B = new Vector3();
const last = new Vector3();

/** Adds a tube along `pts` whose thickness changes on the way, closed at both ends. */
export function addSweep(b: Builder, pts: P3[], spec: SweepSpec): void {
  const { r, relief, flat = 1, light, up, rows = 14, seg = 10 } = spec;
  const curve = new CatmullRomCurve3(pts.map((p) => new Vector3(...p)), false, 'centripetal');
  const first = b.pos.length / 3;
  last.set(0, 0, 1);
  curve.getTangent(0, T);
  if (Math.abs(T.z) > 0.9) last.set(1, 0, 0);
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1);
    curve.getPoint(t, P);
    curve.getTangent(t, T);
    if (up) N.copy(up(P));
    else N.copy(last);
    N.addScaledVector(T, -N.dot(T)).normalize();
    last.copy(N);
    B.crossVectors(T, N);
    const radius = r(t);
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2;
      const rr = radius + (relief ? relief(a, t) : 0);
      const n = Math.cos(a) * rr * flat;
      const s = Math.sin(a) * rr;
      b.vertex(P.x + N.x * n + B.x * s, P.y + N.y * n + B.y * s, P.z + N.z * n + B.z * s, light ? light(t, a) : 1);
    }
  }
  b.grid(first, rows, seg, true);
  // Close the ends.
  for (const [row, t, way] of [[0, 0, 1], [rows - 1, 1, -1]] as const) {
    curve.getPoint(t, P);
    const c = b.vertex(P.x, P.y, P.z, light ? light(t, 0) : 1);
    for (let j = 0; j < seg; j++) {
      const p = first + row * seg + j;
      const q = first + row * seg + ((j + 1) % seg);
      if (way > 0) b.idx.push(c, q, p);
      else b.idx.push(c, p, q);
    }
  }
}

export const sweep = (key: string, pts: P3[], spec: SweepSpec): BufferGeometry =>
  cached(`sweep|${key}`, () => {
    const b = new Builder();
    addSweep(b, pts, { rows: 40, seg: 28, ...spec });
    return b.build();
  });

/** Radius that rounds off at both ends of a sweep, `cap` of the way in. */
export const rounded = (r: (t: number) => number, start = 0.06, end = 0.06) => (t: number) => {
  const a = start > 0 ? clamp(t / start) : 1;
  const z = end > 0 ? clamp((1 - t) / end) : 1;
  return r(t) * Math.sqrt(Math.max(0, 1 - (1 - a) ** 2)) * Math.sqrt(Math.max(0, 1 - (1 - z) ** 2));
};

/** Rings joined by a smooth curve that never swings past them. */
export function ringCurve(rings: Ring[]): (y: number) => Required<Ring> {
  const keys = ['rx', 'rz', 'x', 'z'] as const;
  const n = rings.length;
  const slopes = keys.map((k) => {
    const v = (i: number) => rings[i][k] ?? 0;
    const d = rings.slice(1).map((r, i) => (v(i + 1) - v(i)) / (r.y - rings[i].y || 1));
    return rings.map((_, i) => {
      if (i === 0) return d[0];
      if (i === n - 1) return d[n - 2];
      return d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
    });
  });
  return (y) => {
    let i = 0;
    while (i < n - 2 && y > rings[i + 1].y) i++;
    const a = rings[i];
    const b = rings[i + 1];
    const h = b.y - a.y || 1;
    const t = clamp((y - a.y) / h);
    const out = { y, rx: 0, rz: 0, x: 0, z: 0 };
    keys.forEach((k, q) => {
      const p0 = a[k] ?? 0;
      const p1 = b[k] ?? 0;
      const t2 = t * t;
      const t3 = t2 * t;
      out[k] = (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * h * slopes[q][i] + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * h * slopes[q][i + 1];
    });
    return out;
  };
}

export interface Shell {
  key: string;
  at: (y: number) => Required<Ring>;
  geometry: BufferGeometry;
  /** Front of the shell, for laying details on it. */
  surface: Surface;
  bottom: number;
  top: number;
  /** How far the surface is moved out at an angle and height. */
  push: (a: number, y: number) => number;
}

interface ShellSpec {
  /** Moves the surface out (or in): angle from the front (-π to π), then height. */
  relief?: (a: number, y: number) => number;
  /** Half angle of an opening down the front, for open jackets. */
  gap?: (y: number) => number;
  /** How much lower the top edge is in front than behind, for a neckline. */
  dip?: number;
  rows?: number;
  seg?: number;
}

const shells = new Map<string, Shell>();

/** Smooth skin over rings listed bottom to top. With a `gap` it is cloth with a rolled front edge. */
export function shell(key: string, rings: Ring[], { relief, gap, dip = 0, rows = 56, seg = 72 }: ShellSpec = {}): Shell {
  const known = shells.get(key);
  if (known) return known;
  const at = ringCurve(rings);
  const bottom = rings[0].y;
  const top = rings[rings.length - 1].y;
  const push = (a: number, y: number) => (relief ? relief(a, y) : 0);
  const made: Shell = {
    key,
    at,
    bottom,
    top,
    push,
    get geometry() {
      return cached(`shell2|${key}`, () => {
        const b = new Builder();
        // Extra columns tuck a cut front edge inwards, which gives the cloth thickness.
        const tuck = gap ? 2 : 0;
        const cols = seg + (gap ? 1 : 0) + tuck * 2;
        // Two more rows at the bottom roll the hem under.
        const rowsAll = rows + 2;
        for (let i = 0; i < rowsAll; i++) {
          const hem = i < 2 ? 2 - i : 0;
          const y = bottom + (top - bottom) * Math.max(0, (i - 2) / (rows - 1));
          const q = at(y);
          const g = gap ? gap(y) : 0;
          for (let j = 0; j < cols; j++) {
            const k = j - tuck;
            const inner = gap ? (k < 0 ? -k : k > seg ? k - seg : 0) : 0;
            const u = clamp(k / seg);
            const a = gap ? g + (Math.PI * 2 - 2 * g) * u : u * Math.PI * 2;
            const d = push(a > Math.PI ? a - Math.PI * 2 : a, y) - inner * 1.1 * clamp(g / 0.01) - hem * 1.1;
            b.vertex(q.x + (q.rx + d) * Math.sin(a), y - (hem === 1 ? 0.5 : 0) - dip * Math.cos(a) * smooth(top - 13, top, y), q.z + (q.rz + d) * Math.cos(a));
          }
        }
        b.grid(0, rowsAll, cols, !gap);
        if (!gap) {
          for (const [row, way] of [[0, 1], [rowsAll - 1, -1]] as const) {
            const q = at(row ? top : bottom);
            const c = b.vertex(q.x, q.y - (row ? 3 : 0), q.z);
            for (let j = 0; j < cols; j++) {
              const p = row * cols + j;
              const r = row * cols + ((j + 1) % cols);
              if (way > 0) b.idx.push(c, r, p);
              else b.idx.push(c, p, r);
            }
          }
        }
        const geometry = b.build();
        if (gap) {
          // Where the opening is closed, both edges are one smooth surface.
          const n = geometry.getAttribute('normal');
          const v = new Vector3();
          for (let i = 0; i < rowsAll; i++) {
            if (gap(bottom + (top - bottom) * Math.max(0, (i - 2) / (rows - 1))) > 0.001) continue;
            const l = i * cols + tuck;
            const r = i * cols + cols - 1 - tuck;
            v.set(n.getX(l) + n.getX(r), n.getY(l) + n.getY(r), n.getZ(l) + n.getZ(r)).normalize();
            for (let k = 0; k <= tuck; k++) {
              n.setXYZ(l - k, v.x, v.y, v.z);
              n.setXYZ(r + k, v.x, v.y, v.z);
            }
          }
        }
        return geometry;
      });
    },
    surface: (x, y) => {
      const q = at(clamp(y, bottom, top));
      let u = clamp((x - q.x) / q.rx, -1, 1);
      let d = 0;
      // The push depends on the angle, which depends on the push: two rounds are close enough.
      for (let i = 0; i < 2; i++) {
        d = push(Math.asin(u), y);
        u = clamp((x - q.x) / (q.rx + d), -1, 1);
      }
      return q.z + (q.rz + d) * Math.sqrt(1 - u * u);
    },
  };
  shells.set(key, made);
  return made;
}

/** A band of cloth lying on a shell between two heights: ribbing, a belt, a stripe. */
export function band(s: Shell, from: number, to: number, lift: number, ribs = 0, gap = 0): BufferGeometry {
  return cached(`band2|${s.key}|${from}|${to}|${lift}|${ribs}|${gap}`, () => {
    const b = new Builder();
    const seg = ribs ? ribs * 4 : 72;
    const rows = 8;
    const wrap = !gap;
    const cols = wrap ? seg : seg + 1;
    for (let i = 0; i < rows; i++) {
      // The first and last rows turn in, so the edge looks thick.
      const t = clamp((i - 1) / (rows - 3));
      const y = mix(from, to, t);
      const q = s.at(y);
      const edge = i === 0 || i === rows - 1 ? -lift - 0.6 : lift * (1 - 0.35 * (2 * t - 1) ** 4);
      for (let j = 0; j < cols; j++) {
        const a = gap + ((Math.PI * 2 - 2 * gap) * j) / seg;
        const d = s.push(a > Math.PI ? a - Math.PI * 2 : a, y) + edge + (ribs ? 0.28 * Math.cos(ribs * a) : 0);
        b.vertex(q.x + (q.rx + d) * Math.sin(a), y, q.z + (q.rz + d) * Math.cos(a));
      }
    }
    b.grid(0, rows, cols, wrap);
    return b.build();
  });
}

interface CollarSpec {
  /** Half angle of the opening in front. */
  gap: number;
  /** Radius at the neck and at the outer edge. */
  neck: number;
  out: number;
  /** Height at the neck, and how far the outer edge falls below it. */
  y: number;
  fall: number;
  /** How far the tips hang down in front. */
  point: number;
  thick?: number;
}

/** A turned-down collar: cloth standing up at the neck and folded over, with two tips in front. */
export function collar(key: string, { gap, neck, out, y, fall, point, thick = 1.1 }: CollarSpec): BufferGeometry {
  return cached(`collar|${key}`, () => {
    const b = new Builder();
    // Cross-section: up the inside, over the fold and down the outside, then back under.
    const section: [number, number][] = [[0, -3], [0, -0.6], [0.12, 0.5], [0.3, 0.2], [0.62, -0.5], [1, -1], [0.97, -1.12], [0.55, -0.8], [0.2, -0.5]];
    const seg = 64;
    for (const [side, down] of section) {
      for (let j = 0; j <= seg; j++) {
        const a = gap + ((Math.PI * 2 - 2 * gap) * j) / seg;
        const front = Math.max(0, Math.cos(a));
        const tip = clamp(1 - Math.min(j, seg - j) / (seg * 0.16)) ** 1.5;
        const r = mix(neck, out, side) + tip * side * 1.5;
        const drop = down < 0 && side > 0 ? down * (fall + point * tip) : side === 0 && down < 0 ? down * 1.6 : down * thick * 1.6;
        // The neckline is lower in front than at the back.
        b.vertex(Math.sin(a) * r, y + drop - 3.6 * front, Math.cos(a) * r * 0.96 + 0.5);
      }
    }
    b.grid(0, section.length, seg + 1, false);
    // Seen from outside, the section runs the other way round.
    b.idx.reverse();
    return b.build();
  });
}
