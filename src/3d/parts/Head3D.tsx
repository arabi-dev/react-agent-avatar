import { useFrame } from '@react-three/fiber';
import { type ReactNode, useRef } from 'react';
import type { Group } from 'three';
import { shade } from '../../color';
import type { AvatarFullConfig } from '../../types';
import { ellipse, flatSurface, join, type P2, type P3, quad, type Surface, torus } from '../geo';
import { capGeometry, hairline, HEADS, headGeometry, headHalfWidth, headSurface } from '../head';
import { earAt } from '../game/Face';
import { skullOf } from '../game/skull';
import { INK, useLook } from '../look';
import { Ball, Dot, Limb, Patch, Solid, Stroke, Tube } from '../prims';

type C = AvatarFullConfig;
interface P {
  c: C;
}

// Face coordinates: x to the right, y up, both from the centre of the head.
const EYE_DX = 13;
const EYE_Y = -2;
const MY = -26;

const SIDES = [-1, 1] as const;

/** Things on the lower face lie on the beard when there is one. */
const lowerFace = (c: C): Surface => headSurface(c.faceShape, c.facialHairStyle === 'beard' ? 1.11 : c.facialHairStyle === 'longBeard' ? 1.17 : 1);

/** Front of the head as the current look draws it. */
function useFace(c: C): Surface {
  return useLook().look === 'game' ? skullOf(c).surface : headSurface(c.faceShape);
}

export function Skull({ c }: P) {
  return <Solid geometry={headGeometry(c.faceShape)} color={c.faceColor} />;
}

export function Ears({ c }: P) {
  const [w, hgt] = c.earSize === 'big' ? [9, 13] : [6, 9];
  const x = headHalfWidth(HEADS[c.faceShape], -4) + 1;
  return (
    <>
      {SIDES.map((s) => (
        <group key={s}>
          <Ball at={[s * x, -4, -2]} r={[w * 0.75, hgt, w * 0.9]} color={c.faceColor} />
          <Ball at={[s * (x + w * 0.28), -4, 1.5]} r={[w * 0.4, hgt * 0.55, w * 0.5]} color={shade(c.faceColor, -0.14)} outline={false} />
        </group>
      ))}
    </>
  );
}

export function Earrings({ c }: P) {
  const { look } = useLook();
  if (c.earringStyle === 'none') return null;
  const hgt = c.earSize === 'big' ? 13 : 9;
  const x = look === 'game' ? earAt(c).x + 1.5 : headHalfWidth(HEADS[c.faceShape], -4) + 3;
  const y = -4 - hgt + 1;
  const color = c.accessoryColor;
  return (
    <>
      {SIDES.map((s) => {
        if (c.earringStyle === 'hoops') return <Solid key={s} geometry={torus(4.5, 0.9)} position={[s * x, y - 4, 0]} rotation={[0, s * 0.5, 0]} color={color} kind="metal" outline={false} />;
        if (c.earringStyle === 'drops')
          return (
            <group key={s}>
              <Limb a={[s * x, y, 0]} b={[s * x, y - 6, 0]} ra={0.6} color={color} kind="metal" outline={false} />
              <Ball at={[s * x, y - 9, 0]} r={[2.6, 3.6, 2.6]} color={color} kind="metal" />
            </group>
          );
        return <Ball key={s} at={[s * x, y, 1]} r={2.2} color={color} kind="metal" />;
      })}
    </>
  );
}

