import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';

/** A point on a drawing surface: x to the right, y up. */
export type P2 = [number, number];
export type P3 = [number, number, number];
/** Depth (z) of a surface at a point, used to lay flat details on a curved body. */
export type Surface = (x: number, y: number) => number;

// Geometries are shared between avatars and kept for the life of the page.
// They are small, and most are the same for every avatar.
const cache = new Map<string, BufferGeometry>();
const hulls = new WeakMap<BufferGeometry, BufferGeometry>();
const MAX_CACHED = 800;

export function cached(key: string, make: () => BufferGeometry): BufferGeometry {
  let g = cache.get(key);
  if (!g) {
    if (cache.size >= MAX_CACHED) {
      // Disposing only frees GPU buffers; a geometry still in use is uploaded again.
      for (const old of cache.values()) disposeGeometry(old);
      cache.clear();
    }
    g = make();
    cache.set(key, g);
  }
  return g;
}

/** Free a geometry together with its outline copy. */
export function disposeGeometry(g: BufferGeometry): void {
  g.dispose();
  hulls.get(g)?.dispose();
}

/**
 * Let go of everything a WebGL renderer holds for the shared geometries. three
 * keeps a link from each geometry to every renderer that drew it, so without
 * this a renderer that is gone would stay in memory. A renderer still in use
 * uploads what it needs again on its next frame.
 */
export function releaseGeometries(): void {
  for (const g of cache.values()) disposeGeometry(g);
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export const unitSphere = () => cached('sphere', () => new SphereGeometry(1, 28, 20));
export const unitBox = () => cached('box', () => new BoxGeometry(1, 1, 1));
export const unitCylinder = () => cached('cyl', () => new CylinderGeometry(1, 1, 1, 28));
export const unitCone = () => cached('cone', () => new ConeGeometry(1, 1, 16));

export const torus = (radius: number, tube: number, arc = Math.PI * 2) =>
  cached(`torus|${r1(radius)}|${r1(tube)}|${r1(arc)}`, () => new TorusGeometry(radius, tube, 10, 40, arc));

/** Surface of revolution around the y axis, from [radius, y] points listed bottom to top. */
export function lathe(key: string, pts: P2[], segments = 32): BufferGeometry {
  return cached(`lathe|${key}`, () => new LatheGeometry(pts.map(([r, y]) => new Vector2(Math.max(0, r), y)), segments));
}

/** Half ellipsoid, open at the bottom: radius `r` at y = 0, height `h`. */
export function dome(r: number, h: number): BufferGeometry {
  const pts: P2[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = (i / 10) * (Math.PI / 2);
    pts.push([r * Math.cos(t), h * Math.sin(t)]);
  }
  return lathe(`dome|${r1(r)}|${r1(h)}`, pts);
}

/** Capsule along +y from y = 0 (radius `ra`) to y = `len` (radius `rb`), with round ends. */
export function limb(len: number, ra: number, rb: number): BufferGeometry {
  const L = r1(len);
  const A = r1(ra);
  const B = r1(rb);
  const pts: P2[] = [];
  for (let i = 0; i <= 6; i++) {
    const t = -Math.PI / 2 + (i / 6) * (Math.PI / 2);
    pts.push([A * Math.cos(t), A * Math.sin(t)]);
  }
  for (let i = 0; i <= 6; i++) {
    const t = (i / 6) * (Math.PI / 2);
    pts.push([B * Math.cos(t), L + B * Math.sin(t)]);
  }
  return lathe(`limb|${L}|${A}|${B}`, pts, 20);
}

export interface Ring {
  y: number;
  rx: number;
  rz: number;
  /** Centre offset of the ring. */
  x?: number;
  z?: number;
}

/** Skin stretched over elliptical rings listed bottom to top, closed at both ends. */
export function loft(key: string, rings: Ring[], seg = 28): BufferGeometry {
  return cached(`loft|${key}`, () => {
    const pos: number[] = [];
    const idx: number[] = [];
    for (const ring of rings) {
      for (let j = 0; j < seg; j++) {
        const a = (j / seg) * Math.PI * 2;
        pos.push((ring.x ?? 0) + ring.rx * Math.cos(a), ring.y, (ring.z ?? 0) + ring.rz * Math.sin(a));
      }
    }
    for (let i = 0; i < rings.length - 1; i++) {
      for (let j = 0; j < seg; j++) {
        const a = i * seg + j;
        const b = (i + 1) * seg + j;
        const c = i * seg + ((j + 1) % seg);
        const d = (i + 1) * seg + ((j + 1) % seg);
        idx.push(a, b, c, b, d, c);
      }
    }
    const first = rings[0];
    const last = rings[rings.length - 1];
    const bottom = pos.length / 3;
    pos.push(first.x ?? 0, first.y, first.z ?? 0);
    const top = bottom + 1;
    pos.push(last.x ?? 0, last.y, last.z ?? 0);
    const lastRow = (rings.length - 1) * seg;
    for (let j = 0; j < seg; j++) {
      idx.push(bottom, j, (j + 1) % seg);
      idx.push(top, lastRow + ((j + 1) % seg), lastRow + j);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });
}

/** Front surface of a loft, for laying details on it. */
export function loftSurface(rings: Ring[]): Surface {
  return (x, y) => {
    let i = 0;
    while (i < rings.length - 2 && y > rings[i + 1].y) i++;
    const a = rings[i];
    const b = rings[i + 1];
    const t = Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y || 1)));
    const rx = a.rx + (b.rx - a.rx) * t;
    const rz = a.rz + (b.rz - a.rz) * t;
    const cx = (a.x ?? 0) + ((b.x ?? 0) - (a.x ?? 0)) * t;
    const cz = (a.z ?? 0) + ((b.z ?? 0) - (a.z ?? 0)) * t;
    const u = Math.max(-1, Math.min(1, (x - cx) / (rx || 1)));
    return cz + rz * Math.sqrt(1 - u * u);
  };
}

