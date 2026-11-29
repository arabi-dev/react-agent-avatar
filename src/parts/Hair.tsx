import { shade } from '../color';
import { CX, Y, type BodyGeometry } from '../geometry';
import type { AvatarFullConfig, HairStyle, HatStyle } from '../types';

const HY = Y.head;
type C = AvatarFullConfig;

/** Short cap of hair shared by several styles. */
const capPath = (top: number) =>
  `M${CX - 38},${HY + 4} Q${CX - 40},${top} ${CX},${top} Q${CX + 40},${top} ${CX + 38},${HY + 4} Q${CX + 34},${HY - 22} ${CX + 16},${HY - 26} Q${CX},${HY - 28} ${CX - 16},${HY - 24} Q${CX - 34},${HY - 20} ${CX - 38},${HY + 4} Z`;

/** Bob-like frame that comes down the sides of the face to `bottom`. */
const framePath = (bottom: number) =>
  `M${CX - 41},${bottom} Q${CX - 50},${HY - 52} ${CX},${HY - 52} Q${CX + 50},${HY - 52} ${CX + 41},${bottom} L${CX + 33},${bottom} Q${CX + 36},${HY - 14} ${CX + 12},${HY - 26} Q${CX - 18},${HY - 18} ${CX - 33},${HY - 4} L${CX - 33},${bottom} Z`;

/** Headwear that hides all hair and the ears. */
export const coversHead = (hat: HatStyle) => hat === 'hijab' || hat === 'egal';

/** Hats that sit over the top of the head and would hide tall hair. */
const COVERING_HATS: HatStyle[] = ['beanie', 'cap', 'turban', 'fedora', 'bucket', 'hardHat', 'cowboy', 'graduation', 'beret'];
const TALL_STYLES: HairStyle[] = ['thick', 'mohawk', 'bun', 'curly', 'spiky', 'topKnot', 'slickBack', 'sidePart', 'pixie'];

/** Styles that would poke through a hat are flattened to a plain cap under one. */
function effectiveStyle(c: C): HairStyle {
  if (COVERING_HATS.includes(c.hatStyle) && TALL_STYLES.includes(c.hairStyle)) return 'normal';
  return c.hairStyle;
}

/** Ring of overlapping circles, used for curly and afro hair. */
function curlRing(cx: number, cy: number, rx: number, ry: number, r: number, count: number, fill: string, from = 0, to = Math.PI) {
  const out = [];
  for (let i = 0; i <= count; i++) {
    const a = from + (to - from) * (i / count);
    out.push(<circle key={i} cx={cx - Math.cos(a) * rx} cy={cy - Math.sin(a) * ry} r={r} fill={fill} />);
  }
  return out;
}

/** Middle-parted frame of hair falling to `bottom` on both sides of the face. */
const middlePartPath = (bottom: number) =>
  `M${CX - 42},${bottom} Q${CX - 50},${HY - 52} ${CX},${HY - 52} Q${CX + 50},${HY - 52} ${CX + 42},${bottom} L${CX + 34},${bottom} Q${CX + 38},${HY - 10} ${CX + 20},${HY - 28} Q${CX + 6},${HY - 32} ${CX},${HY - 38} Q${CX - 6},${HY - 32} ${CX - 20},${HY - 28} Q${CX - 38},${HY - 10} ${CX - 34},${bottom} Z`;

