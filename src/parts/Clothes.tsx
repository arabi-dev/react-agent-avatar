import { useId } from 'react';
import { isLight, shade } from '../color';
import { CX, dir, footCenter, legPoints, SIDES, toPath, torsoPath, Y, type BodyGeometry } from '../geometry';
import type { AvatarFullConfig, TopStyle } from '../types';

interface P {
  c: AvatarFullConfig;
  g: BodyGeometry;
}

const S = Y.shoulder;

export interface SleeveSpec {
  /** Fraction of the arm covered, 0 for none. */
  length: number;
  color: string;
  cuff?: string;
}

const SHORT = 0.3;
const LONG = 0.96;

/** How the sleeves of a top look; used by the arms layer. */
export function sleeveSpec(c: AvatarFullConfig): SleeveSpec {
  const color = c.topColor;
  const dark = shade(color, -0.18);
  const byStyle: Record<TopStyle, SleeveSpec> = {
    tshirt: { length: SHORT, color },
    vneck: { length: SHORT, color },
    polo: { length: SHORT, color },
    striped: { length: SHORT, color },
    graphic: { length: SHORT, color },
    jersey: { length: SHORT, color, cuff: c.topAccentColor },
    tank: { length: 0, color },
    dress: { length: 0.14, color },
    overalls: { length: SHORT, color: c.topAccentColor },
    shirt: { length: LONG, color, cuff: shade(color, -0.08) },
    turtleneck: { length: LONG, color, cuff: dark },
    sweater: { length: LONG, color, cuff: dark },
    hoodie: { length: LONG, color, cuff: dark },
    cardigan: { length: LONG, color, cuff: dark },
    jacket: { length: LONG, color, cuff: dark },
    blazer: { length: LONG, color, cuff: c.topAccentColor },
    suit: { length: LONG, color, cuff: '#FFFFFF' },
    labCoat: { length: LONG, color, cuff: dark },
  };
  return byStyle[c.topStyle] ?? byStyle.tshirt;
}

/** Tops that also cover the legs, so the bottoms are not drawn. */
export const coversBottom = (c: AvatarFullConfig) =>
  c.topStyle === 'overalls' || (c.topStyle === 'dress' && c.bottomStyle !== 'leggings');

/** Round neck opening showing the skin of the neck. */
function CrewNeck({ c, trim }: { c: AvatarFullConfig; trim: string }) {
  return <path d={`M${CX - 11},${S} Q${CX},${S + 16} ${CX + 11},${S} Z`} fill={c.faceColor} stroke={trim} strokeWidth={2} />;
}

function VNeck({ c, trim, depth = 22 }: { c: AvatarFullConfig; trim: string; depth?: number }) {
  return <path d={`M${CX - 12},${S} L${CX},${S + depth} L${CX + 12},${S} Z`} fill={c.faceColor} stroke={trim} strokeWidth={2} strokeLinejoin="round" />;
}

function HemRib({ g, color, height = 8 }: { g: BodyGeometry; color: string; height?: number }) {
  const half = Math.max(g.wh, g.hh) + 3;
  return <rect x={CX - half} y={Y.hem - height} width={2 * half} height={height} fill={color} />;
}

