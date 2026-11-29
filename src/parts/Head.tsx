import { shade } from '../color';
import { CX, Y } from '../geometry';
import type { AvatarFullConfig } from '../types';

const HY = Y.head;
const INK = '#1F1F1F';
const EYE_DX = 13;
const EYE_Y = HY + 2;
const MY = HY + 26;

type C = AvatarFullConfig;

export function facePath(shape: C['faceShape']): string {
  switch (shape) {
    case 'round':
      return `M${CX - 39},${HY} Q${CX - 39},${HY - 39} ${CX},${HY - 39} Q${CX + 39},${HY - 39} ${CX + 39},${HY} Q${CX + 39},${HY + 39} ${CX},${HY + 39} Q${CX - 39},${HY + 39} ${CX - 39},${HY} Z`;
    case 'long':
      return `M${CX - 33},${HY - 4} Q${CX - 34},${HY - 41} ${CX},${HY - 41} Q${CX + 34},${HY - 41} ${CX + 33},${HY - 4} Q${CX + 33},${HY + 44} ${CX},${HY + 44} Q${CX - 33},${HY + 44} ${CX - 33},${HY - 4} Z`;
    case 'square':
      return `M${CX - 36},${HY - 18} Q${CX - 36},${HY - 40} ${CX},${HY - 40} Q${CX + 36},${HY - 40} ${CX + 36},${HY - 18} L${CX + 35},${HY + 22} Q${CX + 33},${HY + 40} ${CX},${HY + 40} Q${CX - 33},${HY + 40} ${CX - 35},${HY + 22} Z`;
    case 'heart':
      return `M${CX - 37},${HY - 8} Q${CX - 38},${HY - 40} ${CX},${HY - 40} Q${CX + 38},${HY - 40} ${CX + 37},${HY - 8} Q${CX + 35},${HY + 24} ${CX},${HY + 41} Q${CX - 35},${HY + 24} ${CX - 37},${HY - 8} Z`;
    default:
      // oval
      return `M${CX - 36},${HY} Q${CX - 36},${HY - 40} ${CX},${HY - 40} Q${CX + 36},${HY - 40} ${CX + 36},${HY} Q${CX + 36},${HY + 40} ${CX},${HY + 40} Q${CX - 36},${HY + 40} ${CX - 36},${HY} Z`;
  }
}

export function Ears({ c }: { c: C }) {
  const [rx, ry] = c.earSize === 'big' ? [9, 13] : [6, 9];
  return (
    <g>
      {[-1, 1].map((s) => (
        <g key={s}>
          <ellipse cx={CX + s * 37} cy={HY + 4} rx={rx} ry={ry} fill={c.faceColor} />
          <ellipse cx={CX + s * 38} cy={HY + 4} rx={rx * 0.45} ry={ry * 0.55} fill={shade(c.faceColor, -0.12)} />
        </g>
      ))}
    </g>
  );
}

export function Earrings({ c }: { c: C }) {
  if (c.earringStyle === 'none') return null;
  const ry = c.earSize === 'big' ? 13 : 9;
  const y = HY + 4 + ry - 1;
  const color = c.accessoryColor;
  return (
    <g>
      {[-1, 1].map((s) => {
        const x = CX + s * 38;
        if (c.earringStyle === 'hoops') return <circle key={s} cx={x} cy={y + 4} r={4.5} stroke={color} strokeWidth={1.8} fill="none" />;
        if (c.earringStyle === 'drops')
          return (
            <g key={s}>
              <line x1={x} y1={y} x2={x} y2={y + 6} stroke={color} strokeWidth={1.2} />
              <path d={`M${x},${y + 5} Q${x + 3.5},${y + 10} ${x},${y + 12} Q${x - 3.5},${y + 10} ${x},${y + 5} Z`} fill={color} />
            </g>
          );
        return <circle key={s} cx={x} cy={y} r={2.2} fill={color} />;
      })}
    </g>
  );
}

export function Face({ c }: { c: C }) {
  return <path d={facePath(c.faceShape)} fill={c.faceColor} />;
}

