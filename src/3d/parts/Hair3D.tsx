import { Vector3 } from 'three';
import { shade } from '../../color';
import type { AvatarFullConfig, HairStyle, HatStyle } from '../../types';
import { type P3, torus } from '../geo';
import { type CapSpec, capGeometry, hairline, HEADS, headPoint } from '../head';
import { Ball, Cone, Limb, Solid } from '../prims';

type C = AvatarFullConfig;

/** Headwear that hides all hair and the ears. */
export const coversHead = (hat: HatStyle) => hat === 'hijab' || hat === 'egal';

/** Hats that sit over the top of the head and would be poked through by tall hair. */
export const COVERING_HATS: HatStyle[] = ['beanie', 'cap', 'turban', 'fedora', 'bucket', 'hardHat', 'cowboy', 'graduation', 'beret', 'crown'];
export const TALL_STYLES: HairStyle[] = ['thick', 'mohawk', 'bun', 'curly', 'spiky', 'topKnot', 'slickBack', 'sidePart', 'pixie', 'afro'];

const cap = (key: string, front: number, side: number, back: number, thick: number, top = 0, extra: Partial<CapSpec> = {}): CapSpec => ({
  key,
  line: hairline(front, side, back),
  thick,
  top,
  ...extra,
});

/** A fringe that sweeps lower on one side. */
const swept = (front: number, side: number, back: number, lean: number) => {
  const base = hairline(front, side, back);
  return (a: number) => base(a) + lean * Math.sin(a) * Math.max(0, Math.cos(a));
};

const CAPS: Record<HairStyle, CapSpec | undefined> = {
  bald: undefined,
  normal: cap('normal', 0.62, -0.05, -0.55, 1.07, 6),
  buzz: cap('buzz', 0.62, 0, -0.5, 1.02, 1),
  thick: cap('thick', 0.5, -0.2, -0.6, 1.13, 14),
  sidePart: { ...cap('sidePart', 0.6, -0.05, -0.55, 1.09, 9), line: swept(0.6, -0.05, -0.55, 0.22) },
  spiky: cap('spiky', 0.62, -0.05, -0.55, 1.06, 4),
  slickBack: cap('slickBack', 0.74, -0.02, -0.6, 1.08, 9, { back: 0.12 }),
  mohawk: cap('buzz', 0.62, 0, -0.5, 1.02, 1),
  curly: cap('curly', 0.6, -0.15, -0.6, 1.14, 6),
  afro: cap('afro', 0.56, -0.2, -0.6, 1.38, 12),
  bun: cap('normal', 0.62, -0.05, -0.55, 1.07, 6),
  topKnot: cap('normal', 0.62, -0.05, -0.55, 1.07, 6),
  ponytail: cap('ponytail', 0.62, -0.05, -0.6, 1.07, 6),
  pixie: { ...cap('pixie', 0.52, -0.2, -0.5, 1.08, 8), line: swept(0.52, -0.2, -0.5, -0.2) },
  womanShort: cap('womanShort', 0.58, -0.62, -0.8, 1.1, 10),
  womanLong: cap('womanLong', 0.58, -0.8, -0.95, 1.1, 10),
  wavy: cap('wavy', 0.66, -0.8, -0.95, 1.1, 10),
  braids: cap('braids', 0.66, -0.35, -0.7, 1.08, 8),
  pigtails: cap('pigtails', 0.66, -0.1, -0.6, 1.08, 8),
  dreadlocks: cap('dreadlocks', 0.62, -0.1, -0.6, 1.08, 7),
};

/** Hair that has to fit under a hat. */
const UNDER_HAT = cap('underHat', 0.62, -0.05, -0.55, 1.035, 0);

/** How far the hair stands off the head, for things worn over it such as a headband. */
export function hairBulk(c: C): { thick: number; top: number } {
  const spec = coversHead(c.hatStyle) ? undefined : CAPS[c.hairStyle];
  if (!spec) return { thick: 1, top: 0 };
  const clumps = c.hairStyle === 'afro' ? 0.26 : c.hairStyle === 'curly' ? 0.22 : 0;
  return { thick: spec.thick + clumps, top: spec.top ?? 0 };
}

/** Directions spread evenly over the whole head. */
function spread(count: number): Vector3[] {
  const out: Vector3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const r = Math.sqrt(1 - y * y);
    out.push(new Vector3(Math.cos(i * golden) * r, y, Math.sin(i * golden) * r));
  }
  return out;
}

const tmp = new Vector3();

/** Round clumps of hair sitting on a cap, for curly and afro hair. */
function Clumps({ c, spec, count, r, color }: { c: C; spec: CapSpec; count: number; r: number; color: string }) {
  const h = HEADS[c.faceShape];
  const balls: P3[] = [];
  for (const d of spread(count)) {
    const a = Math.atan2(d.x, d.z);
    if (d.y < spec.line(a) + 0.08) continue;
    headPoint(h, d, tmp, spec.thick);
    balls.push([tmp.x, tmp.y + (spec.top ?? 0) * Math.max(0, d.y) ** 1.5, tmp.z]);
  }
  return (
    <>
      {balls.map((at) => (
        <Ball key={at.join()} at={at} r={r} color={color} />
      ))}
    </>
  );
}

/** Point on the head (blown up by `scale`) at an angle around it and a height. */
function onHead(c: C, a: number, dy: number, scale: number): P3 {
  const r = Math.sqrt(Math.max(0, 1 - dy * dy));
  headPoint(HEADS[c.faceShape], tmp.set(Math.sin(a) * r, dy, Math.cos(a) * r), tmp, scale);
  return [tmp.x, tmp.y, tmp.z];
}