/**
 * A sphere whose every direction is moved by `map`. Directions use y up and
 * z towards the viewer; the seam is at the back.
 */
export function shell(key: string, map: (d: Vector3, out: Vector3) => void, wSeg = 56, hSeg = 36): BufferGeometry {
  return cached(`shell|${key}`, () => {
    const pos: number[] = [];
    const idx: number[] = [];
    const d = new Vector3();
    const p = new Vector3();
    for (let i = 0; i <= hSeg; i++) {
      const theta = (i / hSeg) * Math.PI;
      for (let j = 0; j < wSeg; j++) {
        const phi = -Math.PI + (j / wSeg) * Math.PI * 2;
        d.set(Math.sin(theta) * Math.sin(phi), Math.cos(theta), Math.sin(theta) * Math.cos(phi));
        map(d, p);
        pos.push(p.x, p.y, p.z);
      }
    }
    for (let i = 0; i < hSeg; i++) {
      for (let j = 0; j < wSeg; j++) {
        const a = i * wSeg + j;
        const b = (i + 1) * wSeg + j;
        const c = i * wSeg + ((j + 1) % wSeg);
        const e = (i + 1) * wSeg + ((j + 1) % wSeg);
        idx.push(a, b, c, b, e, c);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });
}

/** Round tube through 3D points. */
export function tubeGeometry(pts: P3[], radius: number, closed = false): BufferGeometry {
  const curve = new CatmullRomCurve3(pts.map((p) => new Vector3(...p)), closed, 'centripetal');
  return new TubeGeometry(curve, Math.max(8, pts.length * 4), radius, 6, closed);
}

const orient = (pts: P2[]): P2[] => {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    area += x1 * y2 - x2 * y1;
  }
  return area < 0 ? [...pts].reverse() : pts;
};

const flats = new Map<number, Surface>();
/** A flat surface facing the viewer at depth `z`. */
export function flatSurface(z: number): Surface {
  const k = Math.round(z * 10) / 10;
  let s = flats.get(k);
  if (!s) {
    s = () => k;
    flats.set(k, s);
  }
  return s;
}

/**
 * A filled outline laid on a surface. The outline must be visible from its centre.
 * With `rim`, the edge rolls down by that much, like a piece of thick cloth.
 */
export function patchGeometry(surface: Surface, outline: P2[], lift: number, rings = 4, rim = 0): BufferGeometry {
  const pts = orient(outline);
  const n = pts.length;
  const cx = pts.reduce((s, p) => s + p[0], 0) / n;
  const cy = pts.reduce((s, p) => s + p[1], 0) / n;
  const pos: number[] = [];
  const idx: number[] = [];
  // How far in from the edge each ring lies, and how far below the top.
  const steps: P2[] = [];
  if (rim > 0) steps.push([0, rim + 1], [0, rim * 0.45], [0.35, rim * 0.12]);
  for (let k = 0; k < rings; k++) steps.push([k, 0]);
  if (rim > 0) steps[3] = [0.8, 0];
  rings = steps.length;
  const size = Math.max(...pts.map((p) => Math.hypot(p[0] - cx, p[1] - cy))) || 1;
  const last = steps[rings - 1][0] + 1;
  for (const [step, drop] of steps) {
    // The rolled edge is the same width on big and small patches.
    const t = rim > 0 && step < 1 ? 1 - Math.min(step * rim * 2, size * 0.3) / size : 1 - step / last;
    for (const [x, y] of pts) {
      const px = cx + (x - cx) * t;
      const py = cy + (y - cy) * t;
      pos.push(px, py, surface(px, py) + lift - drop);
    }
  }
  const centre = pos.length / 3;
  pos.push(cx, cy, surface(cx, cy) + lift);
  for (let k = 0; k < rings - 1; k++) {
    for (let i = 0; i < n; i++) {
      const a = k * n + i;
      const b = k * n + ((i + 1) % n);
      const c = (k + 1) * n + i;
      const d = (k + 1) * n + ((i + 1) % n);
      idx.push(a, b, c, b, d, c);
    }
  }
  const inner = (rings - 1) * n;
  for (let i = 0; i < n; i++) idx.push(inner + i, inner + ((i + 1) % n), centre);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A strip between two lines with the same number of points, laid on a surface. */
export function bandGeometry(surface: Surface, outer: P2[], inner: P2[], lift: number, steps = 4): BufferGeometry {
  const n = Math.min(outer.length, inner.length);
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < n; i++) {
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      const x = outer[i][0] + (inner[i][0] - outer[i][0]) * t;
      const y = outer[i][1] + (inner[i][1] - outer[i][1]) * t;
      pos.push(x, y, surface(x, y) + lift);
    }
  }
  const w = steps + 1;
  // Face the viewer whichever way the two lines run.
  const e1x = outer[1][0] - outer[0][0];
  const e1y = outer[1][1] - outer[0][1];
  const e2x = inner[0][0] - outer[0][0];
  const e2y = inner[0][1] - outer[0][1];
  const flip = e1x * e2y - e1y * e2x < 0;
  for (let i = 0; i < n - 1; i++) {
    for (let k = 0; k < steps; k++) {
      const a = i * w + k;
      const b = (i + 1) * w + k;
      const c = i * w + k + 1;
      const d = (i + 1) * w + k + 1;
      if (flip) idx.push(a, c, b, b, c, d);
      else idx.push(a, b, c, b, d, c);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Outward direction of a surface at a point. */
export function surfaceNormal(surface: Surface, x: number, y: number, out: Vector3): Vector3 {
  const e = 0.5;
  const dx = (surface(x + e, y) - surface(x - e, y)) / (2 * e);
  const dy = (surface(x, y + e) - surface(x, y - e)) / (2 * e);
  return out.set(-dx, -dy, 1).normalize();
}

/**
 * Copy of a geometry whose normals are averaged over vertices at the same
 * place, so pushing it out along them (for an ink outline) leaves no gaps at hard edges.
 */
export function hullOf(geometry: BufferGeometry): BufferGeometry {
  let h = hulls.get(geometry);
  if (h) return h;
  h = geometry.clone();
  const pos = h.getAttribute('position');
  const nor = h.getAttribute('normal');
  const sums = new Map<string, [number, number, number]>();
  const keys: string[] = [];
  for (let i = 0; i < pos.count; i++) {
    const k = `${pos.getX(i).toFixed(2)},${pos.getY(i).toFixed(2)},${pos.getZ(i).toFixed(2)}`;
    keys.push(k);
    const s = sums.get(k) ?? [0, 0, 0];
    s[0] += nor.getX(i);
    s[1] += nor.getY(i);
    s[2] += nor.getZ(i);
    sums.set(k, s);
  }
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = sums.get(keys[i]) as [number, number, number];
    const len = Math.hypot(x, y, z) || 1;
    nor.setXYZ(i, x / len, y / len, z / len);
  }
  hulls.set(geometry, h);
  return h;
}

/** Points along a quadratic curve from `a` to `b` bent towards `c`. */
export function quad(a: P2, c: P2, b: P2, n = 8): P2[] {
  const out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
  }
  return out;
}

/** Several curve pieces joined into one line, without repeating the joints. */
export function join(...parts: P2[][]): P2[] {
  const out: P2[] = [];
  for (const part of parts) {
    for (const p of part) {
      const last = out[out.length - 1];
      if (!last || Math.hypot(last[0] - p[0], last[1] - p[1]) > 0.01) out.push(p);
    }
  }
  return out;
}

/** Outline of an ellipse. */
export function ellipse(cx: number, cy: number, rx: number, ry: number, n = 20, from = 0, to = Math.PI * 2): P2[] {
  const out: P2[] = [];
  const full = Math.abs(to - from) >= Math.PI * 2 - 0.001;
  const count = full ? n : n + 1;
  for (let i = 0; i < count; i++) {
    const a = from + ((to - from) * i) / n;
    out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return out;
}