export function SkinDetail({ c }: { c: C }) {
  const dark = shade(c.faceColor, -0.3);
  switch (c.skinDetail) {
    case 'blush':
      return (
        <g>
          {[-1, 1].map((s) => (
            <ellipse key={s} cx={CX + s * 22} cy={HY + 18} rx={6.5} ry={3.8} fill="#FF6B81" opacity={0.28} />
          ))}
        </g>
      );
    case 'freckles':
      return (
        <g fill={dark} opacity={0.7}>
          {[-1, 1].map((s) =>
            [[18, 14], [23, 16], [27, 13], [21, 19], [26, 20]].map(([dx, dy], i) => (
              <circle key={`${s}${i}`} cx={CX + s * dx} cy={HY + dy} r={0.95} />
            )),
          )}
        </g>
      );
    case 'mole':
      return <circle cx={CX + 15} cy={HY + 24} r={1.4} fill={shade(c.faceColor, -0.5)} />;
    case 'wrinkles':
      return (
        <g stroke={shade(c.faceColor, -0.2)} strokeWidth={1.2} fill="none" strokeLinecap="round">
          <path d={`M${CX - 12},${HY - 22} Q${CX},${HY - 25} ${CX + 12},${HY - 22} M${CX - 9},${HY - 18} Q${CX},${HY - 20} ${CX + 9},${HY - 18}`} />
          <path d={`M${CX - 15},${HY + 18} Q${CX - 18},${HY + 24} ${CX - 14},${HY + 30} M${CX + 15},${HY + 18} Q${CX + 18},${HY + 24} ${CX + 14},${HY + 30}`} />
          <path d={`M${CX - 25},${EYE_Y + 1} l-4,-2 M${CX - 25},${EYE_Y + 3} l-4,1 M${CX + 25},${EYE_Y + 1} l4,-2 M${CX + 25},${EYE_Y + 3} l4,1`} />
        </g>
      );
    default:
      return null;
  }
}

export function FacialHair({ c }: { c: C }) {
  const color = c.hairColor;
  const mustache = `M${CX - 14},${HY + 24} Q${CX - 8},${HY + 15} ${CX},${HY + 19} Q${CX + 8},${HY + 15} ${CX + 14},${HY + 24} Q${CX + 6},${HY + 20} ${CX},${HY + 22} Q${CX - 6},${HY + 20} ${CX - 14},${HY + 24} Z`;
  const beardWithHole = (bottom: number, chinX = 0) =>
    `M${CX - 36},${HY + 2} Q${CX - 38},${bottom - 6} ${CX - chinX},${bottom} L${CX + chinX},${bottom} Q${CX + 38},${bottom - 6} ${CX + 36},${HY + 2} Q${CX + 30},${HY + 22} ${CX + 14},${HY + 20} Q${CX},${HY + 17} ${CX - 14},${HY + 20} Q${CX - 30},${HY + 22} ${CX - 36},${HY + 2} Z`;
  switch (c.facialHairStyle) {
    case 'stubble':
      return (
        <path
          d={`M${CX - 35},${HY + 6} Q${CX - 34},${HY + 42} ${CX},${HY + 41} Q${CX + 34},${HY + 42} ${CX + 35},${HY + 6} Q${CX + 26},${HY + 30} ${CX},${HY + 30} Q${CX - 26},${HY + 30} ${CX - 35},${HY + 6} Z`}
          fill={color}
          opacity={0.22}
        />
      );
    case 'beard':
      return <path d={beardWithHole(HY + 48)} fill={color} />;
    case 'longBeard':
      return (
        <g>
          <path d={`M${CX - 36},${HY + 2} Q${CX - 40},${HY + 50} ${CX},${HY + 76} Q${CX + 40},${HY + 50} ${CX + 36},${HY + 2} Q${CX + 30},${HY + 22} ${CX + 14},${HY + 20} Q${CX},${HY + 17} ${CX - 14},${HY + 20} Q${CX - 30},${HY + 22} ${CX - 36},${HY + 2} Z`} fill={color} />
          <path d={`M${CX - 10},${HY + 44} Q${CX - 6},${HY + 58} ${CX - 2},${HY + 66} M${CX + 10},${HY + 44} Q${CX + 6},${HY + 58} ${CX + 2},${HY + 66}`} stroke={shade(color, -0.25)} strokeWidth={1.5} fill="none" />
          <path d={mustache} fill={shade(color, -0.1)} />
        </g>
      );
    case 'mustache':
      return <path d={mustache} fill={color} />;
    case 'handlebar':
      return (
        <g stroke={color} strokeWidth={3.5} fill="none" strokeLinecap="round">
          <path d={`M${CX},${HY + 20} Q${CX - 10},${HY + 16} ${CX - 16},${HY + 22} Q${CX - 21},${HY + 24} ${CX - 20},${HY + 17}`} />
          <path d={`M${CX},${HY + 20} Q${CX + 10},${HY + 16} ${CX + 16},${HY + 22} Q${CX + 21},${HY + 24} ${CX + 20},${HY + 17}`} />
        </g>
      );
    case 'goatee':
      return (
        <g fill={color}>
          <path d={mustache} />
          <path d={`M${CX - 10},${MY + 5} Q${CX},${MY + 22} ${CX + 10},${MY + 5} Q${CX},${MY + 9} ${CX - 10},${MY + 5} Z`} />
        </g>
      );
    case 'chinstrap':
      return (
        <path d={`M${CX - 36},${HY + 2} Q${CX - 35},${HY + 41} ${CX},${HY + 41} Q${CX + 35},${HY + 41} ${CX + 36},${HY + 2}`} stroke={color} strokeWidth={5} fill="none" />
      );
    case 'soulPatch':
      return <path d={`M${CX - 3},${MY + 6} L${CX + 3},${MY + 6} L${CX},${MY + 12} Z`} fill={color} />;
    default:
      return null;
  }
}

