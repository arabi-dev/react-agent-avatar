import { BufferGeometry, Float32BufferAttribute } from 'three';
import { cached, type P3 } from '../geo';

/**
 * Distance to the surface of a form: negative inside, positive outside. Forms
 * melt into each other with `smin`, which is what makes a nose grow out of a
 * face or a finger out of a palm without a seam.
 */
export type Sdf = (x: number, y: number, z: number) => number;

export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (lo: number, hi: number, v: number) => {
  const t = clamp((v - lo) / (hi - lo));
  return t * t * (3 - 2 * t);
};
/** A bump of height 1 around `at`, about `width` wide to each side. */
export const bell = (v: number, at: number, width: number) => Math.exp(-(((v - at) / width) ** 2));

/** Union of two forms, blended over a distance `k`. */
export function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}
/** What is in both forms, with the edge rounded over `k`. */
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

export const sphere = (x: number, y: number, z: number, r: number) => Math.hypot(x, y, z) - r;

export function ellipsoid(x: number, y: number, z: number, rx: number, ry: number, rz: number): number {
  const k0 = Math.hypot(x / rx, y / ry, z / rz);
  if (k0 < 0.001) return -Math.min(rx, ry, rz);
  return (k0 * (k0 - 1)) / Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
}

/** Round-ended rod from `a` (radius `ra`) to `b` (radius `rb`). */
export function rod(x: number, y: number, z: number, a: P3, b: P3, ra: number, rb = ra): number {
  const bx = b[0] - a[0];
  const by = b[1] - a[1];
  const bz = b[2] - a[2];
  const px = x - a[0];
  const py = y - a[1];
  const pz = z - a[2];
  const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1));
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t);
}

/** Box with half sizes `hx`, `hy`, `hz` and edges rounded by `r`. */
export function roundBox(x: number, y: number, z: number, hx: number, hy: number, hz: number, r: number): number {
  const qx = Math.abs(x) - hx + r;
  const qy = Math.abs(y) - hy + r;
  const qz = Math.abs(z) - hz + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
}

/** Ring in the plane facing z, with tube radius `t`. */
export const ringForm = (x: number, y: number, z: number, r: number, t: number) => Math.hypot(Math.hypot(x, y) - r, z) - t;

/** Grid points along each side of the blocks that are looked at first. */
const BLOCK = 4;