/** Hair drawn behind the head and body (long hair, ponytail, afro...). */
export function HairBack({ c }: { c: C }) {
  if (coversHead(c.hatStyle)) return null;
  const style = effectiveStyle(c);
  const fill = shade(c.hairColor, -0.12);
  switch (style) {
    case 'womanLong':
      return (
        <path
          d={`M${CX - 44},${HY} Q${CX - 48},${HY - 50} ${CX},${HY - 50} Q${CX + 48},${HY - 50} ${CX + 44},${HY} L${CX + 50},${HY + 100} Q${CX},${HY + 116} ${CX - 50},${HY + 100} Z`}
          fill={fill}
        />
      );
    case 'wavy':
      return (
        <path
          d={`M${CX - 44},${HY} Q${CX - 48},${HY - 50} ${CX},${HY - 50} Q${CX + 48},${HY - 50} ${CX + 44},${HY} Q${CX + 56},${HY + 20} ${CX + 46},${HY + 40} Q${CX + 58},${HY + 62} ${CX + 48},${HY + 92} Q${CX},${HY + 106} ${CX - 48},${HY + 92} Q${CX - 58},${HY + 62} ${CX - 46},${HY + 40} Q${CX - 56},${HY + 20} ${CX - 44},${HY} Z`}
          fill={fill}
        />
      );
    case 'ponytail':
      return (
        <path
          d={`M${CX + 26},${HY - 30} Q${CX + 70},${HY - 20} ${CX + 60},${HY + 50} Q${CX + 56},${HY + 76} ${CX + 46},${HY + 84} Q${CX + 50},${HY + 40} ${CX + 30},${HY} Z`}
          fill={fill}
        />
      );
    case 'curly':
      return <ellipse cx={CX} cy={HY - 6} rx={48} ry={44} fill={fill} />;
    case 'afro':
      return (
        <g>
          <circle cx={CX} cy={HY - 14} r={54} fill={fill} />
          {curlRing(CX, HY - 14, 54, 54, 10, 22, fill, -0.35, Math.PI + 0.35)}
        </g>
      );
    case 'pigtails':
      return (
        <g fill={fill}>
          {[-1, 1].map((s) => (
            <g key={s}>
              <ellipse cx={CX + s * 52} cy={HY + 6} rx={13} ry={24} transform={`rotate(${s * -14} ${CX + s * 52} ${HY + 6})`} />
              <circle cx={CX + s * 44} cy={HY - 22} r={5} fill={c.accessoryColor} />
            </g>
          ))}
        </g>
      );
    case 'dreadlocks':
      return (
        <g fill={fill}>
          <ellipse cx={CX} cy={HY - 8} rx={46} ry={46} />
          {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={CX + i * 11 - 5} y={HY - 10} width={10} height={104 - Math.abs(i) * 6} rx={5} />
          ))}
        </g>
      );
    case 'braids':
      return <ellipse cx={CX} cy={HY - 6} rx={44} ry={46} fill={fill} />;
    default:
      return null;
  }
}

