import { shade } from '../../color';
import { Y } from '../../geometry';
import type { P2, P3, Surface } from '../geo';
import { quad, torus } from '../geo';
import { HandAccessory as PlainHandAccessory } from '../parts/Accessory3D';
import { armPoints3, H } from '../parts/Body3D';
import { Ball, Box, Dot, Solid, Stroke, Tube } from '../prims';
import { NECK_R, type P } from './Body';
import { dense, outerSurface, Tie } from './Clothes';
import { rounded, sweep } from './form';
import { meshSdf, mix, roundBox, smin } from './sdf';

const S = Y.shoulder;
const t2 = (x: number, y: number): P2 => [x, H(y)];
const TWO = [-1, 1] as const;

/** Flat strap along a line on the body. */
function Strap({ s, pts, w, color, lift = 1.1 }: { s: Surface; pts: P2[]; w: number; color: string; lift?: number }) {
  // Cut into short pieces, so the strap follows the curve of the chest.
  const line = dense(pts, 3).slice(0, -Math.ceil(Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) / 3));
  line.push(pts[pts.length - 1]);
  const at = line.map(([x, y]): P3 => [x, y, s(x, y) + lift]);
  return <Solid geometry={sweep(`strap|${w}|${lift}|${at.map((p) => p.map((v) => v.toFixed(1)).join()).join(' ')}`, at, { r: () => w / 2, flat: 0.32, up: (p) => p.clone().setY(0).setZ(p.z + 14).normalize(), rows: 40, seg: 14 })} color={color} kind="leather" />;
}

/** Soft box with rounded edges. */
const softBox = (key: string, x: number, y: number, z: number, r: number) => meshSdf(`softBox|${key}`, (a, b, c) => roundBox(a, b, c, x, y, z, r), [-x - 2, -y - 2, -z - 2], [x + 2, y + 2, z + 2], 1);

function Backpack({ c, g }: P) {
  const color = c.accessoryColor;
  const back = -(Math.max(15.5, g.sh * 0.56) + g.belly * 0.2 + 11);
  return (
    <group position={[0, H(S + 48), back]}>
      <Solid geometry={meshSdf('backpack', (x, y, z) => smin(roundBox(x, y, z, 27, 38, 10, 9), roundBox(x, y + 16, z + 9, 19, 15, 7, 5), 2), [-30, -41, -19], [30, 41, 13], 1.6)} color={color} />
      <Tube pts={[[-6, 38, 0], [-5, 44, 0], [5, 44, 0], [6, 38, 0]]} r={1.5} color={shade(color, -0.3)} />
    </group>
  );
}

function Scarf({ c, s }: { c: P['c']; s: Surface }) {
  const color = c.accessoryColor;
  const y = H(S - 5);
  const loop = (r: number, rise: number, lean: number): P3[] =>
    Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2;
      return [Math.sin(a) * r, y + rise - 4 * Math.cos(a) + lean * Math.sin(a), Math.cos(a) * r * 0.98 + 1.5];
    });
  const wool = (a: number, t: number) => 0.5 * Math.cos(a * 6 + t * 22);
  const x = 9;
  const end: P3[] = [H(S - 2), H(S + 14), H(S + 32), H(S + 52)].map((h, i): P3 => [x + i * 0.8, h, s(x + i * 0.8, h) + (i ? 3 : 7)]);
  return (
    <>
      <Solid geometry={sweep('scarfLow', loop(NECK_R + 7.5, -2, 1.6), { r: () => 5.6, flat: 0.85, relief: wool, rows: 80 })} color={color} kind="cloth" />
      <Solid geometry={sweep('scarfHigh', loop(NECK_R + 5.6, 4.6, -1.6), { r: () => 5, flat: 0.85, relief: wool, rows: 80 })} color={shade(color, -0.06)} kind="cloth" />
      <Solid geometry={sweep(`scarfEnd|${end.map((p) => p.map((v) => v.toFixed(1)).join()).join(' ')}`, end, { r: rounded((t) => 6.4 + 1.6 * t, 0.05, 0.02), flat: 0.34, relief: (a) => 0.35 * Math.cos(a * 8), up: (p) => p.clone().set(0, 0, 1), rows: 40 })} color={color} kind="cloth" />
      {[-3, -1.5, 0, 1.5, 3].map((i) => (
        <Tube key={i} pts={[[end[3][0] + i * 2, end[3][1] + 1, end[3][2]], [end[3][0] + i * 2.2, end[3][1] - 6, end[3][2]]]} r={0.9} color={shade(color, -0.12)} />
      ))}
    </>
  );
}

function BowTie({ s, color }: { s: Surface; color: string }) {
  const y = H(S + 3);
  const z = s(0, y) + 2.6;
  return (
    <>
      {TWO.map((k) => (
        <Solid
          key={k}
          geometry={sweep(`bow|${k}`, [[0, 0, 0], [k * 5, 0, 0.4], [k * 11.5, 0, -1]], { r: (t) => mix(2, 6, t ** 0.7) * (t > 0.96 ? 0.85 : 1), flat: 0.42, relief: (a, t) => 0.4 * Math.cos(a * 4) * (1 - t), up: (p) => p.clone().set(0, 0, 1), rows: 24 })}
          position={[0, y, z]}
          color={color}
          kind="satin"
        />
      ))}
      <Ball at={[0, y, z + 0.8]} r={[2.5, 3, 2.2]} color={shade(color, -0.12)} kind="satin" />
    </>
  );
}

