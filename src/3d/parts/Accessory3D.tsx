import { shade } from '../../color';
import { type BodyGeometry, Y } from '../../geometry';
import type { AvatarFullConfig } from '../../types';
import { lathe, type P2, type P3, quad, torus } from '../geo';
import { HEADS, headHalfWidth } from '../head';
import { Ball, Box, Cyl, Dot, Limb, Patch, Solid, Stroke, Tube } from '../prims';
import { armPoints3, H, handCenter3, TiePatch, torsoShape } from './Body3D';

type C = AvatarFullConfig;
interface P {
  c: C;
  g: BodyGeometry;
}

const S = Y.shoulder;
const t2 = (x: number, y: number): P2 => [x, H(y)];
const rect = (x1: number, y1: number, x2: number, y2: number): P2[] => [t2(x1, y1), t2(x2, y1), t2(x2, y2), t2(x1, y2)];

/** Parts behind the body: the pack of a backpack. */
export function BackAccessory({ c, g }: P) {
  if (c.accessoryStyle !== 'backpack') return null;
  return <Ball at={[0, H(S + 38), -(Math.max(17, g.sh * 0.52) + 9)]} r={[g.sh - 5, 52, 16]} color={shade(c.accessoryColor, -0.1)} />;
}

/** Accessories worn on the chest, lying on the clothes. */
export function ChestAccessory({ c, g }: P) {
  const color = c.accessoryColor;
  const dark = shade(color, -0.25);
  const s = torsoShape(g, Y.hem, 2).surface;
  switch (c.accessoryStyle) {
    case 'necklace':
      return (
        <>
          <Stroke s={s} w={1.8} lift={1.4} color={color} pts={quad(t2(-12, S + 1), t2(0, S + 30), t2(12, S + 1), 10)} />
          <Dot s={s} x={0} y={H(S + 17)} rx={3.5} depth={2} lift={1.6} color={color} />
        </>
      );
    case 'badge':
      return (
        <>
          {[-1, 1].map((k) => (
            <Stroke key={k} s={s} w={2.5} lift={1.4} color={color} pts={[t2(k * 10, S + 1), t2(k * 6.5, S + 24), t2(k * 3, S + 46)]} />
          ))}
          <Patch s={s} lift={1.7} color="#FFFFFF" pts={rect(-12, S + 46, 12, S + 77)} />
          <Patch s={s} lift={2} color={color} pts={rect(-12, S + 46, 12, S + 54)} />
          <Dot s={s} x={0} y={H(S + 62)} rx={4.5} depth={0.6} lift={2} color="#9CA3AF" />
          <Stroke s={s} w={2} lift={2} color="#9CA3AF" pts={[t2(-6, S + 70), t2(6, S + 70)]} />
          <Stroke s={s} w={2} lift={2} color="#D1D5DB" pts={[t2(-4, S + 74), t2(4, S + 74)]} />
        </>
      );
    case 'bag': {
      const bx = g.wh - 20;
      const by = Y.waist - 22;
      const at: P3 = [bx + 16, H(by + 13), s(bx + 16, H(by + 13)) + 5];
      return (
        <>
          <Stroke s={s} w={4} lift={1.4} color={dark} pts={[t2(-g.sh + 16, S + 3), t2((bx + 20 - g.sh + 16) / 2, (S + by) / 2), t2(bx + 20, by + 2)]} />
          <Box at={at} size={[32, 26, 10]} color={color} />
          <Box at={[at[0], at[1] + 7, at[2] + 0.4]} size={[32.8, 12, 10.8]} color={dark} outline={false} />
          <Box at={[at[0], at[1] + 0.5, at[2] + 5.6]} size={[6, 5, 1.6]} color="#E5E7EB" outline={false} />
        </>
      );
    }
    case 'backpack':
      return (
        <>
          {[-1, 1].map((k) => (
            <Stroke key={k} s={s} w={6} lift={1.2} color={dark} pts={[t2(k * (g.sh - 15), S + 2), t2(k * (g.sh - 12), S + 40), t2(k * (g.sh - 11), S + 76)]} />
          ))}
          <Stroke s={s} w={3} lift={1.2} color={dark} pts={[t2(-g.sh + 13, S + 40), t2(0, S + 40), t2(g.sh - 13, S + 40)]} />
        </>
      );
    case 'tie':
      return <TiePatch s={s} color={color} top={S + 1} length={70} lift={1.5} />;
    case 'bowtie': {
      const z = s(0, H(S + 4));
      return (
        <>
          {[-1, 1].map((k) => (
            <Ball key={k} at={[k * 7, H(S + 4), z + 2]} r={[5.5, 6, 2.6]} color={color} />
          ))}
          <Ball at={[0, H(S + 4), z + 3]} r={[3, 3.2, 2.8]} color={dark} />
        </>
      );
    }
    case 'scarf':
      return (
        <>
          <Solid geometry={torus(15, 7)} position={[0, H(S - 5), 0]} rotation={[Math.PI / 2, 0, 0]} color={color} />
          <Patch s={s} lift={2.2} color={color} pts={[t2(6, S + 2), t2(20, S + 2), t2(22, S + 56), t2(8, S + 56)]} />
          <Stroke s={s} w={4} lift={1.4} color={dark} pts={[t2(9, S + 22), t2(20, S + 22)]} />
          <Stroke s={s} w={4} lift={1.4} color={dark} pts={[t2(9.5, S + 38), t2(20.5, S + 38)]} />
        </>
      );
    default:
      return null;
  }
}