export function SkinDetail({ c }: P) {
  const { look } = useLook();
  const s = useFace(c);
  const dark = shade(c.faceColor, -0.3);
  switch (c.skinDetail) {
    case 'blush':
      // The game look paints it into the skin.
      return look === 'game' ? null : (
        <>
          {SIDES.map((k) => (
            <Dot key={k} s={s} x={k * 22} y={-18} rx={6.5} ry={3.8} depth={0.5} lift={0.2} color="#FF6B81" opacity={0.3} />
          ))}
        </>
      );
    case 'freckles':
      return (
        <>
          {SIDES.map((k) =>
            ([[18, 14], [23, 16], [27, 13], [21, 19], [26, 20]] as P2[]).map(([dx, dy]) => (
              <Dot key={`${k}${dx}`} s={s} x={k * dx} y={-dy} rx={1} depth={0.4} lift={0.1} color={dark} />
            )),
          )}
        </>
      );
    case 'mole':
      return <Dot s={s} x={15} y={-24} rx={1.5} depth={0.8} color={shade(c.faceColor, -0.5)} />;
    case 'wrinkles': {
      const line = { s, w: 1.2, color: shade(c.faceColor, -0.2), lift: 0.2 };
      return (
        <>
          <Stroke {...line} pts={quad([-12, 22], [0, 25], [12, 22])} />
          <Stroke {...line} pts={quad([-9, 18], [0, 20], [9, 18])} />
          {SIDES.map((k) => (
            <group key={k}>
              <Stroke {...line} pts={quad([k * 15, -18], [k * 18, -24], [k * 14, -30])} />
              <Stroke {...line} pts={[[k * 25, EYE_Y - 1], [k * 29, EYE_Y + 1]]} />
              <Stroke {...line} pts={[[k * 25, EYE_Y - 3], [k * 29, EYE_Y - 4]]} />
            </group>
          ))}
        </>
      );
    }
    default:
      return null;
  }
}

function Mustache({ c, color }: P & { color: string }) {
  const z = lowerFace(c)(0, -20);
  return (
    <>
      {SIDES.map((k) => (
        <Ball key={k} at={[k * 7, -20.5, z + 0.5]} r={[8.5, 3.2, 3]} rot={[0, k * 0.35, k * -0.3]} color={color} />
      ))}
    </>
  );
}

export function FacialHair({ c }: P) {
  const color = c.hairColor;
  const s = headSurface(c.faceShape);
  // Line of a full beard: under the nose in front, up to the ears at the sides, nothing behind them.
  const beardLine = (a: number) => (Math.abs(a) > 1.75 ? -1.1 : hairline(-0.5, -0.02, -0.02)(Math.min(Math.abs(a), Math.PI / 2)));
  switch (c.facialHairStyle) {
    case 'stubble':
      return <Solid geometry={capGeometry(c.faceShape, { key: 'stubble', line: beardLine, below: true, thick: 1.012 })} color={color} opacity={0.26} />;
    case 'beard':
      return <Solid geometry={capGeometry(c.faceShape, { key: 'beard', line: beardLine, below: true, thick: 1.07, drop: 8 })} color={color} />;
    case 'longBeard':
      return (
        <>
          <Solid geometry={capGeometry(c.faceShape, { key: 'longBeard', line: beardLine, below: true, thick: 1.07, drop: 38 })} color={color} />
          <Mustache c={c} color={shade(color, -0.1)} />
        </>
      );
    case 'mustache':
      return <Mustache c={c} color={color} />;
    case 'goatee':
      return (
        <>
          <Mustache c={c} color={color} />
          <Ball at={[0, -37, s(0, -36)]} r={[9, 7.5, 4.5]} color={color} />
        </>
      );
    case 'handlebar':
      return (
        <>
          {SIDES.map((k) => (
            <Stroke key={k} s={s} w={3.5} lift={1} color={color} pts={join(quad([0, -20], [k * 10, -16], [k * 16, -22]), quad([k * 16, -22], [k * 21, -24], [k * 20, -17], 5))} />
          ))}
        </>
      );
    case 'chinstrap': {
      const h = HEADS[c.faceShape];
      const pts: P3[] = [];
      for (let i = 0; i <= 16; i++) {
        const a = -1.5 + (3 * i) / 16;
        const dy = hairline(-0.9, -0.05, -0.05)(a);
        const r = Math.sqrt(1 - dy * dy);
        const f = h.f(dy) * 1.02;
        pts.push([Math.sin(a) * r * h.rx * f, dy * h.ryB * 1.02, Math.cos(a) * r * h.rz * f]);
      }
      return <Tube pts={pts} r={2.5} color={color} outline={false} />;
    }
    case 'soulPatch':
      return <Dot s={s} x={0} y={-35} rx={3} ry={3.6} depth={1.6} color={color} />;
    default:
      return null;
  }
}