/** Accessories worn on the body, lying on the clothes. */
export function BodyAccessory({ c, g }: P) {
  const color = c.accessoryColor;
  const dark = shade(color, -0.25);
  const s = outerSurface(c, g);
  const { sh, wh } = g;
  switch (c.accessoryStyle) {
    case 'necklace':
      return (
        <>
          <Stroke s={s} w={1.5} lift={0.7} color={color} kind="metal" pts={quad(t2(-NECK_R - 1.5, S - 2), t2(0, S + 34), t2(NECK_R + 1.5, S - 2), 16)} />
          <Dot s={s} x={0} y={H(S + 17.5)} rx={3.4} depth={1.6} lift={1.2} color={color} kind="metal" />
          <Dot s={s} x={0} y={H(S + 17.5)} rx={1.8} depth={1.4} lift={2} color="#FFFFFF" kind="glass" />
        </>
      );
    case 'badge':
      return (
        <>
          {TWO.map((k) => (
            <Strap key={k} s={s} w={3} lift={0.7} color={color} pts={[t2(k * (NECK_R + 1), S), t2(k * 6.5, S + 24), t2(k * 2, S + 44)]} />
          ))}
          <group position={[0, H(S + 61), Math.max(s(-11, H(S + 48)), s(0, H(S + 48)), s(0, H(S + 74))) + 1.8]}>
            <Solid geometry={softBox('badge', 12.5, 16, 1.1, 1)} color="#FFFFFF" kind="plastic" />
            <Box at={[0, 10.6, 0.5]} size={[25, 8.6, 1.6]} color={color} kind="plastic" />
            <Ball at={[0, 2, 1]} r={[4.4, 4.4, 0.7]} color="#9CA3AF" />
            <Box at={[0, -6.2, 0.9]} size={[13, 1.8, 0.8]} color="#6B7280" />
            <Box at={[0, -10, 0.9]} size={[9, 1.6, 0.8]} color="#B6BCC6" />
            <Box at={[0, 17, 0.4]} size={[5, 4, 2]} color="#C9CDD3" kind="metal" />
          </group>
        </>
      );
    case 'bag': {
      const x = wh + 3;
      const y = Y.waist - 6;
      const z = s(wh * 0.8, H(y)) + 7;
      return (
        <>
          <Strap s={s} w={4.6} color={dark} pts={[t2(-sh * 0.62, S + 5), t2(-sh * 0.2, S + 34), t2(wh * 0.35, S + 66), t2(wh * 0.86, y - 14)]} />
          <group position={[x, H(y), z]} rotation={[0, 0.5, 0]}>
            <Solid geometry={softBox('bag', 17, 13, 5.5, 3)} color={color} kind="leather" />
            <Solid geometry={softBox('flap', 17.4, 7.5, 6, 2.6)} position={[0, 6, 0.4]} color={shade(color, -0.12)} kind="leather" />
            <Solid geometry={softBox('clasp', 3, 2.6, 1, 0.8)} position={[0, -1.4, 6.6]} color="#D9A441" kind="metal" />
          </group>
        </>
      );
    }
    case 'backpack':
      return (
        <>
          <Backpack c={c} g={g} />
          {TWO.map((k) => (
            <Strap key={k} s={s} w={6.4} color={dark} pts={[t2(k * sh * 0.5, S + 1), t2(k * sh * 0.62, S + 18), t2(k * sh * 0.68, S + 42), t2(k * wh * 0.92, S + 72)]} />
          ))}
          <Strap s={s} w={2.8} lift={1.3} color={dark} pts={[t2(-sh * 0.66, S + 34), t2(0, S + 34), t2(sh * 0.66, S + 34)]} />
          <Dot s={s} x={0} y={H(S + 34)} rx={3.2} ry={2.6} depth={1.4} lift={1.8} color="#374151" kind="plastic" />
        </>
      );
    case 'tie':
      return <Tie s={s} color={color} top={S + 1} length={72} />;
    case 'bowtie':
      return <BowTie s={s} color={color} />;
    case 'scarf':
      return <Scarf c={c} s={s} />;
    default:
      return null;
  }
}

/** Things on the wrist or in a hand. */
export function HandAccessory({ c, g }: P) {
  if (c.accessoryStyle !== 'watch') return <PlainHandAccessory c={c} g={g} />;
  const [, el, wr] = armPoints3(g, 'left');
  const at = (t: number): P3 => [0, 1, 2].map((i) => mix(wr[i], el[i], t)) as P3;
  const r = g.armW * 0.5 * 0.86 + (['tshirt', 'vneck', 'polo', 'striped', 'graphic', 'jersey', 'tank', 'dress', 'overalls'].includes(c.topStyle) ? 0 : 3);
  const mid = at(0.09);
  return (
    <>
      <Solid geometry={sweep(`watch|${wr.join()}|${r}`, [at(0.045), at(0.09), at(0.135)], { r: rounded(() => r + 0.6, 0.25, 0.25), rows: 16, seg: 32 })} color={shade(c.accessoryColor, -0.35)} kind="leather" />
      <group position={[mid[0], mid[1], mid[2] + r + 0.4]}>
        <Solid geometry={torus(4, 1)} color={c.accessoryColor} kind="metal" />
        <Ball at={[0, 0, 0]} r={[4, 4, 0.9]} color="#F8FAFC" kind="glass" />
        <Tube pts={[[0, 2.4, 1], [0, 0, 1.1], [1.6, -0.8, 1]]} r={0.35} color="#111827" />
      </group>
    </>
  );
}