/** Hair drawn over the face (fringe, top of the head). */
export function HairFront({ c }: { c: C }) {
  if (coversHead(c.hatStyle)) return null;
  const fill = c.hairColor;
  const dark = shade(fill, -0.25);
  const light = shade(fill, 0.25);
  const style = effectiveStyle(c);
  switch (style) {
    case 'bald':
      return <ellipse cx={CX - 12} cy={HY - 28} rx={9} ry={4} fill="#FFFFFF" opacity={0.25} transform={`rotate(-20 ${CX - 12} ${HY - 28})`} />;
    case 'normal':
      return <path d={capPath(HY - 52)} fill={fill} />;
    case 'buzz':
      return <path d={capPath(HY - 45)} fill={fill} opacity={0.55} />;
    case 'thick':
      return (
        <path
          d={`M${CX - 40},${HY + 8} Q${CX - 50},${HY - 62} ${CX + 4},${HY - 62} Q${CX + 50},${HY - 60} ${CX + 40},${HY + 8} Q${CX + 36},${HY - 18} ${CX + 20},${HY - 20} Q${CX + 4},${HY - 34} ${CX - 10},${HY - 20} Q${CX - 30},${HY - 22} ${CX - 40},${HY + 8} Z`}
          fill={fill}
        />
      );
    case 'sidePart':
      return (
        <g>
          <path
            d={`M${CX - 38},${HY + 4} Q${CX - 42},${HY - 56} ${CX + 6},${HY - 55} Q${CX + 44},${HY - 52} ${CX + 38},${HY + 4} Q${CX + 36},${HY - 20} ${CX + 24},${HY - 26} Q${CX},${HY - 20} ${CX - 16},${HY - 32} Q${CX - 30},${HY - 22} ${CX - 38},${HY + 4} Z`}
            fill={fill}
          />
          <path d={`M${CX - 16},${HY - 33} Q${CX - 14},${HY - 44} ${CX - 12},${HY - 53}`} stroke={dark} strokeWidth={1.6} fill="none" strokeLinecap="round" />
        </g>
      );
    case 'spiky':
      return (
        <path
          d={`M${CX - 38},${HY + 4} L${CX - 41},${HY - 28} L${CX - 34},${HY - 50} L${CX - 26},${HY - 42} L${CX - 20},${HY - 66} L${CX - 9},${HY - 50} L${CX},${HY - 72} L${CX + 9},${HY - 50} L${CX + 20},${HY - 66} L${CX + 26},${HY - 42} L${CX + 34},${HY - 50} L${CX + 41},${HY - 28} L${CX + 38},${HY + 4} Q${CX + 34},${HY - 22} ${CX + 16},${HY - 26} Q${CX},${HY - 28} ${CX - 16},${HY - 24} Q${CX - 34},${HY - 20} ${CX - 38},${HY + 4} Z`}
          fill={fill}
          strokeLinejoin="round"
        />
      );
    case 'slickBack':
      return (
        <g>
          <path
            d={`M${CX - 38},${HY + 2} Q${CX - 42},${HY - 60} ${CX},${HY - 60} Q${CX + 42},${HY - 60} ${CX + 38},${HY + 2} Q${CX + 36},${HY - 26} ${CX},${HY - 32} Q${CX - 36},${HY - 26} ${CX - 38},${HY + 2} Z`}
            fill={fill}
          />
          <path d={`M${CX - 22},${HY - 34} Q${CX - 14},${HY - 50} ${CX - 2},${HY - 55} M${CX + 4},${HY - 36} Q${CX + 10},${HY - 50} ${CX + 20},${HY - 53}`} stroke={light} strokeWidth={1.8} fill="none" strokeLinecap="round" />
        </g>
      );
    case 'mohawk':
      return (
        <g>
          <path d={capPath(HY - 46)} fill={fill} opacity={0.35} />
          <path d={`M${CX - 10},${HY - 32} Q${CX - 16},${HY - 66} ${CX},${HY - 74} Q${CX + 16},${HY - 66} ${CX + 10},${HY - 32} Z`} fill={fill} />
        </g>
      );
    case 'curly':
      return (
        <g>
          <path d={capPath(HY - 50)} fill={fill} />
          {curlRing(CX, HY - 6, 38, 42, 11, 10, fill)}
        </g>
      );
    case 'afro':
      return (
        <g>
          <path d={capPath(HY - 50)} fill={fill} />
          {curlRing(CX, HY - 10, 36, 38, 9, 10, fill, 0.15, Math.PI - 0.15)}
        </g>
      );
    case 'bun':
      return (
        <g>
          <circle cx={CX} cy={HY - 52} r={15} fill={fill} />
          <path d={capPath(HY - 50)} fill={fill} />
        </g>
      );
    case 'topKnot':
      return (
        <g>
          <circle cx={CX} cy={HY - 62} r={10} fill={fill} />
          <rect x={CX - 7} y={HY - 55} width={14} height={4} rx={2} fill={c.accessoryColor} />
          <path d={capPath(HY - 50)} fill={fill} />
          <path d={`M${CX - 30},${HY - 30} Q${CX - 10},${HY - 46} ${CX},${HY - 50} M${CX + 30},${HY - 30} Q${CX + 10},${HY - 46} ${CX},${HY - 50}`} stroke={dark} strokeWidth={1.2} fill="none" />
        </g>
      );
    case 'ponytail':
      return <path d={capPath(HY - 50)} fill={fill} />;
    case 'pigtails':
      return (
        <g>
          <path d={middlePartPath(HY - 2)} fill={fill} />
        </g>
      );
    case 'pixie':
      return (
        <path
          d={`M${CX - 39},${HY + 10} Q${CX - 44},${HY - 56} ${CX + 4},${HY - 54} Q${CX + 44},${HY - 52} ${CX + 38},${HY + 6} Q${CX + 36},${HY - 14} ${CX + 26},${HY - 22} Q${CX + 4},${HY - 14} ${CX - 16},${HY - 22} Q${CX - 28},${HY - 10} ${CX - 34},${HY - 2} Q${CX - 37},${HY + 4} ${CX - 39},${HY + 10} Z`}
          fill={fill}
        />
      );
    case 'wavy':
      return (
        <g>
          <path d={middlePartPath(HY + 46)} fill={fill} />
          <path d={`M${CX - 40},${HY + 10} Q${CX - 36},${HY + 22} ${CX - 40},${HY + 34} M${CX + 40},${HY + 10} Q${CX + 36},${HY + 22} ${CX + 40},${HY + 34}`} stroke={dark} strokeWidth={1.4} fill="none" />
        </g>
      );
    case 'braids':
      return (
        <g>
          <path d={middlePartPath(HY + 18)} fill={fill} />
          {[-1, 1].map((s) => (
            <g key={s}>
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <ellipse key={i} cx={CX + s * (38 - i * 0.6)} cy={HY + 22 + i * 11} rx={7 - i * 0.3} ry={7} fill={i % 2 ? fill : shade(fill, -0.1)} />
              ))}
              <rect x={CX + s * 34 - 5} y={HY + 96} width={10} height={4} rx={2} fill={c.accessoryColor} />
              <path d={`M${CX + s * 34 - 3},${HY + 100} L${CX + s * 34 - 4},${HY + 108} M${CX + s * 34 + 3},${HY + 100} L${CX + s * 34 + 4},${HY + 108}`} stroke={fill} strokeWidth={2.5} strokeLinecap="round" />
            </g>
          ))}
        </g>
      );
    case 'dreadlocks':
      return (
        <g fill={fill}>
          <path d={capPath(HY - 52)} />
          {[-1, 1].map((s) => (
            <g key={s}>
              <rect x={CX + s * 40 - 5} y={HY - 24} width={10} height={86} rx={5} />
              <rect x={CX + s * 32 - 4} y={HY - 30} width={9} height={52} rx={4.5} fill={shade(fill, -0.08)} />
            </g>
          ))}
        </g>
      );
    case 'womanShort':
      return <path d={framePath(HY + 26)} fill={fill} />;
    case 'womanLong':
      return <path d={framePath(HY + 66)} fill={fill} />;
    default:
      return null;
  }
}