function star(cx: number, cy: number, r: number) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`);
  }
  return pts.join(' ');
}

function Lapels({ dark, bottom }: { dark: string; bottom: number }) {
  return (
    <path
      d={`M${CX - 15},${S} L${CX - 24},${S + 20} L${CX - 8},${S + 40} L${CX},${bottom} Z M${CX + 15},${S} L${CX + 24},${S + 20} L${CX + 8},${S + 40} L${CX},${bottom} Z`}
      fill={dark}
    />
  );
}

function Tie({ color, top = S + 1, length = 56 }: { color: string; top?: number; length?: number }) {
  const dark = shade(color, -0.2);
  return (
    <g>
      <path d={`M${CX - 4.5},${top} L${CX + 4.5},${top} L${CX + 3},${top + 7} L${CX - 3},${top + 7} Z`} fill={dark} />
      <path d={`M${CX - 3},${top + 7} L${CX + 3},${top + 7} L${CX + 6.5},${top + length - 8} L${CX},${top + length} L${CX - 6.5},${top + length - 8} Z`} fill={color} />
    </g>
  );
}

export function Top({ c, g }: P) {
  const clipId = `raa-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const color = c.topColor;
  const dark = shade(color, -0.18);
  const light = shade(color, 0.2);
  const accent = c.topAccentColor;
  const torso = <path d={torsoPath(g, Y.hem, 2)} fill={color} />;
  const { sh, wh, hh } = g;

  switch (c.topStyle) {
    case 'tank': {
      const d = [
        `M${CX - sh + 14},${S}`,
        `L${CX - sh + 24},${S}`,
        `Q${CX},${S + 30} ${CX + sh - 24},${S}`,
        `L${CX + sh - 14},${S}`,
        `Q${CX + sh - 10},${S + 20} ${CX + sh - 3},${S + 32}`,
        `Q${CX + (sh + wh) / 2 + 2 + g.belly},${S + 66} ${CX + wh + 2},${Y.waist - 10}`,
        `L${CX + Math.max(wh, hh) + 3},${Y.hem}`,
        `L${CX - Math.max(wh, hh) - 3},${Y.hem}`,
        `L${CX - wh - 2},${Y.waist - 10}`,
        `Q${CX - (sh + wh) / 2 - 2 - g.belly},${S + 66} ${CX - sh + 3},${S + 32}`,
        `Q${CX - sh + 10},${S + 20} ${CX - sh + 14},${S}`,
        'Z',
      ].join(' ');
      return <path d={d} fill={color} />;
    }
    case 'vneck':
      return (
        <g>
          {torso}
          <VNeck c={c} trim={dark} />
        </g>
      );
    case 'polo':
      return (
        <g>
          {torso}
          <path d={`M${CX - 9},${S} L${CX},${S + 16} L${CX + 9},${S} Z`} fill={c.faceColor} />
          <path d={`M${CX - 16},${S - 3} L${CX - 2},${S} L${CX - 8},${S + 15} Z M${CX + 16},${S - 3} L${CX + 2},${S} L${CX + 8},${S + 15} Z`} fill={accent} stroke={dark} strokeWidth={1} />
          <line x1={CX} y1={S + 16} x2={CX} y2={S + 34} stroke={dark} strokeWidth={1.5} />
          <circle cx={CX} cy={S + 22} r={1.8} fill={accent} />
          <circle cx={CX} cy={S + 30} r={1.8} fill={accent} />
        </g>
      );
    case 'striped':
      return (
        <g>
          <clipPath id={clipId}>
            <path d={torsoPath(g, Y.hem, 2)} />
          </clipPath>
          {torso}
          <g clipPath={`url(#${clipId})`} fill={accent}>
            {Array.from({ length: 9 }, (_, i) => (
              <rect key={i} x={CX - 70} y={S + 10 + i * 12} width={140} height={5} />
            ))}
          </g>
          <CrewNeck c={c} trim={dark} />
        </g>
      );
    case 'graphic':
      return (
        <g>
          {torso}
          <circle cx={CX} cy={S + 44} r={15} fill={accent} />
          <polygon points={star(CX, S + 45, 10)} fill={color} />
          <CrewNeck c={c} trim={dark} />
        </g>
      );
    case 'jersey':
      return (
        <g>
          {torso}
          <VNeck c={c} trim={accent} depth={16} />
          <text x={CX} y={S + 66} textAnchor="middle" fontSize={34} fontWeight={800} fontFamily="Arial, Helvetica, sans-serif" fill={accent}>
            7
          </text>
          <path d={`M${CX - sh + 4},${S + 30} L${CX - wh - 1},${Y.hem} M${CX + sh - 4},${S + 30} L${CX + wh + 1},${Y.hem}`} stroke={accent} strokeWidth={3} />
        </g>
      );
    case 'shirt':
      return (
        <g>
          {torso}
          <path d={`M${CX - 8},${S} L${CX},${S + 12} L${CX + 8},${S} Z`} fill={c.faceColor} />
          <path d={`M${CX - 15},${S - 4} L${CX - 1},${S + 1} L${CX - 7},${S + 14} Z M${CX + 15},${S - 4} L${CX + 1},${S + 1} L${CX + 7},${S + 14} Z`} fill={light} stroke={dark} strokeWidth={1} strokeLinejoin="round" />
          <line x1={CX} y1={S + 12} x2={CX} y2={Y.hem} stroke={dark} strokeWidth={1.2} />
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={CX + 2.5} cy={S + 20 + i * 19} r={1.7} fill={dark} />
          ))}
          <rect x={CX + 10} y={S + 24} width={14} height={14} rx={1.5} fill="none" stroke={dark} strokeWidth={1.2} />
        </g>
      );
    case 'turtleneck':
      return (
        <g>
          {torso}
          <rect x={CX - 13} y={S - 22} width={26} height={26} rx={7} fill={shade(color, -0.08)} />
          <path d={`M${CX - 12},${S - 14} L${CX + 12},${S - 14} M${CX - 12},${S - 8} L${CX + 12},${S - 8}`} stroke={dark} strokeWidth={1} />
        </g>
      );
    case 'sweater':
      return (
        <g>
          {torso}
          <HemRib g={g} color={dark} height={9} />
          <path d={`M${CX - 18},${S + 46} L${CX + 18},${S + 46}`} stroke={dark} strokeWidth={4} strokeDasharray="4 3" />
          <CrewNeck c={c} trim={dark} />
        </g>
      );
    case 'hoodie':
      return (
        <g>
          {torso}
          <path d={`M${CX - 26},${S + 2} Q${CX},${S + 34} ${CX + 26},${S + 2} Q${CX + 20},${S - 6} ${CX + 11},${S - 4} Q${CX},${S + 14} ${CX - 11},${S - 4} Q${CX - 20},${S - 6} ${CX - 26},${S + 2} Z`} fill={dark} />
          <path d={`M${CX - 11},${S - 4} Q${CX},${S + 14} ${CX + 11},${S - 4} Z`} fill={c.faceColor} />
          <path d={`M${CX - 7},${S + 12} L${CX - 8},${S + 40} M${CX + 7},${S + 12} L${CX + 8},${S + 40}`} stroke={accent} strokeWidth={2} strokeLinecap="round" />
          <path d={`M${CX - 24},${Y.hem - 8} L${CX - 18},${Y.hem - 40} L${CX + 18},${Y.hem - 40} L${CX + 24},${Y.hem - 8} Z`} fill={dark} opacity={0.6} />
          <HemRib g={g} color={dark} height={6} />
        </g>
      );
    case 'cardigan':
      return (
        <g>
          {torso}
          <path d={`M${CX - 14},${S} L${CX + 14},${S} L${CX + 6},${Y.hem} L${CX - 6},${Y.hem} Z`} fill={accent} />
          <path d={`M${CX - 9},${S} Q${CX},${S + 10} ${CX + 9},${S} Z`} fill={c.faceColor} />
          <path d={`M${CX - 14},${S} L${CX - 6},${Y.hem} M${CX + 14},${S} L${CX + 6},${Y.hem}`} stroke={dark} strokeWidth={3} />
          {[0, 1, 2, 3].map((i) => (
            <circle key={i} cx={CX - 12 + i * 1.8} cy={S + 34 + i * 18} r={2.2} fill={dark} />
          ))}
          <HemRib g={g} color={dark} height={7} />
          <rect x={CX + 18} y={S + 62} width={14} height={12} rx={2} fill={dark} opacity={0.5} />
        </g>
      );
    case 'jacket':
      return (
        <g>
          {torso}
          <CrewNeck c={c} trim={dark} />
          <path d={`M${CX - 17},${S - 3} Q${CX},${S + 12} ${CX + 17},${S - 3}`} stroke={dark} strokeWidth={6} fill="none" strokeLinecap="round" />
          <line x1={CX} y1={S + 8} x2={CX} y2={Y.hem} stroke="#D1D5DB" strokeWidth={1.6} />
          <rect x={CX - 2} y={S + 18} width={4} height={8} rx={1} fill="#D1D5DB" />
          <path d={`M${CX - sh + 16},${S + 40} L${CX - 14},${S + 36} M${CX + sh - 16},${S + 40} L${CX + 14},${S + 36}`} stroke={dark} strokeWidth={2} strokeLinecap="round" />
          <HemRib g={g} color={dark} height={8} />
        </g>
      );
    case 'blazer':
    case 'suit': {
      const inner = c.topStyle === 'suit' ? '#FFFFFF' : accent;
      return (
        <g>
          {torso}
          <path d={`M${CX - 15},${S} L${CX + 15},${S} L${CX},${S + 62} Z`} fill={inner} />
          <path d={`M${CX - 8},${S} Q${CX},${S + 9} ${CX + 8},${S} Z`} fill={c.faceColor} />
          {c.topStyle === 'suit' && <Tie color={accent} top={S + 3} length={54} />}
          <Lapels dark={dark} bottom={S + 62} />
          <line x1={CX} y1={S + 62} x2={CX} y2={Y.hem} stroke={dark} strokeWidth={1.5} />
          <circle cx={CX - 3} cy={S + 74} r={2.5} fill={dark} />
          <circle cx={CX - 3} cy={S + 90} r={2.5} fill={dark} />
          <path d={`M${CX + wh - 20},${S + 30} L${CX + wh - 6},${S + 30}`} stroke={dark} strokeWidth={2} strokeLinecap="round" />
          {c.topStyle === 'suit' && <path d={`M${CX + 14},${S + 28} l4,-4 l2,4`} fill="#FFFFFF" />}
        </g>
      );
    }
    case 'labCoat': {
      const bottom = Y.knee - 4;
      return (
        <g>
          <path d={torsoPath(g, bottom, 4)} fill={color} />
          <path d={`M${CX - 15},${S} L${CX + 15},${S} L${CX},${S + 58} Z`} fill={accent} />
          <path d={`M${CX - 8},${S} Q${CX},${S + 9} ${CX + 8},${S} Z`} fill={c.faceColor} />
          <Lapels dark={shade(color, -0.1)} bottom={S + 58} />
          <line x1={CX} y1={S + 58} x2={CX} y2={bottom} stroke={dark} strokeWidth={1.5} />
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={CX - 4} cy={S + 70 + i * 20} r={2.3} fill={dark} />
          ))}
          <rect x={CX - hh + 2} y={Y.waist + 8} width={20} height={16} rx={2} fill="none" stroke={dark} strokeWidth={1.4} />
          <rect x={CX + hh - 22} y={Y.waist + 8} width={20} height={16} rx={2} fill="none" stroke={dark} strokeWidth={1.4} />
          <rect x={CX + 12} y={S + 28} width={14} height={11} rx={1.5} fill="none" stroke={dark} strokeWidth={1.2} />
          <path d={`M${CX + 16},${S + 26} L${CX + 16},${S + 34}`} stroke="#2563EB" strokeWidth={2} strokeLinecap="round" />
        </g>
      );
    }
    case 'dress': {
      const flare = Math.max(wh, hh) + 18;
      return (
        <g>
          <path d={`M${CX - wh - 2},${Y.waist} L${CX + wh + 2},${Y.waist} L${CX + flare},${Y.knee} Q${CX},${Y.knee + 10} ${CX - flare},${Y.knee} Z`} fill={color} />
          <path d={`M${CX - 10},${Y.waist + 8} L${CX - 18},${Y.knee + 2} M${CX + 10},${Y.waist + 8} L${CX + 18},${Y.knee + 2}`} stroke={dark} strokeWidth={1.4} fill="none" />
          <path d={torsoPath(g, Y.waist + 2)} fill={color} />
          <path d={`M${CX - 17},${S} Q${CX},${S + 24} ${CX + 17},${S} Z`} fill={c.faceColor} />
          <rect x={CX - wh - 2} y={Y.waist - 4} width={2 * wh + 4} height={7} fill={accent} />
        </g>
      );
    }
    case 'overalls': {
      const legs = SIDES.map((side) => <path key={side} d={toPath(legPoints(g, side, Y.ankle - 2))} fill={color} />);
      return (
        <g>
          {legs}
          <line x1={CX} y1={Y.waist + 10} x2={CX} y2={Y.crotch} stroke={dark} strokeWidth={1.5} />
          <path d={torsoPath(g, Y.waist)} fill={accent} />
          <CrewNeck c={c} trim={shade(accent, -0.15)} />
          <path d={`M${CX - wh + 6},${S + 34} L${CX + wh - 6},${S + 34} L${CX + wh + 2},${Y.waist + 2} L${CX - wh - 2},${Y.waist + 2} Z`} fill={color} />
          <path d={`M${CX - wh + 8},${S + 36} L${CX - sh + 16},${S} M${CX + wh - 8},${S + 36} L${CX + sh - 16},${S}`} stroke={color} strokeWidth={7} strokeLinecap="round" />
          <circle cx={CX - wh + 9} cy={S + 38} r={2.5} fill="#F59E0B" />
          <circle cx={CX + wh - 9} cy={S + 38} r={2.5} fill="#F59E0B" />
          <rect x={CX - 10} y={S + 46} width={20} height={16} rx={2} fill="none" stroke={dark} strokeWidth={1.4} />
        </g>
      );
    }
    default:
      // tshirt
      return (
        <g>
          {torso}
          <CrewNeck c={c} trim={dark} />
        </g>
      );
  }
}