/** Accessories on the wrist or in a hand. */
export function HandAccessory({ c, g }: P) {
  const color = c.accessoryColor;
  const dark = shade(color, -0.25);
  const hand = handCenter3(g, g.holding ?? 'right');
  switch (c.accessoryStyle) {
    case 'watch': {
      const [, el, wr] = armPoints3(g, 'left');
      const from: P3 = [wr[0] + (el[0] - wr[0]) * 0.1, wr[1] + (el[1] - wr[1]) * 0.1, wr[2] + (el[2] - wr[2]) * 0.1];
      const r = g.armW / 2;
      return (
        <>
          <Limb a={from} b={wr} ra={r + 3.2} color={dark} />
          <Ball at={[wr[0], wr[1] + 2, wr[2] + r + 3]} r={[4.5, 4.5, 1.8]} color={color} />
          <Ball at={[wr[0], wr[1] + 2, wr[2] + r + 3.6]} r={[2.6, 2.6, 1.6]} color="#FFFFFF" outline={false} />
        </>
      );
    }
    case 'coffee':
      return (
        <group position={[hand[0], hand[1] - 3, hand[2] + 6]}>
          <Solid geometry={lathe('cup', [[0, 0], [5.6, 0], [7, 22], [0, 22]])} color="#FFFFFF" kind="rubber" />
          <Solid geometry={lathe('cupSleeve', [[6.3, 8], [6.9, 16]])} color={color} outline={false} />
          <Cyl at={[0, 23.5, 0]} r={8} h={4} color="#374151" kind="plastic" />
        </group>
      );
    case 'phone':
      return (
        <group position={[hand[0], hand[1], hand[2] + 2]}>
          <Box at={[0, 10, 2]} size={[12, 21, 2.6]} color="#111827" kind="plastic" />
          <Box at={[0, 10.5, 3.4]} size={[9, 16, 0.6]} color={color} kind="glass" outline={false} />
        </group>
      );
    case 'laptop':
      return (
        <group position={[hand[0], hand[1], hand[2] + 2]}>
          <Box at={[0, 15, 3]} size={[40, 30, 3]} color="#9CA3AF" kind="metal" />
          <Box at={[0, 1, 3]} size={[40, 4, 4.4]} color="#6B7280" kind="metal" outline={false} />
          <Ball at={[0, 15, 4.6]} r={[4, 4, 0.6]} color={color} outline={false} />
        </group>
      );
    case 'clipboard':
      return (
        <group position={[hand[0], hand[1], hand[2] + 2]}>
          <Box at={[0, 19, 3]} size={[28, 38, 2]} color="#A16207" kind="leather" />
          <Box at={[0, 18, 4.2]} size={[22, 30, 0.8]} color="#FFFFFF" outline={false} />
          <Box at={[0, 37.5, 4.4]} size={[12, 7, 2.4]} color={dark} kind="metal" outline={false} />
          {[0, 1, 2, 3].map((i) => (
            <Box key={i} at={[i === 3 ? -3 : 0, 27 - i * 6, 4.8]} size={[i === 3 ? 10 : 16, 2, 0.4]} color={color} outline={false} />
          ))}
        </group>
      );
    default:
      return null;
  }
}

/** Accessories worn on the head: a headset. Positions are relative to the head centre. */
export function HeadAccessory({ c }: { c: C }) {
  if (c.accessoryStyle !== 'headset') return null;
  const x = headHalfWidth(HEADS[c.faceShape], -3) + 4.5;
  const band: P3[] = Array.from({ length: 15 }, (_, i) => {
    const t = (Math.PI * i) / 14;
    return [Math.cos(t) * (x + 1), -3 + Math.sin(t) * 57, 0];
  });
  return (
    <>
      <Tube pts={band} r={2} color="#374151" kind="plastic" />
      {[-1, 1].map((k) => (
        <Ball key={k} at={[k * x, -3, 0]} r={[5.5, 11, 9]} color={c.accessoryColor} kind="plastic" />
      ))}
      <Tube pts={[[-x, -12, 6], [-x + 6, -29, 22], [-13, -31, 35]]} r={1.2} color="#374151" outline={false} />
      <Ball at={[-12, -31, 36]} r={3.5} color="#374151" kind="rubber" />
    </>
  );
}
