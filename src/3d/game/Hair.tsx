import { type BufferGeometry, Vector3 } from 'three';
import { shade } from '../../color';
import type { AvatarFullConfig, FaceShape, HairStyle } from '../../types';
import { cached, type P3, torus } from '../geo';
import { hairline, HEADS, headPoint } from '../head';
import { COVERING_HATS, coversHead, TALL_STYLES } from '../parts/Hair3D';
import { Solid } from '../prims';
import { addSweep, Builder, hash, noise } from './form';
import { bell, clamp, mix, smooth } from './sdf';
import { scalpGeometry } from './skull';

type C = AvatarFullConfig;

const D = new Vector3();
const O = new Vector3();

/** Point above the scalp: angle around the head (0 front), angle down from the crown, height above the skin. */
function scalp(shape: FaceShape, a: number, theta: number, lift: number): P3 {
  D.set(Math.sin(theta) * Math.sin(a), Math.cos(theta), Math.sin(theta) * Math.cos(a));
  headPoint(HEADS[shape], D, O);
  const l = O.length();
  return [O.x * (1 + lift / l), O.y * (1 + lift / l), O.z * (1 + lift / l)];
}

const outward = (p: Vector3) => new Vector3(p.x, Math.max(-6, p.y * 0.8), p.z + 4).normalize();

interface LockSpec {
  /** Half width at the widest place. */
  w: number;
  flat?: number;
  /** How far along it stays wide before it runs into a point. */
  full?: number;
  light?: number;
  rows?: number;
}

/** One lock of hair: a flattened strand with a ridge, wide in the middle and pointed at the tip. */
function addLock(b: Builder, pts: P3[], { w, flat = 0.5, full = 0.45, light = 1, rows = 14 }: LockSpec): void {
  addSweep(b, pts, {
    r: (t) => w * mix(0.55, 1, smooth(0, 0.3, t)) * (1 - 0.97 * smooth(full, 1.02, t) ** 1.3) + 0.05,
    flat,
    // Fine grooves along the strand.
    relief: (a, t) => w * 0.085 * Math.cos(a * 6) * (1 - t),
    up: outward,
    light: (t, a) => light * (mix(0.72, 1.06, smooth(0, 0.55, t)) + 0.1 * Math.cos(a)),
    rows,
    seg: 12,
  });
}

interface Cut {
  /** Height of the hairline around the head, from -1 (chin) to 1 (crown). */
  line: (a: number) => number;
  /** Height above the scalp at the root, in the middle and at the tip of a lock. */
  lift: [number, number, number];
  /** How far locks reach past the hairline. */
  past?: number;
  /** Turns a lock sideways on its way, in radians. */
  sweep?: (a: number) => number;
  w?: number;
  count?: number;
  /** Extra height towards the front. */
  quiff?: number;
  messy?: number;
}

/** Layers of locks from the crown to the hairline, the lower ones first. */
function addCut(b: Builder, shape: FaceShape, cut: Cut, seed: number): void {
  const { line, lift, past = 0.06, sweep = () => 0, w = 5, count = 31, quiff = 0, messy = 1 } = cut;
  // Start of the lock, end of the lock (both as part of the way to the hairline), height, how many.
  const layers = [
    [0.3, 1 + past, 0.62, 1.25],
    [0.1, 0.93 + past, 0.85, 1.1],
    [0.0, 0.72 + past, 1, 0.8],
  ];
  layers.forEach(([from, to, height, density], layer) => {
    const n = Math.round(count * density);
    for (let i = 0; i < n; i++) {
      const id = seed + layer * 101 + i * 7;
      const a = ((i + (layer % 2) * 0.5) / n) * Math.PI * 2 - Math.PI + (hash(id) - 0.5) * 0.16 * messy;
      const turn = sweep(a) + (hash(id + 1) - 0.5) * 0.3 * messy;
      const end = to + (hash(id + 2) - 0.5) * 0.13 * messy;
      const face = Math.max(0, Math.cos(a)) ** 2;
      const pts: P3[] = [];
      for (let k = 0; k <= 5; k++) {
        const t = k / 5;
        const at = a + turn * t;
        const limit = Math.acos(clamp(line(at), -1, 1));
        const up = t < 0.5 ? mix(lift[0], lift[1], smooth(0, 0.5, t)) : mix(lift[1], lift[2], smooth(0.5, 1, t));
        pts.push(scalp(shape, at, Math.max(0.03, limit * mix(from, end, t)), up * height + quiff * face * bell(t, 0.55, 0.4) + layer * 0.6));
      }
      addLock(b, pts, { w: w * (0.8 + 0.4 * hash(id + 3)), light: 0.86 + 0.24 * hash(id + 4), full: 0.58, rows: 18 });
    }
  });
}

