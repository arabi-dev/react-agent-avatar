import { isLight, shade } from '../../color';
import type { ShoeStyle } from '../../types';
import type { P3 } from '../geo';
import { Ball, Solid, Tube } from '../prims';
import type { P } from './Body';
import { legLine } from './Clothes';
import type { Kind } from './material';
import { clamp, ellipsoid, meshSdf, mix, rod, type Sdf, smax, smin, smooth } from './sdf';

// A shoe stands on y = 0 with the ankle above z = 0 and the toes along z. It is
// 19 wide and 38 long; both feet use the same model, turned out a little.

/** Distance from the outline of a foot seen from above. `slim` narrows the toes to a point. */
function footprint(x: number, z: number, grow = 0, slim = 0): number {
  const t = clamp((z + 5) / 20);
  const px = x;
  const pz = z - mix(-5, 15, t);
  return Math.hypot(px, pz) - mix(7.4, 9 - slim, t) - 0.9 * Math.sin(Math.PI * t) * (1 - slim * 0.2) - grow;
}

/** Slab with the outline of a foot, rounded by `r`. */
const slab = (x: number, y: number, z: number, y0: number, y1: number, r: number, grow = 0, slim = 0) => {
  const a = footprint(x, z, grow, slim) + r;
  const b = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r;
};

/** The upper: a round toe rising to the ankle. */
const upper = (toe: number, instep: number, slim = 0, grow = 0): Sdf => (x, y, z) => {
  let d = ellipsoid(x, y - 2, z - 13.5, 8.6 - slim * 0.8 + grow, toe + grow, 11 + slim * 1.4 + grow);
  d = smin(d, ellipsoid(x, y - 5, z + 3, 7.6 + grow, instep + grow, 9.4 + grow), 7);
  d = smin(d, rod(x, y, z, [0, instep - 1, 0], [0, toe - 2, 13], 6 + grow, 5 + grow), 6);
  return smax(d, footprint(x, z, grow - 0.4, slim), 2);
};

const LOW: P3 = [-13, -1, -17];
const HIGH: P3 = [13, 24, 31];
const TALL: P3 = [13, 48, 31];

interface Piece {
  form: Sdf;
  high?: P3;
  step?: number;
}

/** Cut flat above the sole. */
const above = (f: Sdf, y0: number): Sdf => (x, y, z) => smax(f(x, y, z), y0 - y, 0.8);
/** Hollow for the ankle. */
const opened = (f: Sdf, y0: number, r = 6.6): Sdf => (x, y, z) => smax(f(x, y, z), -rod(x, y, z, [0, y0 + 2, -1.5], [0, y0 + 30, -3], r), 1.6);

/** Cut off below the hem of long trousers, which would not fit over it. */
const under = (f: Sdf): Sdf => (x, y, z) => smax(f(x, y, z), y - 19, 1);

const foot = upper(8, 16, 1.6, -0.9);

