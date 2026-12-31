import { Vector3 } from 'three';
import { shade } from '../../color';
import type { BodyGeometry } from '../../geometry';
import type { AvatarFullConfig } from '../../types';
import { dome, lathe, loft, type P3, torus } from '../geo';
import { capGeometry, hairline, HEADS, headPoint, wrapGeometry } from '../head';
import { useLook } from '../look';
import { Ball, Box, Cone, Limb, Solid, Tube } from '../prims';
import { hairBulk } from './Hair3D';

type C = AvatarFullConfig;

const tmp = new Vector3();
const TURBAN = { key: 'turban', line: hairline(0.62, 0.12, -0.2), thick: 1.24, top: 20 };
const GHUTRA = { key: 'ghutra', line: hairline(0.6, -1.1, -1.1), thick: 1.12, top: 8 };

/** Hats are modelled on the oval head and stretched to fit wider or narrower ones. */
const fitHead = (c: C): P3 => [HEADS[c.faceShape].rx / 36, 1, HEADS[c.faceShape].rz / 36];

export function Hat({ c }: { c: C }) {
  // The game look has a sculpted face, with hollows a hidden layer must not show in.
  const tuck = useLook().look === 'game' ? 0.6 : undefined;
  const fill = c.hatColor;
  const dark = shade(fill, -0.18);
  const band = shade(fill, -0.45);
  switch (c.hatStyle) {
    case 'beanie':
      return (
        <group scale={fitHead(c)}>
          <Solid geometry={dome(42, 54)} position={[0, 8, 0]} color={fill} />
          <Solid geometry={lathe('beanieBand', [[41, 7], [44.5, 9], [44.5, 20], [42, 22.5]])} color={dark} />
          <Ball at={[0, 65, 0]} r={8} color={dark} />
        </group>
      );
    case 'cap':
      return (
        <group scale={fitHead(c)}>
          <Solid geometry={dome(39.5, 43)} position={[0, 15, 0]} color={fill} />
          <Ball at={[0, 16.5, 32]} r={[30, 3, 24]} color={dark} />
          <Ball at={[0, 58, 0]} r={3} color={dark} />
        </group>
      );
    case 'turban': {
      const h = HEADS[c.faceShape];
      const wrap = (lean: number): P3[] =>
        Array.from({ length: 13 }, (_, i) => {
          const a = -1.9 + (3.8 * i) / 12;
          const dy = 0.5 + lean * 0.14 * a;
          const r = Math.sqrt(1 - dy * dy);
          headPoint(h, tmp.set(Math.sin(a) * r, dy, Math.cos(a) * r), tmp, TURBAN.thick + 0.015);
          return [tmp.x, tmp.y + TURBAN.top * dy ** 1.5, tmp.z];
        });
      return (
        <>
          <Solid geometry={capGeometry(c.faceShape, { ...TURBAN, tuck })} color={fill} />
          <Tube pts={wrap(1)} r={1.6} color={dark} outline={false} />
          <Tube pts={wrap(-1)} r={1.6} color={dark} outline={false} />
        </>
      );
    }
    case 'fedora':
      return (
        <group scale={fitHead(c)}>
          <Solid geometry={lathe('fedoraCrown', [[32, 31], [30.5, 50], [27, 63], [18, 66], [0, 63]])} color={fill} />
          <Solid geometry={lathe('fedoraBand', [[32.9, 32], [32, 42]])} color={band} outline={false} />
          <Solid geometry={lathe('fedoraBrim', [[30, 30], [57, 27.5], [59, 29.5], [57, 31.5], [30, 34]])} color={dark} />
        </group>
      );
    case 'beret':
      return (
        <group rotation={[0, 0, -0.17]} scale={fitHead(c)}>
          <Ball at={[5, 41, -2]} r={[45, 16, 42]} color={fill} />
          <Solid geometry={torus(27, 2.4)} position={[1, 31, 0]} rotation={[Math.PI / 2, 0, 0]} color={dark} outline={false} />
          <Limb a={[5, 55, -2]} b={[6, 62, -2]} ra={2} color={dark} />
        </group>
      );
    case 'bucket':
      return (
        <group scale={fitHead(c)}>
          <Solid geometry={lathe('bucketCrown', [[37.5, 27], [36.5, 45], [31, 58], [17, 63.5], [0, 64.5]])} color={fill} />
          <Solid geometry={lathe('bucketBand', [[38, 28.5], [37.6, 35]])} color={shade(fill, -0.35)} outline={false} />
          <Solid geometry={lathe('bucketBrim', [[36, 30], [53, 9], [55.5, 10.5], [37.5, 34]])} color={dark} />
        </group>
      );
    case 'headband': {
      // The band goes over the hair, so it grows with the hair style.
      const bulk = hairBulk(c);
      const k = bulk.thick + 0.04;
      const pts: P3[] = Array.from({ length: 15 }, (_, i) => {
        const t = (Math.PI * i) / 14;
        return [Math.cos(t) * 36 * k, 2 + Math.sin(t) * (40 * k + bulk.top), 4 + Math.sin(t) * 8];
      });
      return (
        <group scale={fitHead(c)}>
          <Tube pts={pts} r={3.5} color={fill} />
        </group>
      );
    }
    case 'hardHat':
      return (
        <group scale={fitHead(c)}>
          <Solid geometry={dome(41, 48)} position={[0, 22, 0]} color={fill} />
          <Solid geometry={dome(42, 49.5)} position={[0, 22, 0]} scale={[0.16, 1, 1]} color={shade(fill, 0.15)} outline={false} />
          <Solid geometry={lathe('hardHatBrim', [[39, 19.5], [49.5, 20], [51, 23.5], [49.5, 27], [39, 28]])} color={dark} />
          <Ball at={[0, 23, 42]} r={[26, 3.6, 15]} color={dark} />
        </group>
      );
    case 'cowboy':
      return (
        <group scale={fitHead(c)}>
          <Solid geometry={lathe('cowboyCrown', [[28, 34], [30, 52], [26, 66], [14, 69], [0, 62]])} color={fill} />
          <Solid geometry={lathe('cowboyBand', [[28.8, 35.5], [29.8, 44]])} color={band} outline={false} />
          <Solid geometry={lathe('cowboyBrim', [[27, 33], [50, 30], [63, 38], [66, 45], [64, 46], [50, 34], [27, 36.5]])} color={dark} />
        </group>
      );
    case 'graduation':
      return (
        <group scale={fitHead(c)}>
          <Solid geometry={lathe('gradCap', [[30, 25], [33, 45], [0, 45]])} color={fill} />
          <Box at={[0, 49, 0]} size={[80, 3.6, 80]} rot={[0, Math.PI / 4, 0]} color={shade(fill, 0.12)} />
          <Ball at={[0, 52, 0]} r={2.6} color="#F59E0B" />
          <Tube pts={[[0, 52, 0], [30, 52.5, 1], [54, 51.5, 2], [56, 34, 2]]} r={0.9} color="#F59E0B" outline={false} />
          <Limb a={[56, 34, 2]} b={[56, 25, 2]} ra={2.8} color="#F59E0B" />
        </group>
      );
    case 'crown':
      return (
        <group scale={fitHead(c)}>
          <Solid geometry={lathe('crownBand', [[29.5, 33], [32, 48], [30, 48], [27.5, 33]])} color={fill} />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i * Math.PI) / 4;
            return <Cone key={i} at={[Math.sin(a) * 31, 46, Math.cos(a) * 31]} r={7.5} h={i % 2 ? 15 : 24} dir={[Math.sin(a) * 0.18, 1, Math.cos(a) * 0.18]} color={fill} />;
          })}
          <Ball at={[0, 41, 31.5]} r={3.5} color="#DC2626" />
          <Ball at={[-18, 41, 25.5]} r={2.6} color="#2563EB" />
          <Ball at={[18, 41, 25.5]} r={2.6} color="#16A34A" />
        </group>
      );
    case 'hijab':
      return <Solid geometry={wrapGeometry(c.faceShape, 1.1, tuck)} color={fill} />;
    case 'egal':
      return (
        <>
          <Solid geometry={capGeometry(c.faceShape, { ...GHUTRA, tuck })} color={fill} />
          {/* Agal: two black cords around the crown. */}
          <group scale={fitHead(c)}>
            <Solid geometry={torus(31, 2.2)} position={[0, 31.5, 0]} rotation={[Math.PI / 2, 0, 0]} color="#111111" outline={false} />
            <Solid geometry={torus(26, 2.2)} position={[0, 37.5, 0]} rotation={[Math.PI / 2, 0, 0]} color="#111111" outline={false} />
          </group>
        </>
      );
    default:
      return null;
  }
}

/**
 * Cloth of a hijab or ghutra that falls over the neck and shoulders. It hangs
 * from the body, not the head, so it stays put when the head turns.
 */
export function HatDrape({ c, g }: { c: C; g: BodyGeometry }) {
  const fill = c.hatColor;
  if (c.hatStyle === 'hijab') {
    const w = g.sh - 6;
    return (
      <Solid
        geometry={loft(`hijabDrape|${w}`, [
          { y: -114, rx: w * 0.72, rz: 23 },
          { y: -88, rx: w, rz: 31 },
          { y: -62, rx: w - 2, rz: 30 },
          { y: -45, rx: 27, rz: 27, z: -3 },
        ])}
        color={fill}
      />
    );
  }
  if (c.hatStyle === 'egal') {
    return (
      <>
        {[-1, 1].map((k) => (
          <Ball key={k} at={[k * 40, -52, -3]} r={[13, 60, 24]} color={fill} />
        ))}
        <Ball at={[0, -56, -24]} r={[44, 64, 15]} color={shade(fill, -0.08)} />
      </>
    );
  }
  return null;
}