const E1 = new Vector3();
const E2 = new Vector3();
const direction = (a: number, theta: number, out: Vector3) => out.set(Math.sin(theta) * Math.sin(a), Math.cos(theta), Math.sin(theta) * Math.cos(a));

/** Hair combed from the hairline to where it is tied. `goal` gives that place, as two angles, for hair growing at an angle. */
function addPulled(b: Builder, shape: FaceShape, line: (a: number) => number, goal: (a: number) => [number, number], seed: number, { count = 46, w = 4.4, lift = 3 }: { count?: number; w?: number; lift?: number } = {}): void {
  const h = HEADS[shape];
  for (let layer = 0; layer < 2; layer++) {
    const n = layer ? Math.round(count * 0.75) : count;
    for (let i = 0; i < n; i++) {
      const id = seed + layer * 211 + i * 5;
      const a = ((i + layer * 0.5) / n) * Math.PI * 2 - Math.PI + (hash(id) - 0.5) * 0.06;
      direction(a, Math.acos(clamp(line(a), -1, 1)) * (layer ? 0.8 : 1.0), E1);
      direction(...goal(a), E2);
      const pts: P3[] = [];
      for (let k = 0; k <= 7; k++) {
        const t = k / 7;
        D.copy(E1).lerp(E2, t).normalize();
        headPoint(h, D, O);
        const l = O.length();
        const up = 1 + ((layer ? 1.1 : 0.2) + lift * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.1)) * (0.8 + 0.4 * hash(id + 1))) / l;
        pts.push([O.x * up, O.y * up, O.z * up]);
      }
      addSweep(b, pts, {
        r: (t) => w * mix(0.35, 1, smooth(0, 0.22, t)) * (1 - 0.35 * smooth(0.6, 1, t)) * (0.85 + 0.3 * hash(id + 2)),
        flat: 0.42,
        relief: (x) => w * 0.07 * Math.cos(x * 6),
        up: outward,
        light: (_, x) => 0.84 + 0.22 * hash(id + 3) + 0.1 * Math.cos(x),
        rows: 20,
        seg: 12,
      });
    }
  }
}

/** Long locks that follow the head and then fall over the shoulders. */
function addFall(b: Builder, shape: FaceShape, { from, length, count, wave = 0, w = 7.5, curlIn = 0, seed, part = 0 }: { from: number; length: number; count: number; wave?: number; w?: number; curlIn?: number; seed: number; part?: number }): void {
  const h = HEADS[shape];
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i < count; i++) {
      const id = seed + layer * 97 + i * 11;
      const u = (i + layer * 0.5) / (count - 0.5);
      const a = from + (Math.PI * 2 - 2 * from) * clamp(u) + (hash(id) - 0.5) * 0.08;
      const near = 1 - clamp(Math.min(u, 1 - u) * 5);
      const pts: P3[] = [];
      const top = scalp(shape, a * 0.86 + 0.14 * Math.PI, 0.25, 3 + layer * 1.5);
      pts.push([top[0] + part, top[1], top[2]], scalp(shape, a * 0.96 + 0.04 * Math.PI, 0.85, 5 + layer * 1.6), scalp(shape, a, 1.45, 5.5 + layer * 1.4));
      const end = -length * (0.8 + 0.3 * hash(id + 2)) + layer * 6;
      const steps = 5;
      for (let k = 1; k <= steps; k++) {
        const t = k / steps;
        // Falls straight down, drawn in towards the neck and behind the shoulders.
        const y = mix(-4, end, t);
        const r = h.rx + 6.5 + layer * 1.6 - 5 * bell(t, 0.45, 0.35) - curlIn * smooth(0.6, 1, t) * 9 + wave * Math.sin(t * 9 + hash(id + 5) * 1.2 + (a > Math.PI ? Math.PI : 0));
        const back = 7 * smooth(0, 0.6, t) * (1 - near * 0.35);
        pts.push([Math.sin(a) * r, y, Math.cos(a) * r * 0.8 - back]);
      }
      addLock(b, pts, { w: w * (0.85 + 0.3 * hash(id + 3)), full: 0.64, light: (layer ? 1 : 0.84) + 0.14 * hash(id + 4), rows: 26, flat: 0.5 });
    }
  }
}