export function Bottom({ c, g }: P) {
  const color = c.bottomColor;
  const dark = shade(color, -0.2);
  const light = shade(color, 0.35);
  const style = c.bottomStyle;

  if (style === 'skirt' || style === 'longSkirt') {
    const top = Y.waist;
    const bottom = style === 'skirt' ? Y.crotch + 40 : Y.ankle - 14;
    const flare = g.hh + (style === 'skirt' ? 14 : 20);
    return (
      <g>
        <path d={`M${CX - g.wh},${top} L${CX + g.wh},${top} L${CX + flare},${bottom} Q${CX},${bottom + 8} ${CX - flare},${bottom} Z`} fill={color} />
        <path d={`M${CX - 12},${Y.hem + 4} L${CX - 20},${bottom + 2} M${CX + 12},${Y.hem + 4} L${CX + 20},${bottom + 2} M${CX},${Y.hem + 4} L${CX},${bottom + 5}`} stroke={dark} strokeWidth={1.5} fill="none" />
      </g>
    );
  }

  const cutY = style === 'shorts' ? Y.crotch + 30 : Y.ankle - 2;
  const inset = style === 'leggings' ? 4 : style === 'joggers' ? 3 : 0;
  const knees = SIDES.map((side) => {
    const p = legPoints(g, side, Y.knee, inset);
    return { side, x: (p[3].x + p[4].x) / 2, s: dir(side) };
  });

  return (
    <g>
      {SIDES.map((side) => (
        <path key={side} d={toPath(legPoints(g, side, cutY, inset))} fill={color} />
      ))}
      {style !== 'leggings' && <line x1={CX} y1={Y.hem} x2={CX} y2={Y.crotch} stroke={dark} strokeWidth={1.5} />}
      {style === 'shorts' &&
        SIDES.map((side) => {
          const p = legPoints(g, side, cutY);
          return <line key={side} x1={p[3].x} y1={cutY - 3} x2={p[4].x} y2={cutY - 3} stroke={dark} strokeWidth={2} />;
        })}
      {(style === 'jeans' || style === 'ripped') &&
        SIDES.map((side) => {
          const s = dir(side);
          const p = legPoints(g, side, cutY);
          return (
            <g key={side} stroke={light} strokeWidth={1.2} fill="none" strokeDasharray="3 2">
              <path d={`M${CX + s * (g.hh - 4)},${Y.waist + 22} L${p[4].x - s * 4},${cutY - 2}`} />
              <path d={`M${CX + s * (g.hh - 4)},${Y.hem + 2} Q${CX + s * (g.hh - 16)},${Y.hem + 4} ${CX + s * (g.hh - 18)},${Y.hem + 16}`} />
              <line x1={p[3].x} y1={cutY - 4} x2={p[4].x} y2={cutY - 4} strokeDasharray="none" />
            </g>
          );
        })}
      {style === 'ripped' &&
        knees.map(({ side, x }) => (
          <g key={side}>
            <ellipse cx={x} cy={Y.knee} rx={6} ry={2.6} fill={c.faceColor} />
            <path d={`M${x - 5},${Y.knee - 1} L${x + 5},${Y.knee - 1} M${x - 4},${Y.knee + 1.5} L${x + 4},${Y.knee + 1.5}`} stroke="#FFFFFF" strokeWidth={0.8} />
            <ellipse cx={x + 2} cy={Y.crotch + 12} rx={4} ry={1.8} fill={c.faceColor} />
          </g>
        ))}
      {style === 'cargo' &&
        SIDES.map((side) => {
          const s = dir(side);
          const p = legPoints(g, side, 280);
          const x = p[4].x - s * 2 - (s > 0 ? 14 : 0);
          return (
            <g key={side}>
              <rect x={x} y={274} width={14} height={22} rx={2} fill={dark} />
              <rect x={x - 1} y={272} width={16} height={7} rx={2} fill={shade(color, -0.32)} />
            </g>
          );
        })}
      {style === 'joggers' &&
        SIDES.map((side) => {
          const p = legPoints(g, side, cutY, inset);
          return <rect key={side} x={Math.min(p[3].x, p[4].x) - 1} y={cutY - 8} width={Math.abs(p[3].x - p[4].x) + 2} height={8} rx={2} fill={dark} />;
        })}
      {style === 'leggings' &&
        knees.map(({ side, x, s }) => (
          <path key={side} d={`M${x + s * 4},${Y.crotch + 4} L${x + s * 3},${Y.ankle - 10}`} stroke={light} strokeWidth={1.5} opacity={0.5} />
        ))}
    </g>
  );
}