export function Mouth({ c }: { c: C }) {
  const my = MY;
  const stroke = { stroke: INK, strokeWidth: 2.5, fill: 'none', strokeLinecap: 'round' as const };
  switch (c.mouthStyle) {
    case 'laugh':
      return (
        <g>
          <path d={`M${CX - 11},${my - 2} Q${CX},${my + 14} ${CX + 11},${my - 2} Z`} fill="#6B1F2A" />
          <path d={`M${CX - 9},${my - 1} L${CX + 9},${my - 1} Q${CX},${my + 3} ${CX - 9},${my - 1} Z`} fill="#FFFFFF" />
          <path d={`M${CX - 5},${my + 7} Q${CX},${my + 3} ${CX + 5},${my + 7} Q${CX},${my + 9} ${CX - 5},${my + 7} Z`} fill="#FF7A8A" />
        </g>
      );
    case 'grin':
      return (
        <g>
          <path d={`M${CX - 13},${my - 3} Q${CX},${my + 12} ${CX + 13},${my - 3} Z`} fill="#FFFFFF" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <path d={`M${CX - 11},${my + 1} Q${CX},${my + 4} ${CX + 11},${my + 1}`} stroke="#9CA3AF" strokeWidth={1} fill="none" />
        </g>
      );
    case 'open':
      return <ellipse cx={CX} cy={my + 2} rx={6} ry={6.5} fill="#6B1F2A" />;
    case 'surprised':
      return <ellipse cx={CX} cy={my + 2} rx={3.5} ry={4.5} fill="#6B1F2A" />;
    case 'tongue':
      return (
        <g>
          <path d={`M${CX - 11},${my - 2} Q${CX},${my + 12} ${CX + 11},${my - 2} Z`} fill="#6B1F2A" />
          <path d={`M${CX - 5},${my + 2} Q${CX - 5},${my + 13} ${CX},${my + 13} Q${CX + 5},${my + 13} ${CX + 5},${my + 2} Z`} fill="#FF7A8A" />
        </g>
      );
    case 'smirk':
      return <path d={`M${CX - 8},${my + 1} Q${CX + 2},${my + 4} ${CX + 10},${my - 3}`} {...stroke} />;
    case 'frown':
      return <path d={`M${CX - 8},${my + 4} Q${CX},${my - 3} ${CX + 8},${my + 4}`} {...stroke} />;
    case 'neutral':
      return <path d={`M${CX - 7},${my + 1} L${CX + 7},${my + 1}`} {...stroke} />;
    case 'lipstick':
      return (
        <g>
          <path d={`M${CX - 10},${my} Q${CX - 5},${my - 4.5} ${CX},${my - 2} Q${CX + 5},${my - 4.5} ${CX + 10},${my} Q${CX},${my + 9} ${CX - 10},${my} Z`} fill="#C81E5B" />
          <path d={`M${CX - 9},${my} Q${CX},${my + 2} ${CX + 9},${my}`} stroke="#8B1240" strokeWidth={1} fill="none" />
        </g>
      );
    case 'peace':
      return <path d={`M${CX - 5},${my + 1} Q${CX},${my + 4} ${CX + 5},${my + 1}`} {...stroke} strokeWidth={2.2} />;
    default:
      return <path d={`M${CX - 9},${my - 1} Q${CX},${my + 8} ${CX + 9},${my - 1}`} {...stroke} />;
  }
}