/** A ball of rounded curls over the scalp. */
function addCurls(b: Builder, shape: FaceShape, line: (a: number) => number, thick: number, top: number, cell: number): void {
  const h = HEADS[shape];
  // Centres of the curls, spread evenly.
  const centres: Vector3[] = [];
  const n = Math.round(720 / cell);
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996 + (hash(i) - 0.5) * 0.5;
    centres.push(new Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  const size = 2.5 / Math.sqrt(n);
  const cols = 150;
  const rows = 100;
  const first = b.pos.length / 3;
  const d = new Vector3();
  const p = new Vector3();
  for (let i = 0; i <= rows; i++) {
    const theta = Math.PI - (i / rows) * Math.PI;
    for (let j = 0; j < cols; j++) {
      const a = (j / cols) * Math.PI * 2 - Math.PI;
      d.set(Math.sin(theta) * Math.sin(a), Math.cos(theta), Math.sin(theta) * Math.cos(a));
      let near = 9;
      let which = 0;
      for (let k = 0; k < n; k++) {
        const e = (d.x - centres[k].x) ** 2 + (d.y - centres[k].y) ** 2 + (d.z - centres[k].z) ** 2;
        if (e < near) {
          near = e;
          which = k;
        }
      }
      const e = Math.sqrt(near) / size;
      const puff = Math.sqrt(Math.max(0, 1 - e * e * 0.95));
      // Each curl winds round its middle.
      const c = centres[which];
      const wind = Math.sin(e * 11 + Math.atan2(d.y - c.y, d.x * c.z - d.z * c.x) * 1.0 + which);
      // Rounds off towards the hairline, like the edge of a cushion.
      const u = clamp((d.y - line(a) + 0.03 + 0.04 * Math.sin(a * 13)) / 0.42);
      const inside = Math.sqrt(1 - (1 - u) ** 2);
      headPoint(h, d, p);
      const l = p.length();
      const out = inside > 0.01 ? 1 + (inside * (thick + top * Math.max(0, d.y)) * (0.72 + 0.28 * puff) + inside * (cell * 0.72 * puff + 0.5 * wind)) / l - 0.03 * (1 - inside) : 0.6;
      b.vertex(p.x * out, p.y * out, p.z * out, 0.5 + 0.55 * puff + 0.07 * wind);
    }
  }
  b.grid(first, rows + 1, cols, true);
}

/** A ball of wound hair. */
function addBun(b: Builder, at: P3, r: number): void {
  const first = b.pos.length / 3;
  for (let i = 0; i <= 30; i++) {
    const e = (i / 30 - 0.5) * Math.PI;
    for (let j = 0; j < 48; j++) {
      const a = (j / 48) * Math.PI * 2;
      const groove = Math.sin(a * 5 + e * 5);
      const rr = r * (1 + 0.07 * groove + 0.03 * Math.sin(a * 15 + e * 15));
      b.vertex(at[0] + Math.sin(a) * Math.cos(e) * rr, at[1] + Math.sin(e) * rr * 0.86, at[2] + Math.cos(a) * Math.cos(e) * rr, 0.92 + 0.14 * groove);
    }
  }
  b.grid(first, 31, 48, true);
}

/** A plait: two rows of locks folded over each other. */
function addPlait(b: Builder, pts: P3[], w: number, turns: number): void {
  for (let i = 0; i < turns; i++) {
    const at = (t: number): P3 => {
      const f = clamp(t) * (pts.length - 1);
      const k = Math.min(pts.length - 2, Math.floor(f));
      return [0, 1, 2].map((q) => mix(pts[k][q], pts[k + 1][q], f - k)) as P3;
    };
    const t = i / turns;
    const p = at(t);
    const q = at(t + 1.5 / turns);
    const size = w * (1 - 0.35 * t);
    for (const k of [-1, 1]) {
      addSweep(b, [[p[0] + k * size * 0.95, p[1] + 2, p[2]], [p[0] + k * size * 0.72, (p[1] + q[1]) / 2, p[2] + size * 0.35], [q[0] - k * size * 0.1, q[1], q[2] + size * 0.2]], {
        r: (u) => size * 0.72 * Math.sqrt(Math.max(0, 1 - (2 * u - 0.9) ** 2)) + 0.05,
        flat: 0.85,
        relief: (a) => size * 0.04 * Math.cos(a * 6),
        light: (u) => 0.78 + 0.28 * u,
        rows: 10,
        seg: 12,
      });
    }
  }
}

const swept = (front: number, side: number, back: number, lean: number) => {
  const base = hairline(front, side, back);
  return (a: number) => base(a) + lean * Math.sin(a) * Math.max(0, Math.cos(a));
};

const SHORT = hairline(0.62, -0.02, -0.5);
/** All hair in front leans one way, less so at the sides. */
const lean = (amount: number) => (a: number) => amount * Math.max(0, Math.cos(a)) ** 0.7;
/** Hair parts above the forehead and falls to both sides. */
const parted = (amount: number, at = 0) => (a: number) => amount * Math.sign(a - at) * Math.max(0, Math.cos(a)) ** 0.8;

const CUTS: Partial<Record<HairStyle, Cut>> = {
  normal: { line: SHORT, lift: [4, 6.5, 2.4], sweep: lean(0.55), quiff: 4.5 },
  thick: { line: hairline(0.55, -0.14, -0.58), lift: [7, 12, 4], sweep: lean(0.75), quiff: 9, w: 8.4, count: 22, messy: 1.4, past: 0.1 },
  sidePart: { line: swept(0.62, -0.02, -0.5, 0.12), lift: [4.5, 8, 2.2], sweep: (a) => 1.05 * Math.max(0, Math.cos(a - 0.3)) ** 0.8, quiff: 7, w: 7, messy: 0.5 },
  pixie: { line: swept(0.5, -0.2, -0.5, -0.16), lift: [4.5, 7.5, 2.6], sweep: lean(-0.95), quiff: 5, w: 6.6, past: 0.12 },
  womanShort: { line: hairline(0.56, -0.5, -0.72), lift: [5, 9, 4.5], sweep: parted(0.75, -0.25), quiff: 3, w: 8, count: 26, past: 0.08 },
  womanLong: { line: hairline(0.6, -0.1, -0.6), lift: [4, 6.5, 4.5], sweep: parted(1.15, -0.2), quiff: 3, w: 7.5, messy: 0.5 },
  wavy: { line: hairline(0.6, -0.1, -0.6), lift: [5, 8, 5], sweep: parted(1.2, 0.25), quiff: 5, w: 8, messy: 0.9 },
};

/** Styles combed away from the face, and where the hair goes. */
const PULLED: Partial<Record<HairStyle, { goal: (a: number) => [number, number]; lift?: number; w?: number }>> = {
  bun: { goal: () => [Math.PI, 0.32] },
  topKnot: { goal: () => [Math.PI, 0.1] },
  ponytail: { goal: () => [Math.PI, 0.95] },
  slickBack: { goal: (a) => [Math.PI - 0.75 * Math.sin(a), 1.75], lift: 7.5, w: 5.2 },
  dreadlocks: { goal: () => [Math.PI, 0.35], lift: 3.4 },
  pigtails: { goal: (a) => [Math.sign(a || 1) * 1.72, 1.02] },
  braids: { goal: (a) => [Math.sign(a || 1) * 1.6, 1.62] },
};
const PULLED_LINE = hairline(0.7, 0.02, -0.56);

function hairGeometry(shape: FaceShape, style: HairStyle, under: boolean): BufferGeometry {
  return cached(`locks|${shape}|${style}|${under}`, () => {
    const b = new Builder();
    const h = HEADS[shape];
    const cut = CUTS[style];
    // Under a hat only the hair near the hairline shows, and it lies flat.
    if (cut) addCut(b, shape, under ? { ...cut, lift: [0.4, 0.8, 1.2], quiff: 0, sweep: (a) => (cut.sweep?.(a) ?? 0) * 0.5, w: 5 } : cut, 3);
    const pulled = PULLED[style];
    if (pulled) addPulled(b, shape, PULLED_LINE, pulled.goal, 5, under ? { lift: 0.4, w: 4 } : pulled);
    switch (style) {
      case 'spiky': {
        const line = SHORT;
        for (let layer = 0; layer < 3; layer++) {
          const n = [17, 13, 7][layer];
          for (let i = 0; i < n; i++) {
            const id = layer * 50 + i * 3;
            const a = ((i + layer * 0.5) / n) * Math.PI * 2 - Math.PI + (hash(id) - 0.5) * 0.2;
            // Over the forehead only the upper spikes stand up.
            if (layer === 0 && Math.cos(a) > 0.55) continue;
            const root = Math.acos(clamp(line(a), -1, 1)) * [0.86, 0.55, 0.2][layer];
            const long = [17, 25, 28][layer] * (0.85 + 0.35 * hash(id + 1));
            const p = scalp(shape, a, root, 0);
            const q = scalp(shape, a, root + 0.06, long * 0.55);
            const e = scalp(shape, a + (hash(id + 2) - 0.5) * 0.3, root * 0.94, long);
            addSweep(b, [p, q, [e[0], e[1] + long * 0.22, e[2] + 1]], {
              r: (t) => 9.4 * (1 - t) ** 0.85 + 0.15,
              flat: 0.7,
              relief: (x, t) => 0.55 * Math.cos(x * 6) * (1 - t),
              up: () => new Vector3(Math.cos(a), 0.2, -Math.sin(a)).normalize(),
              light: (t) => mix(0.78, 1.08, t) * (0.92 + 0.16 * hash(id + 3)),
              seg: 14,
            });
          }
        }
        addCut(b, shape, { line, lift: [2.6, 3.4, 1.4], w: 5, quiff: 2 }, 9);
        break;
      }
      case 'mohawk':
        for (let i = 0; i < 11; i++) {
          for (const k of [-1, 0, 1]) {
            const id = i * 5 + k;
            const theta = 0.98 - i * 0.27;
            const at = (lift: number, dt: number): P3 => {
              const p = scalp(shape, 0, 0.0001, 0);
              const t = theta + dt;
              D.set(0, Math.cos(t), Math.sin(t));
              headPoint(h, D, O);
              const l = O.length();
              return [p[0] + k * 3.2 * (1 - lift / 40), O.y * (1 + lift / l), O.z * (1 + lift / l)];
            };
            const tall = (27 - Math.abs(i - 3) * 1.7) * (0.9 + 0.25 * hash(id + 9));
            addLock(b, [at(-1, 0), at(tall * 0.55, 0.03), at(tall, -0.1)], { w: 6, flat: 0.8, full: 0.25, light: 0.9 + 0.2 * hash(id) });
          }
        }
        break;
      case 'curly':
        addCurls(b, shape, hairline(0.56, -0.2, -0.62), under ? 1 : 7, under ? 0 : 5, under ? 3 : 7);
        break;
      case 'afro':
        addCurls(b, shape, hairline(0.6, -0.3, -0.66), under ? 1 : 19, under ? 0 : 8, under ? 3 : 4.6);
        break;
      case 'womanShort':
        // A bob: locks that curl in under the jaw.
        addFall(b, shape, { from: 1.12, length: 36, count: 15, curlIn: 1, seed: 21, w: 8 });
        break;
      case 'womanLong':
        addFall(b, shape, { from: 1.12, length: 92, count: 16, seed: 31 });
        break;
      case 'wavy':
        addFall(b, shape, { from: 1.1, length: 84, count: 15, wave: 3.2, w: 8.4, seed: 41 });
        break;
      case 'bun':
        addBun(b, [0, 50, -13], 16);
        break;
      case 'topKnot':
        addBun(b, [0, 57, -4], 11.5);
        break;
      case 'ponytail':
        for (let i = 0; i < 13; i++) {
          const a = (i / 12) * Math.PI * 2;
          const q = i === 12 ? 0 : 5.5;
          const x = Math.cos(a) * q;
          const y = Math.sin(a) * q;
          addLock(b, [[x * 0.5, 30 + y * 0.5, -38], [6 + x, 37 + y, -52], [20 + x * 1.4, 12 + y, -62 + x], [30 + x * 1.3, -26 + y, -56 + y], [31 + x * 0.6, -66 + y * 2, -48]], { w: 6.6, full: 0.6, light: 0.88 + 0.2 * hash(i), rows: 22, flat: 0.7 });
        }
        break;
      case 'pigtails':
        for (const k of [-1, 1])
          for (let i = 0; i < 9; i++) {
            const a = (i / 8) * Math.PI * 2;
            const q = i === 8 ? 0 : 4.6;
            const x = Math.cos(a) * q;
            const z = Math.sin(a) * q;
            addLock(b, [[k * 36 + x * 0.4, 19, -8 + z * 0.4], [k * 48 + x, 21, -8 + z], [k * 57 + x * 1.5, 0, -7 + z * 1.5], [k * 53 + x * 1.2, -26, -5 + z], [k * 49 + x * 0.4, -48 + z, -3]], { w: 6.4, full: 0.55, light: 0.88 + 0.2 * hash(i), rows: 20, flat: 0.75 });
          }
        break;
      case 'braids':
        for (const k of [-1, 1]) {
          addPlait(b, [[k * 36, -8, -1], [k * 39, -30, 4], [k * 36, -62, 13], [k * 34, -92, 17]], 7, 9);
          for (let i = 0; i < 5; i++) addLock(b, [[k * 34, -91, 17], [k * 34 + (i - 2) * 1.5, -99, 18], [k * 34 + (i - 2) * 1.1, -109, 17]], { w: 2.6, full: 0.4 });
        }
        break;
      case 'dreadlocks':
        for (let layer = 0; layer < 2; layer++)
          for (let i = 0; i < 19; i++) {
            const id = layer * 40 + i;
            const a = 1.0 + ((i + layer * 0.5) / 18.5) * (Math.PI * 2 - 2);
            const s = scalp(shape, a, layer ? 0.45 : 0.95, 2);
            const m = scalp(shape, a, layer ? 1.05 : 1.35, layer ? 7.5 : 5);
            const e = scalp(shape, a, 1.7, layer ? 9 : 6);
            const end = -(58 + 26 * Math.max(0, -Math.cos(a)) + 14 * hash(id));
            const pull = 1 - 0.1 * layer;
            addSweep(b, [s, m, e, [e[0] * pull, mix(e[1], end, 0.5), e[2] * pull - 4], [e[0] * 0.96, end, e[2] * 0.96 - 5]], {
              r: (t) => (3.5 + 0.5 * hash(id + 7)) * Math.min(1, 0.6 + 2 * t, 12 * (1.01 - t)),
              // Twisted and knotted along its length.
              relief: (x, t) => 0.45 * Math.sin(t * 46 + x) + 0.5 * (noise(t * 24, id, x * 0.5) - 0.5),
              light: (t, x) => 0.84 + 0.2 * hash(id) + 0.12 * Math.sin(t * 46 + x),
              rows: 40,
              seg: 10,
            });
          }
        break;
    }
    return b.build();
  });
}

export function Hair({ c }: { c: C }) {
  if (coversHead(c.hatStyle) || c.hairStyle === 'bald') return null;
  const hatted = COVERING_HATS.includes(c.hatStyle);
  let style = c.hairStyle;
  if (hatted && TALL_STYLES.includes(style) && style !== 'curly' && style !== 'afro') style = 'normal';
  const color = c.hairColor;
  const shaved = style === 'buzz' || style === 'mohawk';
  const long = ['womanLong', 'wavy', 'womanShort'].includes(style);
  // The scalp under the locks, so no skin shows between them. Long hair falls from a parting, which leaves the forehead bare.
  const [key, line, lift] = shaved
    ? (['buzz', hairline(0.6, 0.02, -0.5), 0.9] as const)
    : ([`under${long}`, hairline(long ? 0.86 : 0.76, long ? -0.4 : 0.08, long ? -0.8 : -0.48), 1.2] as const);
  const tie = c.accessoryColor;
  return (
    <>
      <Solid geometry={scalpGeometry(c, key, line, lift)} color={shade(color, shaved ? 0 : -0.2)} opacity={shaved ? 0.8 : 1} kind="hair" />
      {style !== 'buzz' && <Solid geometry={hairGeometry(c.faceShape, style, hatted)} color={color} kind="hair" />}
      {style === 'topKnot' && <Solid geometry={torus(6.5, 2)} position={[0, 47.5, -4]} rotation={[Math.PI / 2, 0, 0]} color={tie} kind="satin" />}
      {style === 'ponytail' && <Solid geometry={torus(5.5, 2.6)} position={[1, 32, -42]} rotation={[0.3, 0.1, 0]} color={tie} kind="satin" />}
      {style === 'pigtails' && [-1, 1].map((k) => <Solid key={k} geometry={torus(5, 2.4)} position={[k * 40.5, 20, -8]} rotation={[0, Math.PI / 2, 0]} color={tie} kind="satin" />)}
      {style === 'braids' && [-1, 1].map((k) => <Solid key={k} geometry={torus(3.4, 1.7)} position={[k * 34, -92, 17]} rotation={[Math.PI / 2, 0, 0]} color={tie} kind="satin" />)}
    </>
  );
}