const PIECES: Record<string, Piece> = {
  sole: { form: (x, y, z) => slab(x, y, z, 0, 4.6 + 1.2 * smooth(8, -10, z), 1.4, 0.8) },
  thinSole: { form: (x, y, z) => slab(x, y, z, 0, 2.6, 0.9, 0.7) },
  dressSole: { form: (x, y, z) => smin(slab(x, y, z, 1, 2.8, 0.7, 0.7, 2.6), smax(slab(x, y, z, 0, 3, 0.6, 0.4), z + 3, 0.5), 0.5) },
  bootSole: { form: (x, y, z) => smax(slab(x, y, z, 0, 5.2, 1, 1), -smax(y - 1.6, Math.abs(((((z + 40) % 5) + 5) % 5) - 2.5) - 0.8, 0.4), 0.4) },
  sneaker: { form: above(opened(upper(10, 17), 17), 3.6) },
  toecap: { form: (x, y, z) => smax(smax(upper(10, 17, 0, 0.55)(x, y, z), 18 - z, 0.6), y - 9.6 + (z - 18) * 0.12, 0.6) },
  heeltab: { form: (x, y, z) => smax(smax(upper(10, 17, 0, 0.6)(x, y, z), z + 7, 0.6), Math.abs(y - 10) - 5.4, 0.6) },
  tongue: { form: (x, y, z) => ellipsoid(x, (y - 17.4) * 0.8 + (z - 6) * 0.5, (z - 6) * 0.9 - (y - 17.4) * 0.35, 4.6, 5.4, 2) },
  high: { form: above(opened((x, y, z) => smin(upper(10, 17)(x, y, z), rod(x, y, z, [0, 12, -1.5], [0, 31, -1.5], 9.6, 9.4), 4), 27, 7.4), 3.6), high: TALL },
  boot: { form: above(opened((x, y, z) => smin(upper(11, 17)(x, y, z), rod(x, y, z, [0, 12, -1.5], [0, 39, -1.5], 9.6, 10.6) + 0.3 * Math.sin(y * 0.7 + x * 0.1) * smooth(26, 14, y), 4), 36, 9), 4), high: TALL },
  bootLow: { form: under(above((x, y, z) => smin(upper(11, 17)(x, y, z), rod(x, y, z, [0, 12, -1.5], [0, 39, -1.5], 8.4, 8.4), 4), 4)) },
  highLow: { form: under(above((x, y, z) => smin(upper(10, 17)(x, y, z), rod(x, y, z, [0, 12, -1.5], [0, 31, -1.5], 8.4, 8.4), 4), 3.6)) },
  dress: { form: above(opened(upper(7.6, 15, 2.6), 15), 2.2) },
  loafer: { form: above(opened(upper(8, 14, 1), 12, 7), 2) },
  flat: { form: above((x, y, z) => smax(smax(upper(6.6, 11, 1.8)(x, y, z), y - 8.4, 0.8), -ellipsoid(x, y - 9, z - 1.5, 6.4, 5.4, 12), 1), 1.4) },
  // Heels: the foot stands on its toes.
  heel: {
    form: (x, y, z) => {
      const lift = 13 * smooth(12, -7, z);
      return smax(smax(upper(6.4, 10, 2.4)(x, y - lift, z), 1.2 - (y - lift), 0.8), -ellipsoid(x, y - 9 - lift, z - 1, 5.8, 5.6, 10.5), 1);
    },
  },
  heelSole: { form: (x, y, z) => slab(x, y - 13 * smooth(12, -7, z), z, 0, 1.8, 0.6, 0.3, 2.4) },
  stiletto: { form: (x, y, z) => rod(x, y, z, [0, 0.8, -10.5], [0, 13.5, -8.5], 1.5, 3.8) },
  foot: { form: above(foot, 0.4) },
  heelFoot: { form: (x, y, z) => foot(x, y - 13 * smooth(12, -7, z) - 1, z) },
  bare: {
    form: (x, y, z) => {
      let d = above((a, b, q) => smax(upper(6.4, 15, 1.4, -1)(a, b, q), q - 17, 3), 0.6)(x, y, z);
      [[-5.4, 17, 2.9], [-1.7, 18.4, 2.2], [1.4, 17.7, 2.05], [4.1, 16.2, 1.9], [6.3, 14, 1.75]].forEach(([tx, tz, r]) => {
        d = smin(d, rod(x, y, z, [tx * 0.92, 4, tz - 5], [tx, r + 0.3, tz + 2.6], r * 0.95, r), 0.9);
      });
      return d;
    },
  },
};

function Part({ name, color, kind }: { name: string; color: string; kind: Kind }) {
  const { form, high = HIGH, step = 0.8 } = PIECES[name];
  return <Solid geometry={meshSdf(`shoe|${name}`, form, LOW, high, step)} color={color} kind={kind} />;
}

/** Laces zigzagging up the instep. `at` gives height and depth for a step. */
function Laces({ n, at, color, w = 4.4 }: { n: number; at: (i: number) => [number, number]; color: string; w?: number }) {
  return Array.from({ length: n }, (_, i) => {
    const [y, z] = at(i);
    return <Tube key={i} pts={[[-w, y - 1.6, z - 0.4], [-w * 0.5, y, z + 0.5], [w * 0.5, y, z + 0.5], [w, y - 1.6, z - 0.4]]} r={0.78} color={color} />;
  });
}

