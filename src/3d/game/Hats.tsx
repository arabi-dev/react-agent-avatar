import type { BufferGeometry } from 'three';
import { shade } from '../../color';
import type { AvatarFullConfig } from '../../types';
import { cached, dome, type P3, type Ring, torus } from '../geo';
import { hairline, HEADS } from '../head';
import { Hat as PlainHat } from '../parts/Hats3D';
import { Ball, Box, Limb, Solid, Tube } from '../prims';
import { addSweep, Builder, creases, noise, shell, sweep } from './form';
import { bell, clamp, meshSdf, mix, smax, smooth, sphere } from './sdf';
import { scalpGeometry } from './skull';

type C = AvatarFullConfig;

/** Hats are modelled on the oval head and stretched to fit wider or narrower ones. */
const fitHead = (c: C): P3 => [HEADS[c.faceShape].rx / 36, 1, HEADS[c.faceShape].rz / 36];

/** Rings of a round hat from [radius, height] points. */
const round = (pts: [number, number][], deep = 1): Ring[] => pts.map(([r, y]) => ({ y, rx: r, rz: r * deep }));

interface BrimSpec {
  inner: number;
  /** Outer radius and height of the brim by angle (0 front). */
  outer: (a: number) => number;
  y: (a: number, t: number) => number;
  thick?: number;
}

/** Brim of a hat: a ring of stiff cloth with a rounded edge. */
function brim(key: string, { inner, outer, y, thick = 1.3 }: BrimSpec): BufferGeometry {
  return cached(`brim|${key}`, () => {
    const b = new Builder();
    const seg = 96;
    const n = 10;
    // Out along the underside, round the edge and back along the top.
    const rows: [number, number][] = [];
    for (let i = 0; i <= n; i++) rows.push([i / n, -1]);
    rows.push([1.012, -0.4], [1.012, 0.4]);
    for (let i = n; i >= 0; i--) rows.push([i / n, 1]);
    for (const [t, side] of rows)
      for (let j = 0; j < seg; j++) {
        const a = (j / seg) * Math.PI * 2;
        const at = a > Math.PI ? a - Math.PI * 2 : a;
        const r = mix(inner, outer(at), t);
        b.vertex(Math.sin(a) * r, y(at, t) + side * thick, Math.cos(a) * r);
      }
    b.grid(0, rows.length, seg, true);
    return b.build();
  });
}

/** Ball of wool. */
const pompom = () => meshSdf('pompom', (x, y, z) => sphere(x, y, z, 8.6) - 2 * (noise(x * 0.75 + 20, y * 0.75 + 20, z * 0.75 + 20) - 0.5), [-12, -12, -12], [12, 12, 12], 0.8);

/** Curved bill of a cap. */
const bill = () =>
  meshSdf(
    'bill',
    (x, y, z) => {
      const plan = (Math.hypot(x / 29, (z - 27) / 30) - 1) * 26;
      const height = Math.abs(y + 0.0105 * x * x + 0.0032 * (z - 24) ** 2) - 1.2;
      return smax(smax(plan, height, 1.4), 24 - z, 1);
    },
    [-32, -15, 18],
    [32, 4, 60],
    1,
  );

/** Bands of cloth wound around the head, each tilted against the one below. */
function turbanGeometry(c: C): BufferGeometry {
  const h = HEADS[c.faceShape];
  return cached(`turban2|${c.faceShape}`, () => {
    const b = new Builder();
    for (let i = 0; i < 8; i++) {
      const lean = i % 2 ? -1 : 1;
      const level = 0.4 + Math.floor(i / 2) * 0.155;
      const pts: P3[] = Array.from({ length: 33 }, (_, k) => {
        const a = (k / 32) * Math.PI * 2 - Math.PI;
        // Low at one temple, high at the other, and lower at the back.
        const dy = clamp(level + lean * 0.13 * Math.sin(a) - 0.13 * (1 - Math.cos(a)) * 0.5, -0.5, 0.97);
        const r = Math.sqrt(1 - dy * dy);
        const out = 1.13 + 0.03 * i;
        return [Math.sin(a) * r * h.rx * out, dy * h.ryT * 1.1 + 4 + i * 0.7, Math.cos(a) * r * h.rz * out];
      });
      addSweep(b, pts, {
        r: () => 7.8,
        flat: 0.55,
        relief: (x, t) => 0.55 * Math.cos(x * 7 + 3 * Math.sin(t * 9 + i)) + 0.5 * (noise(t * 14, x, i) - 0.5),
        up: (p) => p.clone().setY(p.y * 0.55).normalize(),
        light: (_, x) => 0.9 + 0.12 * Math.cos(x),
        rows: 100,
        seg: 26,
      });
    }
    return b.build();
  });
}