const ellipsePath = (cx: number, cy: number, rx: number, ry: number) =>
  `M${cx - rx},${cy} a${rx},${ry} 0 1,0 ${2 * rx},0 a${rx},${ry} 0 1,0 ${-2 * rx},0 Z`;

/**
 * Cloth of a hijab or ghutra that falls over the neck and shoulders.
 * Drawn after the clothes and before the face, so the face sits on top of it.
 */
export function HatDrape({ c, g }: { c: C; g: BodyGeometry }) {
  const fill = c.hatColor;
  const dark = shade(fill, -0.14);
  const S = Y.shoulder;
  if (c.hatStyle === 'hijab') {
    const w = g.sh - 6;
    return (
      <g>
        <path
          d={`M${CX - 44},${HY} Q${CX - 48},${HY - 52} ${CX},${HY - 52} Q${CX + 48},${HY - 52} ${CX + 44},${HY} L${CX + 42},${HY + 36} Q${CX + w},${S + 4} ${CX + w},${S + 30} Q${CX},${S + 62} ${CX - w},${S + 30} Q${CX - w},${S + 4} ${CX - 42},${HY + 36} Z`}
          fill={fill}
        />
        <path
          d={`M${CX - 30},${S + 4} Q${CX - 6},${S + 28} ${CX + 24},${S + 28}`}
          stroke={dark}
          strokeWidth={2}
          fill="none"
          strokeLinecap="round"
        />
      </g>
    );
  }
  if (c.hatStyle === 'egal') {
    return (
      <g fill={fill}>
        {[-1, 1].map((s) => (
          <g key={s}>
            <path
              d={`M${CX + s * 36},${HY - 30} L${CX + s * 46},${HY - 10} Q${CX + s * 56},${HY + 36} ${CX + s * 54},${S + 26} L${CX + s * 40},${S + 58} L${CX + s * 24},${S + 36} Q${CX + s * 22},${S + 8} ${CX + s * 14},${HY + 42} L${CX + s * 20},${HY} Z`}
            />
            <path
              d={`M${CX + s * 44},${HY + 6} Q${CX + s * 48},${HY + 46} ${CX + s * 42},${S + 46} M${CX + s * 34},${HY + 34} Q${CX + s * 32},${S + 16} ${CX + s * 34},${S + 40}`}
              stroke={dark}
              strokeWidth={1.8}
              fill="none"
              strokeLinecap="round"
            />
          </g>
        ))}
      </g>
    );
  }
  return null;
}