export function Nose({ c }: { c: C }) {
  const stroke = shade(c.faceColor, -0.3);
  const line = { stroke, strokeWidth: 2, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (c.noseStyle) {
    case 'long':
      return <path d={`M${CX},${HY + 4} L${CX + 4},${HY + 16} L${CX - 1},${HY + 17}`} {...line} />;
    case 'pointed':
      return <path d={`M${CX - 1},${HY + 2} L${CX + 7},${HY + 16} L${CX},${HY + 17}`} {...line} />;
    case 'round':
      return <ellipse cx={CX} cy={HY + 14} rx={4.5} ry={3.5} fill={shade(c.faceColor, -0.15)} />;
    case 'wide':
      return (
        <g>
          <path d={`M${CX - 8},${HY + 14} Q${CX - 9},${HY + 19} ${CX - 4},${HY + 18} Q${CX},${HY + 20} ${CX + 4},${HY + 18} Q${CX + 9},${HY + 19} ${CX + 8},${HY + 14}`} {...line} />
          <circle cx={CX - 3.5} cy={HY + 16} r={1.2} fill={stroke} />
          <circle cx={CX + 3.5} cy={HY + 16} r={1.2} fill={stroke} />
        </g>
      );
    case 'button':
      return (
        <g>
          <circle cx={CX} cy={HY + 14} r={3.2} fill={shade(c.faceColor, -0.18)} />
          <circle cx={CX - 1} cy={HY + 13} r={1} fill="#FFFFFF" opacity={0.5} />
        </g>
      );
    default:
      return <path d={`M${CX - 2},${HY + 9} Q${CX + 5},${HY + 14} ${CX - 1},${HY + 17}`} {...line} />;
  }
}

export function Eyes({ c }: { c: C }) {
  const iris = c.eyeColor;
  const line = { stroke: INK, strokeWidth: 2.5, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <g>
      {[-1, 1].map((s) => {
        const x = CX + s * EYE_DX;
        const y = EYE_Y;
        switch (c.eyeStyle) {
          case 'smile':
            return <path key={s} d={`M${x - 5},${y + 1} Q${x},${y - 5} ${x + 5},${y + 1}`} {...line} />;
          case 'happy':
            return <path key={s} d={`M${x - 5},${y - 1} Q${x},${y + 5} ${x + 5},${y - 1}`} {...line} />;
          case 'closed':
            return (
              <g key={s}>
                <path d={`M${x - 5},${y} Q${x},${y + 2.5} ${x + 5},${y}`} {...line} strokeWidth={2} />
                <path d={`M${x - 2},${y + 2} l-1,2.5 M${x + 2},${y + 2} l1,2.5`} {...line} strokeWidth={1.2} />
              </g>
            );
          case 'wink':
            if (s === 1) return <path key={s} d={`M${x + 4},${y - 4} L${x - 3},${y} L${x + 4},${y + 4}`} {...line} />;
            return (
              <g key={s}>
                <circle cx={x} cy={y} r={4} fill={iris} />
                <circle cx={x + 1.3} cy={y - 1.3} r={1.3} fill="#FFFFFF" />
              </g>
            );
          case 'sleepy':
            return (
              <g key={s}>
                <path d={`M${x - 4.5},${y} A4.5,4.5 0 0,0 ${x + 4.5},${y} Z`} fill={iris} />
                <path d={`M${x - 5.5},${y} L${x + 5.5},${y}`} {...line} strokeWidth={2.2} />
              </g>
            );
          case 'wide':
            return (
              <g key={s}>
                <ellipse cx={x} cy={y} rx={6} ry={6.5} fill="#FFFFFF" stroke={INK} strokeWidth={1.5} />
                <circle cx={x} cy={y + 0.5} r={3.8} fill={iris} />
                <circle cx={x} cy={y + 0.5} r={1.8} fill={INK} />
                <circle cx={x + 1.4} cy={y - 1} r={1.1} fill="#FFFFFF" />
              </g>
            );
          case 'side':
            return (
              <g key={s}>
                <ellipse cx={x} cy={y} rx={5.5} ry={4.5} fill="#FFFFFF" stroke={INK} strokeWidth={1.4} />
                <circle cx={x + 2.4} cy={y} r={2.8} fill={iris} />
                <circle cx={x + 2.8} cy={y - 0.8} r={0.9} fill="#FFFFFF" />
              </g>
            );
          case 'lashes':
            return (
              <g key={s}>
                <ellipse cx={x} cy={y} rx={3.4} ry={4.6} fill={iris} />
                <circle cx={x + 1} cy={y - 1.8} r={1.2} fill="#FFFFFF" />
                <path d={`M${x + s * 2.5},${y - 3.5} l${s * 3},-2.5 M${x + s * 3.5},${y - 1.5} l${s * 3.5},-1 M${x + s * 0.5},${y - 4.6} l${s * 1.5},-3`} {...line} strokeWidth={1.4} />
              </g>
            );
          case 'oval':
            return (
              <g key={s}>
                <ellipse cx={x} cy={y} rx={3.2} ry={5} fill={iris} />
                <circle cx={x + 1} cy={y - 2} r={1.2} fill="#FFFFFF" />
              </g>
            );
          default:
            return (
              <g key={s}>
                <circle cx={x} cy={y} r={4} fill={iris} />
                <circle cx={x + 1.3} cy={y - 1.3} r={1.3} fill="#FFFFFF" />
              </g>
            );
        }
      })}
    </g>
  );
}

export function EyeBrows({ c }: { c: C }) {
  if (c.eyeBrowStyle === 'none') return null;
  const color = shade(c.hairColor, -0.1);
  const by = EYE_Y - 11;
  const width = { thick: 4.8, thin: 1.6 }[c.eyeBrowStyle as 'thick' | 'thin'] ?? (c.sex === 'woman' ? 2.2 : 3);
  if (c.eyeBrowStyle === 'unibrow') {
    return (
      <path
        d={`M${CX - 21},${by + 1} Q${CX - 13},${by - 4} ${CX - 4},${by - 1} Q${CX},${by + 1} ${CX + 4},${by - 1} Q${CX + 13},${by - 4} ${CX + 21},${by + 1}`}
        stroke={color}
        strokeWidth={3.6}
        fill="none"
        strokeLinecap="round"
      />
    );
  }
  return (
    <g stroke={color} strokeWidth={width} fill="none" strokeLinecap="round">
      {[-1, 1].map((s) => {
        const x = CX + s * EYE_DX;
        // "inner" is the end towards the nose.
        const inner = x - s * 7;
        const outer = x + s * 7;
        let d: string;
        switch (c.eyeBrowStyle) {
          case 'raised':
            d = `M${x - 7},${by - 1} Q${x},${by - 8} ${x + 7},${by - 1}`;
            break;
          case 'angry':
            d = `M${inner},${by + 2} L${outer},${by - 3}`;
            break;
          case 'sad':
            d = `M${inner},${by - 3} L${outer},${by + 2}`;
            break;
          case 'thin':
            d = `M${inner},${by + 1} Q${x + s * 1},${by - 5} ${outer},${by}`;
            break;
          default:
            d = `M${x - 7},${by + 1} Q${x},${by - 4} ${x + 7},${by}`;
        }
        return <path key={s} d={d} />;
      })}
    </g>
  );
}

export function Glasses({ c }: { c: C }) {
  if (c.glassesStyle === 'none') return null;
  const y = EYE_Y;
  const temples = (stroke: string) => (
    <path d={`M${CX - EYE_DX - 9},${y - 2} L${CX - 35},${y - 4} M${CX + EYE_DX + 9},${y - 2} L${CX + 35},${y - 4}`} stroke={stroke} strokeWidth={2} fill="none" />
  );
  const bridge = (stroke: string) => (
    <path d={`M${CX - 4.5},${y - 1} Q${CX},${y - 4} ${CX + 4.5},${y - 1}`} stroke={stroke} strokeWidth={2} fill="none" />
  );

  switch (c.glassesStyle) {
    case 'monocle':
      return (
        <g>
          <circle cx={CX + EYE_DX} cy={y} r={8.5} stroke="#B8860B" strokeWidth={2} fill="#FFFFFF" fillOpacity={0.15} />
          <path d={`M${CX + EYE_DX + 6},${y + 6} Q${CX + 30},${y + 30} ${CX + 26},${HY + 46}`} stroke="#B8860B" strokeWidth={1} fill="none" />
        </g>
      );
    case 'sunglasses':
      return (
        <g>
          {[-1, 1].map((s) => (
            <g key={s}>
              <path d={`M${CX + s * EYE_DX - 10},${y - 6} L${CX + s * EYE_DX + 10},${y - 6} Q${CX + s * EYE_DX + 10},${y + 8} ${CX + s * EYE_DX},${y + 8} Q${CX + s * EYE_DX - 10},${y + 8} ${CX + s * EYE_DX - 10},${y - 6} Z`} fill="#111827" stroke="#111827" strokeWidth={1.5} />
              <path d={`M${CX + s * EYE_DX - 6},${y - 3} L${CX + s * EYE_DX - 2},${y - 3}`} stroke="#FFFFFF" strokeWidth={1.5} opacity={0.5} strokeLinecap="round" />
            </g>
          ))}
          <path d={`M${CX - 3},${y - 5} L${CX + 3},${y - 5}`} stroke="#111827" strokeWidth={2.5} />
          {temples('#111827')}
        </g>
      );
    case 'aviator':
      return (
        <g stroke="#B8860B" strokeWidth={1.6}>
          {[-1, 1].map((s) => {
            const x = CX + s * EYE_DX;
            return <path key={s} d={`M${x - 9},${y - 5} L${x + 9},${y - 5} Q${x + 10},${y + 8} ${x + s},${y + 8} Q${x - 10},${y + 8} ${x - 9},${y - 5} Z`} fill="#4B5563" fillOpacity={0.55} />;
          })}
          <path d={`M${CX - 4},${y - 4} L${CX + 4},${y - 4} M${CX - 4},${y - 1} Q${CX},${y - 3} ${CX + 4},${y - 1}`} fill="none" />
          {temples('#B8860B')}
        </g>
      );
    case 'cat':
      return (
        <g stroke="#9D174D" strokeWidth={2.2} fill="#FFFFFF" fillOpacity={0.15} strokeLinejoin="round">
          {[-1, 1].map((s) => {
            const x = CX + s * EYE_DX;
            return <path key={s} d={`M${x - s * 8},${y - 4} L${x + s * 11},${y - 8} Q${x + s * 9},${y + 6} ${x},${y + 6} Q${x - s * 9},${y + 6} ${x - s * 8},${y - 4} Z`} />;
          })}
          {bridge('#9D174D')}
          {temples('#9D174D')}
        </g>
      );
    case 'halfRim':
      return (
        <g>
          {[-1, 1].map((s) => (
            <g key={s}>
              <rect x={CX + s * EYE_DX - 9} y={y - 6} width={18} height={12} rx={4} stroke="#374151" strokeWidth={0.8} fill="#FFFFFF" fillOpacity={0.15} />
              <path d={`M${CX + s * EYE_DX - 9},${y - 5} Q${CX + s * EYE_DX},${y - 8} ${CX + s * EYE_DX + 9},${y - 5}`} stroke="#111827" strokeWidth={3} fill="none" strokeLinecap="round" />
            </g>
          ))}
          {bridge('#111827')}
          {temples('#111827')}
        </g>
      );
    default: {
      const lenses =
        c.glassesStyle === 'round'
          ? [-1, 1].map((s) => <circle key={s} cx={CX + s * EYE_DX} cy={y} r={8.5} />)
          : [-1, 1].map((s) => <rect key={s} x={CX + s * EYE_DX - 9} y={y - 7} width={18} height={13} rx={3} />);
      return (
        <g stroke="#222222" strokeWidth={2.2} fill="#FFFFFF" fillOpacity={0.18}>
          {lenses}
          {bridge('#222222')}
          {temples('#222222')}
        </g>
      );
    }
  }
}