export function Mouth({ c }: P) {
  const s = lowerFace(c);
  const m = MY;
  const line = { s, w: 2.5, color: INK, ink: true, lift: 0.5 };
  switch (c.mouthStyle) {
    case 'laugh':
      return (
        <>
          <Patch s={s} pts={quad([-11, m + 2], [0, m - 14], [11, m + 2], 12)} color="#6B1F2A" />
          <Patch s={s} lift={0.8} pts={join([[-9, m + 1], [9, m + 1]], quad([9, m + 1], [0, m - 3], [-9, m + 1], 6))} color="#FFFFFF" flat />
          <Patch s={s} lift={0.8} pts={join(quad([-5, m - 7], [0, m - 3], [5, m - 7], 6), quad([5, m - 7], [0, m - 9], [-5, m - 7], 6))} color="#FF7A8A" />
        </>
      );
    case 'grin': {
      const shape = quad([-13, m + 3], [0, m - 12], [13, m + 3], 12);
      return (
        <>
          <Patch s={s} pts={shape} color="#FFFFFF" flat />
          <Stroke {...line} w={2} lift={0.7} pts={shape} closed />
          <Stroke s={s} w={1} lift={0.8} color="#9CA3AF" pts={quad([-10, m - 1], [0, m - 4], [10, m - 1])} />
        </>
      );
    }
    case 'open':
      return <Dot s={s} x={0} y={m - 2} rx={6} ry={6.5} depth={1} lift={0.3} color="#6B1F2A" />;
    case 'surprised':
      return <Dot s={s} x={0} y={m - 2} rx={3.5} ry={4.5} depth={1} lift={0.3} color="#6B1F2A" />;
    case 'tongue':
      return (
        <>
          <Patch s={s} pts={quad([-11, m + 2], [0, m - 12], [11, m + 2], 12)} color="#6B1F2A" />
          <Dot s={s} x={0} y={m - 7} rx={5} ry={6.5} depth={3} lift={0.6} color="#FF7A8A" />
        </>
      );
    case 'smirk':
      return <Stroke {...line} pts={quad([-8, m - 1], [2, m - 4], [10, m + 3])} />;
    case 'frown':
      return <Stroke {...line} pts={quad([-8, m - 4], [0, m + 3], [8, m - 4])} />;
    case 'neutral':
      return <Stroke {...line} pts={[[-7, m - 1], [0, m - 1], [7, m - 1]]} />;
    case 'lipstick':
      return (
        <>
          <Patch s={s} pts={join(quad([-10, m], [-5, m + 4.5], [0, m + 2], 5), quad([0, m + 2], [5, m + 4.5], [10, m], 5), quad([10, m], [0, m - 9], [-10, m], 10))} color="#C81E5B" />
          <Stroke s={s} w={1} lift={0.7} color="#8B1240" pts={quad([-9, m], [0, m - 2], [9, m])} />
        </>
      );
    case 'peace':
      return <Stroke {...line} w={2.2} pts={quad([-5, m - 1], [0, m - 4], [5, m - 1])} />;
    default:
      return <Stroke {...line} pts={quad([-9, m + 1], [0, m - 8], [9, m + 1])} />;
  }
}

export function Nose({ c }: P) {
  const s = headSurface(c.faceShape);
  const color = shade(c.faceColor, -0.1);
  const at = (y: number, out = 0.5): P3 => [0, y, s(0, y) + out];
  switch (c.noseStyle) {
    case 'long':
      return <Ball at={at(-10)} r={[3.4, 7.5, 4.6]} color={color} />;
    case 'pointed':
      return <Ball at={at(-12, 1)} r={[3.2, 5, 7.5]} rot={[0.35, 0, 0]} color={color} />;
    case 'round':
      return <Ball at={at(-14)} r={[5.2, 4.2, 4.8]} color={color} />;
    case 'wide':
      return (
        <>
          <Ball at={at(-15)} r={[7.5, 3.8, 4.2]} color={color} />
          {SIDES.map((k) => (
            <Ball key={k} at={[k * 3.5, -17, s(0, -17) + 3.6]} r={[1.3, 1, 1]} color={shade(c.faceColor, -0.35)} outline={false} />
          ))}
        </>
      );
    case 'button':
      return <Ball at={at(-14, 1)} r={3.3} color={color} />;
    default:
      return <Ball at={at(-13)} r={[3.4, 3.8, 3.8]} color={color} />;
  }
}

/** Eyes close for a moment every few seconds when the avatar is animated. */
function Blink({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null);
  const { animated } = useLook();
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime % 4.2;
    ref.current.scale.y = animated && t < 0.14 ? 0.12 : 1;
  });
  return (
    <group ref={ref} position={[0, EYE_Y, 0]}>
      <group position={[0, -EYE_Y, 0]}>{children}</group>
    </group>
  );
}