export function Hat({ c }: { c: C }) {
  const fill = c.hatColor;
  const dark = shade(fill, -0.18);
  switch (c.hatStyle) {
    case 'fedora':
      return (
        <g>
          <ellipse cx={CX} cy={HY - 30} rx={58} ry={9} fill={dark} />
          <path d={`M${CX - 32},${HY - 31} L${CX - 27},${HY - 64} Q${CX - 12},${HY - 58} ${CX},${HY - 62} Q${CX + 12},${HY - 58} ${CX + 27},${HY - 64} L${CX + 32},${HY - 31} Z`} fill={fill} />
          <path d={`M${CX - 31},${HY - 42} L${CX + 31},${HY - 42} L${CX + 32},${HY - 32} L${CX - 32},${HY - 32} Z`} fill={shade(fill, -0.45)} />
          <path d={`M${CX - 10},${HY - 58} Q${CX},${HY - 52} ${CX + 10},${HY - 58}`} stroke={dark} strokeWidth={1.5} fill="none" />
        </g>
      );
    case 'beret':
      return (
        <g transform={`rotate(-10 ${CX} ${HY - 40})`}>
          <ellipse cx={CX + 6} cy={HY - 42} rx={46} ry={17} fill={fill} />
          <path d={`M${CX - 34},${HY - 34} Q${CX + 4},${HY - 24} ${CX + 42},${HY - 34}`} stroke={dark} strokeWidth={3} fill="none" strokeLinecap="round" />
          <rect x={CX + 4} y={HY - 64} width={4} height={7} rx={2} fill={dark} />
        </g>
      );
    case 'bucket':
      return (
        <g>
          <path d={`M${CX - 36},${HY - 26} Q${CX - 36},${HY - 62} ${CX},${HY - 62} Q${CX + 36},${HY - 62} ${CX + 36},${HY - 26} Z`} fill={fill} />
          <path d={`M${CX - 38},${HY - 28} L${CX + 38},${HY - 28} L${CX + 52},${HY - 10} Q${CX},${HY - 4} ${CX - 52},${HY - 10} Z`} fill={dark} />
          <path d={`M${CX - 36},${HY - 34} L${CX + 36},${HY - 34}`} stroke={shade(fill, -0.35)} strokeWidth={3} />
        </g>
      );
    case 'headband':
      return <path d={`M${CX - 39},${HY - 10} Q${CX},${HY - 40} ${CX + 39},${HY - 10}`} stroke={fill} strokeWidth={7} fill="none" strokeLinecap="round" />;
    case 'hardHat':
      return (
        <g>
          <path d={`M${CX - 40},${HY - 24} Q${CX - 40},${HY - 70} ${CX},${HY - 70} Q${CX + 40},${HY - 70} ${CX + 40},${HY - 24} Z`} fill={fill} />
          <path d={`M${CX - 6},${HY - 69} L${CX - 6},${HY - 26} L${CX + 6},${HY - 26} L${CX + 6},${HY - 69} Z`} fill={shade(fill, 0.15)} />
          <rect x={CX - 50} y={HY - 28} width={100} height={8} rx={4} fill={dark} />
        </g>
      );
    case 'cowboy':
      return (
        <g>
          <path d={`M${CX - 28},${HY - 34} Q${CX - 32},${HY - 70} ${CX - 14},${HY - 66} Q${CX},${HY - 58} ${CX + 14},${HY - 66} Q${CX + 32},${HY - 70} ${CX + 28},${HY - 34} Z`} fill={fill} />
          <path d={`M${CX - 28},${HY - 40} L${CX + 28},${HY - 40}`} stroke={shade(fill, -0.45)} strokeWidth={4} />
          <path d={`M${CX - 66},${HY - 46} Q${CX - 58},${HY - 24} ${CX},${HY - 26} Q${CX + 58},${HY - 24} ${CX + 66},${HY - 46} Q${CX + 52},${HY - 32} ${CX},${HY - 35} Q${CX - 52},${HY - 32} ${CX - 66},${HY - 46} Z`} fill={dark} />
        </g>
      );
    case 'graduation':
      return (
        <g>
          <path d={`M${CX - 34},${HY - 28} Q${CX},${HY - 42} ${CX + 34},${HY - 28} L${CX + 34},${HY - 44} Q${CX},${HY - 56} ${CX - 34},${HY - 44} Z`} fill={fill} />
          <path d={`M${CX - 56},${HY - 52} L${CX},${HY - 66} L${CX + 56},${HY - 52} L${CX},${HY - 40} Z`} fill={shade(fill, 0.12)} />
          <path d={`M${CX},${HY - 53} L${CX + 42},${HY - 50} L${CX + 44},${HY - 28}`} stroke="#F59E0B" strokeWidth={1.8} fill="none" />
          <rect x={CX + 41} y={HY - 30} width={6} height={10} rx={2} fill="#F59E0B" />
          <circle cx={CX} cy={HY - 53} r={2.5} fill="#F59E0B" />
        </g>
      );
    case 'crown':
      return (
        <g>
          <path d={`M${CX - 30},${HY - 34} L${CX - 34},${HY - 64} L${CX - 17},${HY - 50} L${CX},${HY - 72} L${CX + 17},${HY - 50} L${CX + 34},${HY - 64} L${CX + 30},${HY - 34} Z`} fill={fill} stroke={dark} strokeWidth={1.5} strokeLinejoin="round" />
          <circle cx={CX} cy={HY - 44} r={3.5} fill="#DC2626" />
          <circle cx={CX - 18} cy={HY - 41} r={2.5} fill="#2563EB" />
          <circle cx={CX + 18} cy={HY - 41} r={2.5} fill="#16A34A" />
        </g>
      );
    case 'hijab':
      return (
        <g>
          <path d={`${ellipsePath(CX, HY, 41, 47)} ${ellipsePath(CX, HY + 4, 31, 36)}`} fill={fill} fillRule="evenodd" />
          <path d={`M${CX - 30},${HY - 20} Q${CX},${HY - 40} ${CX + 30},${HY - 20}`} stroke={dark} strokeWidth={1.8} fill="none" strokeLinecap="round" />
        </g>
      );
    case 'egal':
      return (
        <g>
          <path
            d={`M${CX - 44},${HY + 10} Q${CX - 48},${HY - 54} ${CX},${HY - 54} Q${CX + 48},${HY - 54} ${CX + 44},${HY + 10} L${CX + 36},${HY + 6} Q${CX + 34},${HY - 22} ${CX},${HY - 24} Q${CX - 34},${HY - 22} ${CX - 36},${HY + 6} Z`}
            fill={fill}
          />
          <path d={`M${CX - 2},${HY - 24} L${CX - 4},${HY - 52}`} stroke={dark} strokeWidth={1.5} strokeLinecap="round" />
          {/* Agal: two black cords following the curve of the head. */}
          <g stroke="#111111" strokeWidth={4} fill="none">
            <ellipse cx={CX} cy={HY - 29} rx={40} ry={5} />
            <ellipse cx={CX} cy={HY - 36} rx={36.5} ry={4.5} />
          </g>
        </g>
      );
    case 'beanie':
      return (
        <g>
          <path d={`M${CX - 40},${HY - 10} Q${CX - 42},${HY - 62} ${CX},${HY - 62} Q${CX + 42},${HY - 62} ${CX + 40},${HY - 10} Z`} fill={fill} />
          <rect x={CX - 42} y={HY - 22} width={84} height={14} rx={7} fill={dark} />
          <circle cx={CX} cy={HY - 64} r={8} fill={dark} />
        </g>
      );
    case 'cap':
      return (
        <g>
          <path d={`M${CX - 38},${HY - 16} Q${CX - 38},${HY - 58} ${CX},${HY - 58} Q${CX + 38},${HY - 58} ${CX + 38},${HY - 16} Z`} fill={fill} />
          <ellipse cx={CX} cy={HY - 16} rx={46} ry={7} fill={dark} />
          <circle cx={CX} cy={HY - 57} r={3} fill={dark} />
        </g>
      );
    case 'turban':
      return (
        <g>
          <path d={`M${CX - 40},${HY - 6} Q${CX - 50},${HY - 66} ${CX},${HY - 64} Q${CX + 50},${HY - 66} ${CX + 40},${HY - 6} Q${CX},${HY - 30} ${CX - 40},${HY - 6} Z`} fill={fill} />
          <path d={`M${CX - 36},${HY - 22} Q${CX},${HY - 58} ${CX + 34},${HY - 40} M${CX - 30},${HY - 40} Q${CX + 6},${HY - 64} ${CX + 36},${HY - 22}`} stroke={dark} strokeWidth={3} fill="none" strokeLinecap="round" />
        </g>
      );
    default:
      return null;
  }
}