export function Shoes({ c, g }: P) {
  const color = c.shoeColor;
  const dark = shade(color, -0.3);
  const w = g.hh;
  const A = Y.ankle;
  return (
    <g>
      {SIDES.map((side) => {
        const f = footCenter(g, side);
        const x = f.x + dir(side) * 2;
        const l = x - w / 2;
        const r = x + w / 2;
        // biome-ignore lint/correctness/useJsxKeyInIterable: always rendered inside the keyed <g> below.
        const foot = <ellipse cx={x} cy={A + 9} rx={w / 2 - 3} ry={9} fill={c.faceColor} />;
        switch (c.shoeStyle) {
          case 'boots':
            return (
              <g key={side}>
                <rect x={l} y={A - 28} width={w} height={44} rx={6} fill={color} />
                <rect x={l - 1} y={A - 28} width={w + 2} height={6} rx={3} fill={dark} />
                <rect x={l - 1} y={A + 12} width={w + 2} height={7} rx={3} fill={dark} />
              </g>
            );
          case 'formal':
            return (
              <g key={side}>
                <path d={`M${l},${A + 17} Q${l},${A - 4} ${x},${A - 4} Q${r},${A - 4} ${r},${A + 17} Z`} fill={color} />
                <rect x={l - 1} y={A + 15} width={w + 2} height={4} rx={2} fill={dark} />
                <ellipse cx={x - w / 6} cy={A + 4} rx={w / 7} ry={3} fill="#FFFFFF" opacity={0.3} />
              </g>
            );
          case 'loafers':
            return (
              <g key={side}>
                <path d={`M${l},${A + 17} Q${l},${A} ${x},${A} Q${r},${A} ${r},${A + 17} Z`} fill={color} />
                <path d={`M${l + 5},${A + 7} Q${x},${A + 3} ${r - 5},${A + 7}`} stroke={dark} strokeWidth={3} fill="none" />
                <rect x={l - 1} y={A + 15} width={w + 2} height={4} rx={2} fill={dark} />
              </g>
            );
          case 'heels':
            return (
              <g key={side}>
                {foot}
                <path d={`M${l + 3},${A + 18} Q${x},${A + 2} ${r - 3},${A + 18} Z`} fill={color} />
                <rect x={x - 2} y={A + 17} width={4} height={4} fill={dark} />
                <path d={`M${l + 5},${A + 3} Q${x},${A - 1} ${r - 5},${A + 3}`} stroke={color} strokeWidth={2} fill="none" />
              </g>
            );
          case 'flats':
            return (
              <g key={side}>
                {foot}
                <path d={`M${l + 2},${A + 19} Q${x},${A + 5} ${r - 2},${A + 19} Z`} fill={color} />
                <circle cx={x} cy={A + 10} r={2.2} fill={dark} />
              </g>
            );
          case 'sandals':
            return (
              <g key={side}>
                {foot}
                <rect x={l + 2} y={A + 2} width={w - 4} height={5} rx={2} fill={color} />
                <rect x={l} y={A + 16} width={w} height={4} rx={2} fill={dark} />
              </g>
            );
          case 'barefoot':
            return (
              <g key={side}>
                {foot}
                {[-2, -1, 0, 1, 2].map((i) => (
                  <circle key={i} cx={x + i * (w / 7)} cy={A + 16} r={i === 0 ? 2.2 : 1.8} fill={shade(c.faceColor, -0.08)} />
                ))}
              </g>
            );
          case 'highTops': {
            const sole = isLight(color) ? '#D1D5DB' : '#FFFFFF';
            return (
              <g key={side}>
                <rect x={l + 2} y={A - 20} width={w - 4} height={26} rx={5} fill={color} />
                <path d={`M${l},${A + 16} Q${l},${A - 8} ${x},${A - 8} Q${r},${A - 8} ${r},${A + 16} Z`} fill={color} />
                <rect x={l - 1} y={A + 12} width={w + 2} height={7} rx={3.5} fill={sole} />
                <circle cx={x + dir(side) * (w / 2 - 6)} cy={A - 10} r={3.5} fill={sole} />
                <path d={`M${x - 4},${A - 14} L${x + 4},${A - 14} M${x - 4},${A - 8} L${x + 4},${A - 8} M${x - 5},${A - 2} L${x + 5},${A - 2}`} stroke={sole} strokeWidth={1.6} strokeLinecap="round" />
              </g>
            );
          }
          default: {
            // sneakers
            const sole = isLight(color) ? '#D1D5DB' : '#FFFFFF';
            const lace = isLight(color) ? '#6B7280' : '#FFFFFF';
            return (
              <g key={side}>
                <path d={`M${l},${A + 16} Q${l},${A - 8} ${x},${A - 8} Q${r},${A - 8} ${r},${A + 16} Z`} fill={color} />
                <rect x={l - 1} y={A + 12} width={w + 2} height={7} rx={3.5} fill={sole} />
                <path d={`M${x - w / 6},${A - 1} L${x + w / 6},${A - 1} M${x - w / 5},${A + 4} L${x + w / 5},${A + 4}`} stroke={lace} strokeWidth={1.8} strokeLinecap="round" />
              </g>
            );
          }
        }
      })}
    </g>
  );
}