export function Eyes({ c }: P) {
  const { look } = useLook();
  const s = headSurface(c.faceShape);
  // Comic eyes are plain ink dots.
  const iris = look === 'comic' ? INK : c.eyeColor;
  const line = { s, w: 2.5, color: INK, ink: true, lift: 0.5 };
  const shine = (x: number, y: number, r: number, lift: number) => <Dot s={s} x={x} y={y} rx={r} depth={r * 0.5} lift={lift} color="#FFFFFF" flat />;
  const y = EYE_Y;
  const open = !['smile', 'happy', 'closed'].includes(c.eyeStyle);
  const eyes = SIDES.map((k) => {
    const x = k * EYE_DX;
    switch (c.eyeStyle) {
      case 'smile':
        return <Stroke key={k} {...line} pts={quad([x - 5, y - 1], [x, y + 5], [x + 5, y - 1])} />;
      case 'happy':
        return <Stroke key={k} {...line} pts={quad([x - 5, y + 1], [x, y - 5], [x + 5, y + 1])} />;
      case 'closed':
        return (
          <group key={k}>
            <Stroke {...line} w={2} pts={quad([x - 5, y], [x, y - 2.5], [x + 5, y])} />
            <Stroke {...line} w={1.2} pts={[[x - 2, y - 2], [x - 3, y - 4.5]]} />
            <Stroke {...line} w={1.2} pts={[[x + 2, y - 2], [x + 3, y - 4.5]]} />
          </group>
        );
      case 'wink':
        if (k === 1) return <Stroke key={k} {...line} pts={[[x + 4, y + 4], [x - 3, y], [x + 4, y - 4]]} />;
        return (
          <group key={k}>
            <Dot s={s} x={x} y={y} rx={4} depth={1.6} color={iris} />
            {shine(x + 1.3, y + 1.3, 1.3, 1.2)}
          </group>
        );
      case 'sleepy':
        return (
          <group key={k}>
            <Patch s={s} pts={ellipse(x, y, 4.5, 4.5, 12, Math.PI, Math.PI * 2)} color={iris} lift={0.5} />
            <Stroke {...line} w={2.2} lift={0.8} pts={[[x - 5.5, y], [x, y], [x + 5.5, y]]} />
          </group>
        );
      case 'wide':
        return (
          <group key={k}>
            <Dot s={s} x={x} y={y} rx={6.9} ry={7.4} depth={1.6} color={INK} flat />
            <Dot s={s} x={x} y={y} rx={6} ry={6.5} depth={2.2} lift={0.2} color="#FFFFFF" flat />
            <Dot s={s} x={x} y={y - 0.5} rx={3.8} depth={1.4} lift={1.6} color={iris} />
            <Dot s={s} x={x} y={y - 0.5} rx={1.8} depth={0.9} lift={2.5} color={INK} flat />
            {shine(x + 1.4, y + 1, 1.1, 2.9)}
          </group>
        );
      case 'side':
        return (
          <group key={k}>
            <Dot s={s} x={x} y={y} rx={6.3} ry={5.3} depth={1.4} color={INK} flat />
            <Dot s={s} x={x} y={y} rx={5.5} ry={4.5} depth={1.9} lift={0.2} color="#FFFFFF" flat />
            <Dot s={s} x={x + 2.4} y={y} rx={2.8} depth={1.2} lift={1.4} color={iris} />
            {shine(x + 2.8, y + 0.8, 0.9, 2.2)}
          </group>
        );
      case 'lashes':
        return (
          <group key={k}>
            <Dot s={s} x={x} y={y} rx={3.4} ry={4.6} depth={1.5} color={iris} />
            {shine(x + 1, y + 1.8, 1.2, 1.1)}
            <Stroke {...line} w={1.4} pts={[[x + k * 2.5, y + 3.5], [x + k * 5.5, y + 6]]} />
            <Stroke {...line} w={1.4} pts={[[x + k * 3.5, y + 1.5], [x + k * 7, y + 2.5]]} />
            <Stroke {...line} w={1.4} pts={[[x + k * 0.5, y + 4.6], [x + k * 2, y + 7.6]]} />
          </group>
        );
      case 'oval':
        return (
          <group key={k}>
            <Dot s={s} x={x} y={y} rx={3.2} ry={5} depth={1.5} color={iris} />
            {shine(x + 1, y + 2, 1.2, 1.1)}
          </group>
        );
      default:
        return (
          <group key={k}>
            <Dot s={s} x={x} y={y} rx={4} depth={1.6} color={iris} />
            {shine(x + 1.3, y + 1.3, 1.3, 1.2)}
          </group>
        );
    }
  });
  return open ? <Blink>{eyes}</Blink> : eyes;
}