export function Hat({ c, sh }: { c: C; sh: number }) {
  const fill = c.hatColor;
  const dark = shade(fill, -0.16);
  const ribbon = shade(fill, -0.5);
  const fit = fitHead(c);
  switch (c.hatStyle) {
    case 'beanie': {
      const ribs = (a: number, y: number) => 0.85 * Math.cos(a * 30) * smooth(66, 50, y);
      return (
        <group scale={fit}>
          <Solid geometry={shell('beanie2', round([[41.5, 10], [42, 24], [38.5, 40], [29, 53], [16, 60.5], [3, 63]]), { relief: (a, y) => ribs(a, y) + 0.6 * creases(a, y, 14, 0.6, 5) * bell(y, 34, 16), seg: 240, rows: 40 }).geometry} color={fill} kind="cloth" />
          <Solid geometry={shell('beanieCuff', round([[42.6, 6], [45, 9], [45.4, 16], [44.6, 22], [41.6, 24]]), { relief: (a) => 0.9 * Math.cos(a * 30), seg: 240, rows: 20 }).geometry} color={dark} kind="cloth" />
          <Solid geometry={pompom()} position={[0, 69, 0]} color={dark} kind="cloth" />
        </group>
      );
    }
    case 'cap':
      return (
        <group scale={fit} rotation={[-0.06, 0, 0]}>
          <Solid
            geometry={shell('cap2', round([[39.6, 12], [40.2, 20], [39, 34], [33, 47], [21, 55.5], [3, 58.6]]), {
              // Six panels sewn together, flat in front.
              relief: (a, y) => {
                const panel = Math.abs(((((a + Math.PI / 6) / (Math.PI / 3)) % 1) + 1) % 1 - 0.5);
                return -0.75 * bell(panel, 0.5, 0.035) * smooth(59, 52, y) + 1.4 * Math.max(0, Math.cos(a)) ** 3 * bell(y, 38, 14);
              },
              seg: 240,
            }).geometry}
            color={fill}
          />
          <Solid geometry={bill()} position={[0, 17, 8]} color={dark} />
          <Ball at={[0, 58.8, 0]} r={[3.2, 1.8, 3.2]} color={dark} />
        </group>
      );
    case 'turban':
      return (
        <>
          <Solid geometry={scalpGeometry(c, 'turban', hairline(0.5, 0.2, -0.1), 8)} color={dark} />
          <Solid geometry={turbanGeometry(c)} color={fill} />
        </>
      );
    case 'fedora':
      return (
        <group scale={fit} rotation={[-0.05, 0, 0]}>
          <Solid
            geometry={shell('fedora2', round([[34, 27], [33.4, 40], [31.4, 53], [27, 62], [16, 65.6], [2, 64.4]], 1.1), {
              // Pinched at the front, with a crease along the top.
              relief: (a, y) => -6.5 * bell(Math.abs(a), 0.62, 0.36) * smooth(42, 60, y),
            }).geometry}
            color={fill}
          />
          <Solid geometry={shell('fedoraRibbon', round([[34.2, 30], [34.9, 31], [34.6, 41], [33.6, 42]], 1.1)).geometry} color={ribbon} kind="satin" />
          <Solid geometry={brim('fedora', { inner: 32, outer: (a) => 57 + 3 * Math.cos(a), y: (a, t) => 28.5 + t * t * (1.5 - 6.5 * Math.cos(a) + 3 * Math.sin(a) ** 2) })} scale={[1, 1, 1.05]} color={fill} />
        </group>
      );
    case 'cowboy':
      return (
        <group scale={fit} rotation={[-0.04, 0, 0]}>
          <Solid
            geometry={shell('cowboy2', round([[34, 27], [33, 42], [30.5, 58], [26, 67], [15, 69], [2, 65]], 1.12), {
              relief: (a, y) => -6 * bell(Math.abs(a), 0.7, 0.4) * smooth(44, 64, y),
            }).geometry}
            color={fill}
            kind="leather"
          />
          <Solid geometry={shell('cowboyRibbon', round([[34.2, 30], [34.8, 31], [34.4, 37], [33.4, 38]], 1.12)).geometry} color={ribbon} kind="leather" />
          <Ball at={[0, 34, 39.4]} r={[4, 3.4, 1.2]} color="#D9A441" kind="metal" />
          <Solid geometry={brim('cowboy', { inner: 32, outer: (a) => 62 + 6 * Math.abs(Math.sin(a)), y: (a, t) => 28.5 + t ** 2.2 * (22 * Math.abs(Math.sin(a)) ** 2.4 - 7 * Math.cos(a) ** 2) })} color={fill} kind="leather" />
        </group>
      );
    case 'bucket':
      return (
        <group scale={fit}>
          <Solid geometry={shell('bucket2', round([[39.4, 22], [38.4, 36], [35.6, 50], [31.6, 57], [18, 59.8], [2, 60.4]]), { relief: (a, y) => 0.7 * creases(a, y, 11, 0.5, 8) * bell(y, 34, 14) }).geometry} color={fill} />
          <Tube pts={Array.from({ length: 24 }, (_, i): P3 => [Math.sin((i / 24) * Math.PI * 2) * 34.6, 55, Math.cos((i / 24) * Math.PI * 2) * 34.6])} r={0.8} closed color={dark} />
          <Solid geometry={brim('bucket', { inner: 38, outer: (a) => 55 + 0.8 * Math.sin(a * 5), y: (a, t) => 26 - 14 * t ** 0.9 - 1.2 * Math.cos(a * 3) * t, thick: 1.1 })} color={dark} />
        </group>
      );
    case 'beret':
      return (
        <group rotation={[0.04, 0, -0.2]} scale={fit}>
          <Solid geometry={shell('beret2', [{ y: 24, rx: 37, rz: 37 }, { y: 30, rx: 43, rz: 42, x: 3 }, { y: 39, rx: 48, rz: 45, x: 6 }, { y: 48, rx: 39, rz: 37, x: 7 }, { y: 53, rx: 20, rz: 19, x: 6 }, { y: 54.4, rx: 2, rz: 2, x: 6 }], { relief: (a, y) => 1.1 * creases(a, y, 12, 0.7, 13) * bell(y, 36, 10) }).geometry} color={fill} />
          <Solid geometry={torus(37.4, 2)} position={[0, 24.6, 0]} rotation={[Math.PI / 2, 0, 0]} color={dark} kind="leather" />
          <Limb a={[6, 53, 0]} b={[7, 60, 0]} ra={1.5} color={dark} />
        </group>
      );
    case 'hardHat':
      return (
        <group scale={fit}>
          <Solid geometry={dome(41.5, 46)} position={[0, 20, 0]} color={fill} kind="plastic" />
          {[-13, 0, 13].map((x) => {
            const tall = Math.sqrt(1 - (x / 41.5) ** 2);
            return <Solid key={x} geometry={sweep(`helmetRib|${x}`, Array.from({ length: 15 }, (_, i): P3 => [x, 20 + Math.sin((Math.PI * (i + 1)) / 16) * 46 * tall, Math.cos((Math.PI * (i + 1)) / 16) * 41.5 * tall]), { r: () => (x ? 1.8 : 2.8), flat: 0.7 })} color={fill} kind="plastic" />;
          })}
          <Solid geometry={brim('hardHat', { inner: 39, outer: (a) => 47 + 13 * Math.max(0, Math.cos(a)) ** 3, y: (a, t) => 20.5 - 3 * t * Math.max(0, Math.cos(a)) ** 2, thick: 1.5 })} color={fill} kind="plastic" />
        </group>
      );
    case 'graduation':
      return (
        <group scale={fit}>
          <Solid geometry={shell('grad2', round([[37.6, 17], [38, 26], [36, 40], [33, 46], [2, 46.6]])).geometry} color={fill} />
          <Box at={[0, 48.5, 0]} size={[80, 2.8, 80]} rot={[0.03, Math.PI / 4, 0]} color={shade(fill, 0.08)} />
          <Ball at={[0, 50.6, 0]} r={[3, 1.6, 3]} color="#E0A526" kind="satin" />
          <Tube pts={[[0, 51, 0], [22, 51.4, 8], [42, 50.6, 15], [44, 40, 16.5], [44, 32, 16.5]]} r={0.9} color="#E0A526" kind="satin" />
          <Ball at={[44, 31, 16.5]} r={2} color="#E0A526" kind="satin" />
          <Solid geometry={sweep('tassel', [[44, 31, 16.5], [44, 25, 16.5], [44, 17, 16.5]], { r: (t) => 1.6 + 1.4 * t, relief: (a) => 0.35 * Math.cos(a * 9), seg: 54, rows: 10 })} color="#E0A526" kind="satin" />
        </group>
      );
    case 'crown': {
      const jewels = ['#DC2626', '#2563EB', '#16A34A', '#9333EA'];
      return (
        <group scale={fit}>
          <Solid
            geometry={cached('crown2', () => {
              // A band whose top edge rises into eight points.
              const b = new Builder();
              const seg = 192;
              const rows: [number, number][] = [[-1, 0], [-1, 0.5], [-1, 1], [1, 1], [1, 0.75], [1, 0.5], [1, 0.25], [1, 0], [-1, 0]];
              for (const [side, t] of rows)
                for (let j = 0; j < seg; j++) {
                  const a = (j / seg) * Math.PI * 2;
                  const wave = Math.abs((((a / (Math.PI * 2)) * 8) % 1) - 0.5) * 2;
                  const y = 27 + t * (11 + 19 * wave ** 1.6);
                  const r = 36 + (y - 27) * 0.16 + side * 1.1;
                  b.vertex(Math.sin(a) * r, y, Math.cos(a) * r);
                }
              b.grid(0, rows.length, seg, true);
              b.idx.reverse();
              return b.build();
            })}
            color={fill}
            kind="metal"
          />
          {[28, 36].map((y) => (
            <Solid key={y} geometry={torus(36.6 + (y - 27) * 0.16, 1.5)} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} color={fill} kind="metal" />
          ))}
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i * Math.PI) / 4;
            return (
              <group key={i}>
                <Ball at={[Math.sin(a) * 41, 58.6, Math.cos(a) * 41]} r={2.8} color={fill} kind="metal" />
                <Ball at={[Math.sin(a) * 38.2, 32, Math.cos(a) * 38.2]} r={2.5} color={jewels[i % 4]} kind="glass" />
              </group>
            );
          })}
        </group>
      );
    }
    case 'hijab':
      return <Solid geometry={hijabGeometry(c)} color={fill} kind="satin" />;
    case 'egal':
      return (
        <group scale={fit}>
          <Solid geometry={ghutra(sh).geometry} color={fill} />
          {[27.5, 33].map((y, i) => (
            <Solid key={y} geometry={sweep(`agal|${i}`, Array.from({ length: 25 }, (_, k): P3 => {
              const a = (k / 24) * Math.PI * 2;
              return [Math.sin(a) * (41.6 - i * 2.2), y - 1.5 * Math.cos(a), Math.cos(a) * (41.6 - i * 2.2)];
            }), { r: () => 2.7, relief: (a, t) => 0.3 * Math.sin(t * 260 + a * 2), rows: 300, seg: 12 })} color="#16161A" />
          ))}
        </group>
      );
    default:
      // The headband is the same as in the other looks.
      return <PlainHat c={c} />;
  }
}