/** Right shoe: the big toe is on the -x side. */
function Shoe({ style, color, skin, covered }: { style: ShoeStyle; color: string; skin: string; covered: boolean }) {
  const dark = shade(color, -0.3);
  const rubber = isLight(color) ? '#D5D9DF' : '#FFFFFF';
  const lace = isLight(color) ? '#8A92A0' : '#FFFFFF';
  switch (style) {
    case 'boots':
      return (
        <>
          <Part name={covered ? 'bootLow' : 'boot'} color={color} kind="leather" />
          <Part name="bootSole" color={isLight(color) ? '#4B5563' : shade(color, -0.55)} kind="rubber" />
          <Laces n={covered ? 1 : 5} at={(i) => [19.5 + i * 4.3, 10.6 - i * 0.85]} color={shade(color, 0.45)} w={4} />
        </>
      );
    case 'highTops':
      return (
        <>
          <Part name={covered ? 'highLow' : 'high'} color={color} kind="cloth" />
          <Part name="toecap" color={rubber} kind="rubber" />
          <Part name="sole" color={rubber} kind="rubber" />
          <Laces n={covered ? 2 : 5} at={(i) => [16 + i * 3.7, 12.6 - i * 1.35]} color={lace} />
          {!covered && <Ball at={[8.8, 21, -1.5]} r={[1.1, 3.4, 3.4]} color={rubber} kind="rubber" />}
        </>
      );
    case 'formal':
      return (
        <>
          <Part name="dress" color={color} kind="leather" />
          <Part name="dressSole" color={shade(color, -0.6)} kind="rubber" />
          <Laces n={3} at={(i) => [13 + i * 1.8, 9.4 - i * 2.6]} color={dark} w={3.2} />
        </>
      );
    case 'loafers':
      return (
        <>
          <Part name="loafer" color={color} kind="leather" />
          <Part name="thinSole" color={shade(color, -0.55)} kind="rubber" />
          <Tube pts={[[-7.6, 7.4, 8.6], [-4, 11, 9.6], [0, 12, 9.8], [4, 11, 9.6], [7.6, 7.4, 8.6]]} r={1.5} color={dark} kind="leather" />
          <Tube pts={[[-2.6, 12.6, 10.4], [2.6, 12.6, 10.4]]} r={0.9} color="#D9A441" kind="metal" />
        </>
      );
    case 'heels':
      return (
        <>
          <Part name="heelFoot" color={skin} kind="skin" />
          <Part name="heel" color={color} kind="leather" />
          <Part name="heelSole" color={dark} kind="leather" />
          <Part name="stiletto" color={dark} kind="plastic" />
        </>
      );
    case 'flats':
      return (
        <>
          <Part name="foot" color={skin} kind="skin" />
          <Part name="flat" color={color} kind="satin" />
          {[-1, 1].map((s) => (
            <Ball key={s} at={[s * 2, 7.4, 14.6]} r={[2.2, 1.5, 0.9]} rot={[-0.6, 0, s * 0.35]} color={dark} kind="satin" />
          ))}
        </>
      );
    case 'sandals':
      return (
        <>
          <Part name="bare" color={skin} kind="skin" />
          <Part name="thinSole" color={shade(color, -0.45)} kind="rubber" />
          <Tube pts={[[-8.6, 2.5, 11], [-5.4, 8, 11], [0, 9.8, 11], [5.4, 8, 11], [8.6, 2.5, 11]]} r={1.9} color={color} kind="leather" />
          <Tube pts={[[-7.4, 3, -2], [-5.6, 11, 4], [0, 14.6, 6], [5.6, 11, 4], [7.4, 3, -2]]} r={1.5} color={color} kind="leather" />
        </>
      );
    case 'barefoot':
      return <Part name="bare" color={skin} kind="skin" />;
    default:
      return (
        <>
          <Part name="sneaker" color={color} kind="leather" />
          <Part name="toecap" color={shade(color, isLight(color) ? -0.08 : 0.14)} kind="leather" />
          <Part name="heeltab" color={rubber} kind="leather" />
          <Part name="tongue" color={shade(color, isLight(color) ? -0.12 : 0.2)} kind="cloth" />
          <Part name="sole" color={rubber} kind="rubber" />
          <Laces n={4} at={(i) => [12.4 + i * 1.9, 13.4 - i * 2.3]} color={lace} />
        </>
      );
  }
}

export function Shoes({ c, g }: P) {
  // Long trousers reach down over the ankle.
  const covered = c.topStyle === 'overalls' || (c.topStyle !== 'dress' && !['shorts', 'skirt', 'longSkirt', 'leggings'].includes(c.bottomStyle));
  const size = 0.7 + g.hh * 0.0155;
  return [-1, 1].map((k) => {
    const [x, , z] = legLine(g, k)[4];
    return (
      <group key={k} position={[x + k * 0.6, 0, z]} rotation={[0, k * 0.16, 0]} scale={[k * size, size, size]}>
        <Shoe style={c.shoeStyle} color={c.shoeColor} skin={c.faceColor} covered={covered} />
      </group>
    );
  });
}