export function EyeBrows({ c }: P) {
  if (c.eyeBrowStyle === 'none') return null;
  const s = headSurface(c.faceShape);
  const by = EYE_Y + 11;
  const w = { thick: 4.8, thin: 1.6 }[c.eyeBrowStyle as 'thick' | 'thin'] ?? (c.sex === 'woman' ? 2.2 : 3);
  const line = { s, color: shade(c.hairColor, -0.1), ink: true, lift: 0.5 };
  if (c.eyeBrowStyle === 'unibrow') {
    return <Stroke {...line} w={3.6} pts={join(quad([-21, by - 1], [-13, by + 4], [-4, by + 1], 6), quad([-4, by + 1], [0, by - 1], [4, by + 1], 4), quad([4, by + 1], [13, by + 4], [21, by - 1], 6))} />;
  }
  return (
    <>
      {SIDES.map((k) => {
        const x = k * EYE_DX;
        // "inner" is the end towards the nose.
        const inner = x - k * 7;
        const outer = x + k * 7;
        let pts: P2[];
        switch (c.eyeBrowStyle) {
          case 'raised':
            pts = quad([x - 7, by + 1], [x, by + 8], [x + 7, by + 1]);
            break;
          case 'angry':
            pts = [[inner, by - 2], [x, by + 0.5], [outer, by + 3]];
            break;
          case 'sad':
            pts = [[inner, by + 3], [x, by + 0.5], [outer, by - 2]];
            break;
          case 'thin':
            pts = quad([inner, by - 1], [x + k, by + 5], [outer, by]);
            break;
          default:
            pts = quad([x - 7, by - 1], [x, by + 4], [x + 7, by]);
        }
        return <Stroke key={k} {...line} w={w} pts={pts} />;
      })}
    </>
  );
}