/** Cloth laid over the head, open at the face and falling over the shoulders. */
const ghutra = (sh: number) =>
  shell(
    `ghutra2|${sh}`,
    [
      { y: -104, rx: sh + 12, rz: Math.max(34, sh * 0.56 + 17), z: -3 },
      { y: -62, rx: sh + 10, rz: Math.max(35, sh * 0.56 + 17), z: -2 },
      { y: -30, rx: 43, rz: 39, z: -2 },
      { y: 4, rx: 42, rz: 41 },
      { y: 24, rx: 40.5, rz: 40.5 },
      { y: 38, rx: 34, rz: 34 },
      { y: 48, rx: 20, rz: 20 },
      { y: 51, rx: 2, rz: 2 },
    ],
    {
      gap: (y) => 1.02 * Math.sqrt(clamp((21 - y) / 22)) - 0.2 * smooth(-30, -90, y),
      relief: (a, y) => smooth(16, -50, y) * (2.2 * Math.sin(a * 9 + Math.sin(a * 2 + y * 0.02)) + 0.9 * Math.sin(a * 17)) + 0.9 * creases(a, y, 13, 0.5, 6) * bell(y, 8, 20),
      rows: 90,
      seg: 200,
    },
  );

/** A head cloth wound closely around the face, with folds that follow its edge. */
function hijabGeometry(c: C): BufferGeometry {
  const h = HEADS[c.faceShape];
  return cached(`hijab2|${c.faceShape}`, () => {
    const b = new Builder();
    const cols = 144;
    const rows = 60;
    // Rows run from the edge around the face to the back of the head.
    for (let i = 0; i <= rows + 3; i++) {
      const t = Math.max(0, i - 3) / rows;
      const tuck = Math.max(0, 3 - i);
      const open = mix(0.86, Math.PI, t ** 0.9);
      for (let j = 0; j < cols; j++) {
        const a = (j / cols) * Math.PI * 2;
        const wide = Math.sin(open);
        // The opening is an upright oval, a little below the middle of the head.
        const x = Math.sin(a) * wide * mix(1.04, 1, t);
        const y = Math.cos(a) * wide * mix(1.1, 1, t) - 0.07 * (1 - t);
        const z = Math.cos(open);
        const l = Math.hypot(x, y, z);
        const fold = 1.5 * Math.sin(t * 34 + 2.4 * Math.sin(a + 0.6) + 1.4 * Math.sin(a * 2)) * smooth(0.02, 0.1, t) * smooth(0.75, 0.25, t);
        const out = 5.2 + fold + 4 * bell(t, 0.3, 0.3) - tuck * 2.4;
        const low = Math.max(0, -y / l);
        b.vertex((x / l) * (h.rx + out), (y / l) * ((y > 0 ? h.ryT : h.ryB) + out) + (y > 0 ? 3 * (y / l) : 0) - low * 3, (z / l) * (h.rz + out) - (tuck ? 1.4 * tuck : 0));
      }
    }
    b.grid(0, rows + 4, cols, true);
    const g = b.build();
    return g;
  });
}

/** Cloth of a hijab over the neck and shoulders. It hangs from the body, so it stays put when the head turns. */
export function HatDrape({ c, sh }: { c: C; sh: number }) {
  if (c.hatStyle !== 'hijab') return null;
  const w = sh * 1.02;
  const s = shell(
    `hijabDrape2|${w}`,
    [
      { y: -108, rx: w * 0.95, rz: w * 0.62 + 7, z: 2 },
      { y: -84, rx: w * 1.08, rz: w * 0.66 + 7, z: 2 },
      { y: -66, rx: w * 0.96, rz: w * 0.64 + 4 },
      { y: -50, rx: 27, rz: 25, z: 1 },
      { y: -34, rx: 25, rz: 26, z: 3 },
      { y: -26, rx: 21, rz: 22, z: 3 },
    ],
    { relief: (a, y) => 1.5 * Math.sin(y * 0.34 + 2.6 * Math.cos(a - 0.5)) * smooth(-108, -92, y) * (0.5 + 0.5 * Math.max(0, Math.cos(a))) + 0.9 * creases(a, y, 12, 1, 17), rows: 80 },
  );
  return <Solid geometry={s.geometry} color={c.hatColor} kind="satin" />;
}