/** Mesh of a form inside a box, with one vertex per crossed cell ("surface nets") and smooth normals. */
export function meshSdf(key: string, f: Sdf, min: P3, max: P3, step: number): BufferGeometry {
  return cached(`sdf|${key}`, () => {
    const n = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / step) + 1);
    const [nx, ny, nz] = n;
    const values = new Float32Array(nx * ny * nz);
    const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
    // Most of the box is far from the surface. There one look at the middle of a
    // block tells the side for all of it; a block that is close is looked at again
    // in smaller ones. `near` marks the points whose cells may touch the surface.
    const near = new Uint8Array(nx * ny * nz);
    const fill = (i0: number, j0: number, k0: number, size: number) => {
      const i1 = Math.min(nx, i0 + size);
      const j1 = Math.min(ny, j0 + size);
      const k1 = Math.min(nz, k0 + size);
      const mid = ((size - 1) / 2) * step;
      const d = f(min[0] + i0 * step + mid, min[1] + j0 * step + mid, min[2] + k0 * step + mid);
      // The forms are not exact distances, so the middle must be twice as far
      // away as the cells of the block reach.
      const skip = Math.abs(d) > (mid + step) * Math.sqrt(3) * 2;
      if (!skip && size > 2) {
        for (let k = k0; k < k1; k += 2) for (let j = j0; j < j1; j += 2) for (let i = i0; i < i1; i += 2) fill(i, j, k, 2);
        return;
      }
      for (let k = k0; k < k1; k++)
        for (let j = j0; j < j1; j++)
          for (let i = i0; i < i1; i++) {
            const q = at(i, j, k);
            values[q] = skip ? d : f(min[0] + i * step, min[1] + j * step, min[2] + k * step);
            near[q] = skip ? 0 : 1;
          }
    };
    for (let k = 0; k < nz; k += BLOCK) for (let j = 0; j < ny; j += BLOCK) for (let i = 0; i < nx; i += BLOCK) fill(i, j, k, BLOCK);

    const pos: number[] = [];
    const nor: number[] = [];
    const idx: number[] = [];
    const vertex = new Int32Array(nx * ny * nz).fill(-1);
    const c = new Float32Array(8);
    for (let k = 0; k < nz - 1; k++)
      for (let j = 0; j < ny - 1; j++)
        for (let i = 0; i < nx - 1; i++) {
          if (!near[at(i, j, k)]) continue;
          let inside = 0;
          for (let q = 0; q < 8; q++) {
            c[q] = values[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))];
            if (c[q] < 0) inside++;
          }
          if (inside === 0 || inside === 8) continue;
          let sx = 0;
          let sy = 0;
          let sz = 0;
          let count = 0;
          for (let q = 0; q < 8; q++)
            for (let b = 1; b < 8; b <<= 1) {
              const w = q | b;
              if (w === q || c[q] < 0 === c[w] < 0) continue;
              const t = c[q] / (c[q] - c[w]);
              sx += (q & 1) + (b === 1 ? t : 0);
              sy += ((q >> 1) & 1) + (b === 2 ? t : 0);
              sz += (q >> 2) + (b === 4 ? t : 0);
              count++;
            }
          let x = min[0] + (i + sx / count) * step;
          let y = min[1] + (j + sy / count) * step;
          let z = min[2] + (k + sz / count) * step;
          const e = step * 0.4;
          let gx = 0;
          let gy = 0;
          let gz = 0;
          // Slide the vertex onto the true surface, then keep the slope there as its normal.
          for (let pass = 0; pass < 2; pass++) {
            gx = f(x + e, y, z) - f(x - e, y, z);
            gy = f(x, y + e, z) - f(x, y - e, z);
            gz = f(x, y, z + e) - f(x, y, z - e);
            const l = Math.hypot(gx, gy, gz) || 1;
            gx /= l;
            gy /= l;
            gz /= l;
            if (pass === 0) {
              const d = clamp(f(x, y, z), -step * 0.5, step * 0.5);
              x -= gx * d;
              y -= gy * d;
              z -= gz * d;
            }
          }
          vertex[at(i, j, k)] = pos.length / 3;
          pos.push(x, y, z);
          nor.push(gx, gy, gz);
        }

    const quad = (a: number, b: number, d: number, e: number, flip: boolean) => {
      if (a < 0 || b < 0 || d < 0 || e < 0) return;
      if (flip) idx.push(a, d, b, b, d, e);
      else idx.push(a, b, d, b, e, d);
    };
    for (let k = 1; k < nz - 1; k++)
      for (let j = 1; j < ny - 1; j++)
        for (let i = 1; i < nx - 1; i++) {
          if (!near[at(i, j, k)]) continue;
          const inside = values[at(i, j, k)] < 0;
          const v = (a: number, b: number, d: number) => vertex[at(i - a, j - b, k - d)];
          if (inside !== values[at(i + 1, j, k)] < 0) quad(v(0, 1, 1), v(0, 0, 1), v(0, 1, 0), v(0, 0, 0), !inside);
          if (inside !== values[at(i, j + 1, k)] < 0) quad(v(1, 0, 1), v(1, 0, 0), v(0, 0, 1), v(0, 0, 0), !inside);
          if (inside !== values[at(i, j, k + 1)] < 0) quad(v(1, 1, 0), v(0, 1, 0), v(1, 0, 0), v(0, 0, 0), !inside);
        }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    return g;
  });
}