export function Glasses({ c }: P) {
  const face = useFace(c);
  const { look } = useLook();
  if (c.glassesStyle === 'none') return null;
  const h = HEADS[c.faceShape];
  // Glasses are flat and sit a little in front of the eyes.
  const s = flatSurface(look === 'game' ? face(EYE_DX, EYE_Y) + 7.5 : face(EYE_DX, EYE_Y) + 5);
  const z = s(0, 0);
  const y = EYE_Y;
  // Half width of the head at eye height, at a depth: the arms of the glasses hug it.
  const sideX = (depth: number) => headHalfWidth(h, y) * Math.sqrt(Math.max(0.05, 1 - (depth / h.rz) ** 2)) + 1.2;
  const earX = sideX(0);
  const temples = (color: string, from = EYE_DX + 9) =>
    SIDES.map((k) => (
      <Tube key={k} pts={[[k * from, y + 2, z], [k * Math.max(from, sideX(z - 8)), y + 2.5, z - 8], [k * sideX(z - 20), y + 3, z - 20], [k * earX, y + 2, -2]]} r={1} color={color} kind="plastic" outline={false} />
    ));
  const bridge = (color: string) => <Stroke s={s} w={2} lift={0} color={color} kind="plastic" pts={quad([-4.5, y + 1], [0, y + 4], [4.5, y + 1], 5)} />;
  const lens = (pts: P2[], color = '#FFFFFF', opacity = look === 'game' ? 0.12 : 0.2) => <Patch s={s} lift={-0.3} pts={pts} color={color} opacity={opacity} flat={look !== 'game'} kind="glass" />;
  const rounded = (x: number, hw: number, top: number, bottom: number): P2[] =>
    join(quad([x - hw, top - 3], [x - hw, top], [x - hw + 3, top], 3), quad([x + hw - 3, top], [x + hw, top], [x + hw, top - 3], 3), quad([x + hw, bottom + 3], [x + hw, bottom], [x + hw - 3, bottom], 3), quad([x - hw + 3, bottom], [x - hw, bottom], [x - hw, bottom + 3], 3));

  switch (c.glassesStyle) {
    case 'monocle': {
      const ring = ellipse(EYE_DX, y, 8.5, 8.5, 24);
      return (
        <>
          {lens(ring)}
          <Stroke s={s} w={2} lift={0} color="#B8860B" kind="metal" pts={ring} closed />
          <Tube pts={[[EYE_DX + 6, y - 6, z], [earX - 4, y - 24, z - 8], [26, -46, 16]]} r={0.5} color="#B8860B" outline={false} />
        </>
      );
    }
    case 'sunglasses':
      return (
        <>
          {SIDES.map((k) => {
            const x = k * EYE_DX;
            const shape = join([[x - 10, y + 6], [x + 10, y + 6]], quad([x + 10, y + 6], [x + 10, y - 8], [x, y - 8], 6), quad([x, y - 8], [x - 10, y - 8], [x - 10, y + 6], 6));
            return (
              <group key={k}>
                <Patch s={s} lift={0} pts={shape} color="#111827" flat />
                <Stroke s={s} w={1.8} lift={0} color="#111827" kind="plastic" pts={shape} closed />
                <Stroke s={s} w={1.5} lift={0.4} color="#FFFFFF" opacity={0.5} pts={[[x - 6, y + 3], [x - 2, y + 3]]} />
              </group>
            );
          })}
          <Stroke s={s} w={2.5} lift={0} color="#111827" kind="plastic" pts={[[-3, y + 5], [3, y + 5]]} />
          {temples('#111827', EYE_DX + 10)}
        </>
      );
    case 'aviator':
      return (
        <>
          {SIDES.map((k) => {
            const x = k * EYE_DX;
            const shape = join([[x - 9, y + 5], [x + 9, y + 5]], quad([x + 9, y + 5], [x + 10, y - 8], [x + k, y - 8], 6), quad([x + k, y - 8], [x - 10, y - 8], [x - 9, y + 5], 6));
            return (
              <group key={k}>
                {lens(shape, '#4B5563', 0.6)}
                <Stroke s={s} w={1.6} lift={0} color="#B8860B" kind="metal" pts={shape} closed />
              </group>
            );
          })}
          <Stroke s={s} w={1.6} lift={0} color="#B8860B" kind="metal" pts={[[-4, y + 4], [4, y + 4]]} />
          <Stroke s={s} w={1.6} lift={0} color="#B8860B" kind="metal" pts={quad([-4, y + 1], [0, y + 3], [4, y + 1], 4)} />
          {temples('#B8860B')}
        </>
      );
    case 'cat':
      return (
        <>
          {SIDES.map((k) => {
            const x = k * EYE_DX;
            const shape = join([[x - k * 8, y + 4], [x + k * 11, y + 8]], quad([x + k * 11, y + 8], [x + k * 9, y - 6], [x, y - 6], 6), quad([x, y - 6], [x - k * 9, y - 6], [x - k * 8, y + 4], 6));
            return (
              <group key={k}>
                {lens(shape)}
                <Stroke s={s} w={2.2} lift={0} color="#9D174D" kind="plastic" pts={shape} closed />
              </group>
            );
          })}
          {bridge('#9D174D')}
          {temples('#9D174D')}
        </>
      );
    case 'halfRim':
      return (
        <>
          {SIDES.map((k) => {
            const x = k * EYE_DX;
            const shape = rounded(x, 9, y + 6, y - 6);
            return (
              <group key={k}>
                {lens(shape)}
                <Stroke s={s} w={0.8} lift={0} color="#374151" kind="plastic" pts={shape} closed />
                <Stroke s={s} w={3} lift={0.2} color="#111827" kind="plastic" pts={quad([x - 9, y + 5], [x, y + 8], [x + 9, y + 5], 6)} />
              </group>
            );
          })}
          {bridge('#111827')}
          {temples('#111827')}
        </>
      );
    default:
      return (
        <>
          {SIDES.map((k) => {
            const x = k * EYE_DX;
            const shape = c.glassesStyle === 'round' ? ellipse(x, y, 8.5, 8.5, 24) : rounded(x, 9, y + 7, y - 6);
            return (
              <group key={k}>
                {lens(shape)}
                <Stroke s={s} w={2.2} lift={0} color="#222222" kind="plastic" pts={shape} closed />
              </group>
            );
          })}
          {bridge('#222222')}
          {temples('#222222')}
        </>
      );
  }
}