export function Hair({ c }: { c: C }) {
  if (coversHead(c.hatStyle)) return null;
  const hatted = COVERING_HATS.includes(c.hatStyle);
  const style: HairStyle = hatted && TALL_STYLES.includes(c.hairStyle) ? 'normal' : c.hairStyle;
  const spec = hatted && CAPS[style] && CAPS[style].thick < 1.09 ? UNDER_HAT : CAPS[style];
  if (!spec) return null;
  const fill = c.hairColor;
  const back = shade(fill, -0.12);
  const tie = c.accessoryColor;
  // Shaved styles let the skin show through.
  const shaved = style === 'buzz' ? 0.6 : style === 'mohawk' ? 0.4 : 1;
  const base = <Solid geometry={capGeometry(c.faceShape, spec)} color={fill} opacity={shaved} />;

  switch (style) {
    case 'spiky':
      return (
        <>
          {base}
          {([[0, 1, 0.25], [-0.5, 0.86, 0.2], [0.5, 0.86, 0.2], [-0.85, 0.5, 0.05], [0.85, 0.5, 0.05], [0, 0.85, -0.5], [-0.55, 0.7, -0.5], [0.55, 0.7, -0.5], [0, 0.72, 0.7]] as P3[]).map((d) => {
            const at = onHead(c, Math.atan2(d[0], d[2]), d[1] / Math.hypot(...d), 0.98);
            return <Cone key={d.join()} at={at} r={10} h={30 - Math.abs(d[0]) * 8} dir={d} color={fill} />;
          })}
        </>
      );
    case 'mohawk':
      return (
        <>
          {base}
          {[0.6, 0.25, -0.1, -0.45, -0.8].map((t, i) => {
            const at = onHead(c, t >= 0 ? 0 : Math.PI, Math.cos(t * 1.25), 1);
            return <Ball key={t} at={[0, at[1] + 6, at[2]]} r={[6, 17 - i * 1.5, 11]} color={fill} />;
          })}
        </>
      );
    case 'curly':
      return (
        <>
          {base}
          <Clumps c={c} spec={spec} count={70} r={9.5} color={fill} />
        </>
      );
    case 'afro':
      return (
        <>
          {base}
          <Clumps c={c} spec={spec} count={90} r={11} color={fill} />
        </>
      );
    case 'bun':
      return (
        <>
          {base}
          <Ball at={[0, 50, -8]} r={15} color={fill} />
        </>
      );
    case 'topKnot':
      return (
        <>
          {base}
          <Ball at={[0, 60, -4]} r={10} color={fill} />
          <Solid geometry={torus(6.5, 2.2)} position={[0, 51, -4]} rotation={[Math.PI / 2, 0, 0]} color={tie} outline={false} />
        </>
      );
    case 'ponytail':
      return (
        <>
          {base}
          <Ball at={[12, 26, -34]} r={5} color={tie} outline={false} />
          <Limb a={[14, 24, -36]} b={[30, 4, -50]} ra={9} rb={10} color={back} />
          <Limb a={[30, 4, -50]} b={[34, -50, -44]} ra={10} rb={5} color={back} />
        </>
      );
    case 'womanShort':
      return base;
    case 'womanLong':
      return (
        <>
          {base}
          <Ball at={[0, -46, -20]} r={[45, 64, 20]} color={back} />
          {[-1, 1].map((k) => (
            <Limb key={k} a={[k * 37, -14, 2]} b={[k * 41, -62, 0]} ra={9} rb={7} color={fill} />
          ))}
        </>
      );
    case 'wavy':
      return (
        <>
          {base}
          <Ball at={[0, -40, -20]} r={[46, 58, 20]} color={back} />
          {[-1, 1].map((k) =>
            [0, 1, 2, 3].map((i) => (
              <Ball key={`${k}${i}`} at={[k * (40 + (i % 2 ? 5 : 0)), -10 - i * 15, i % 2 ? -4 : 0]} r={[9.5, 11, 11]} color={i > 1 ? back : fill} />
            )),
          )}
        </>
      );
    case 'braids':
      return (
        <>
          {base}
          {[-1, 1].map((k) => (
            <group key={k}>
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <Ball key={i} at={[k * (38 - i * 0.6), -22 - i * 11, 4]} r={[7 - i * 0.3, 7, 6.5 - i * 0.3]} color={i % 2 ? fill : shade(fill, -0.1)} />
              ))}
              <Ball at={[k * 34, -98, 4]} r={[5, 2.4, 5]} color={tie} outline={false} />
              <Ball at={[k * 34, -105, 4]} r={[3.2, 5, 3.2]} color={fill} />
            </group>
          ))}
        </>
      );
    case 'pigtails':
      return (
        <>
          {base}
          {[-1, 1].map((k) => (
            <group key={k}>
              <Ball at={[k * 52, -6, -4]} r={[13, 24, 13]} rot={[0, 0, k * 0.25]} color={back} />
              <Ball at={[k * 43, 22, -3]} r={5} color={tie} />
            </group>
          ))}
        </>
      );
    case 'dreadlocks':
      return (
        <>
          {base}
          {Array.from({ length: 13 }, (_, i) => {
            // Locks hang from the sides and the back, leaving the face clear.
            const a = 0.95 + (i / 12) * (Math.PI * 2 - 1.9);
            const start = onHead(c, a, 0.15, 1.04);
            const end = onHead(c, a, -0.2, 1.22);
            const length = 62 + (Math.cos(a) < -0.3 ? 26 : 0) + (i % 2) * 8;
            return (
              <group key={i}>
                <Limb a={start} b={end} ra={5} color={i % 2 ? fill : back} />
                <Limb a={end} b={[end[0] * 1.02, end[1] - length, end[2] * 1.02]} ra={5} rb={4} color={i % 2 ? fill : back} />
              </group>
            );
          })}
        </>
      );
    default:
      return base;
  }
}
