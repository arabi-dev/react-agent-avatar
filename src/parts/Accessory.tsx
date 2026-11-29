import { shade } from '../color';
import { armPoints, CX, dir, forearmAngle, handCenter, Y, type BodyGeometry } from '../geometry';
import type { AccessoryStyle, AvatarFullConfig } from '../types';

interface P {
  c: AvatarFullConfig;
  g: BodyGeometry;
}

const S = Y.shoulder;

/** Accessories held in a hand. */
export const HANDHELD: AccessoryStyle[] = ['laptop', 'coffee', 'phone', 'clipboard'];

/** Parts behind the body, e.g. the pack of a backpack. Drawn before the torso. */
export function BackAccessory({ c, g }: P) {
  if (c.accessoryStyle !== 'backpack') return null;
  return <rect x={CX - g.sh + 4} y={S - 14} width={2 * g.sh - 8} height={100} rx={14} fill={shade(c.accessoryColor, -0.1)} />;
}

/** Accessories worn on the chest, drawn over the clothes and under the arms. */
export function ChestAccessory({ c, g }: P) {
  const color = c.accessoryColor;
  const dark = shade(color, -0.25);
  switch (c.accessoryStyle) {
    case 'necklace':
      return (
        <g>
          <path d={`M${CX - 12},${S + 1} Q${CX},${S + 30} ${CX + 12},${S + 1}`} stroke={color} strokeWidth={1.8} fill="none" />
          <circle cx={CX} cy={S + 20} r={3.5} fill={color} stroke={dark} strokeWidth={0.8} />
        </g>
      );
    case 'badge':
      return (
        <g>
          <path d={`M${CX - 10},${S + 1} L${CX - 3},${S + 46} M${CX + 10},${S + 1} L${CX + 3},${S + 46}`} stroke={color} strokeWidth={2.5} strokeLinecap="round" />
          <rect x={CX - 12} y={S + 46} width={24} height={31} rx={3} fill="#FFFFFF" stroke="#D1D5DB" strokeWidth={1} />
          <path d={`M${CX - 12},${S + 54} L${CX - 12},${S + 49} Q${CX - 12},${S + 46} ${CX - 9},${S + 46} L${CX + 9},${S + 46} Q${CX + 12},${S + 46} ${CX + 12},${S + 49} L${CX + 12},${S + 54} Z`} fill={color} />
          <circle cx={CX} cy={S + 62} r={4.5} fill="#9CA3AF" />
          <rect x={CX - 7} y={S + 69} width={14} height={2} rx={1} fill="#9CA3AF" />
          <rect x={CX - 5} y={S + 73} width={10} height={2} rx={1} fill="#D1D5DB" />
        </g>
      );
    case 'bag': {
      const bx = CX + g.wh - 20;
      const by = Y.waist - 22;
      return (
        <g>
          <line x1={CX - g.sh + 14} y1={S + 1} x2={bx + 20} y2={by + 2} stroke={dark} strokeWidth={4} strokeLinecap="round" />
          <rect x={bx} y={by} width={32} height={26} rx={5} fill={color} />
          <path d={`M${bx},${by + 5} Q${bx},${by} ${bx + 5},${by} L${bx + 27},${by} Q${bx + 32},${by} ${bx + 32},${by + 5} L${bx + 32},${by + 12} L${bx},${by + 12} Z`} fill={dark} />
          <rect x={bx + 13} y={by + 10} width={6} height={5} rx={1} fill="#E5E7EB" />
        </g>
      );
    }
    case 'backpack':
      return (
        <g stroke={dark} strokeWidth={6} strokeLinecap="round" fill="none">
          <path d={`M${CX - g.sh + 14},${S - 1} L${CX - g.sh + 10},${S + 76}`} />
          <path d={`M${CX + g.sh - 14},${S - 1} L${CX + g.sh - 10},${S + 76}`} />
          <path d={`M${CX - g.sh + 13},${S + 40} L${CX + g.sh - 13},${S + 40}`} strokeWidth={3} />
        </g>
      );
    case 'tie':
      return (
        <g>
          <path d={`M${CX - 4.5},${S + 1} L${CX + 4.5},${S + 1} L${CX + 3},${S + 8} L${CX - 3},${S + 8} Z`} fill={dark} />
          <path d={`M${CX - 3},${S + 8} L${CX + 3},${S + 8} L${CX + 7},${S + 62} L${CX},${S + 70} L${CX - 7},${S + 62} Z`} fill={color} />
        </g>
      );
    case 'bowtie':
      return (
        <g fill={color}>
          <path d={`M${CX},${S + 4} L${CX - 11},${S - 2} L${CX - 11},${S + 10} Z M${CX},${S + 4} L${CX + 11},${S - 2} L${CX + 11},${S + 10} Z`} />
          <rect x={CX - 3} y={S + 1} width={6} height={6} rx={1.5} fill={dark} />
        </g>
      );
    case 'scarf':
      return (
        <g>
          <path d={`M${CX + 6},${S + 4} L${CX + 20},${S + 4} L${CX + 22},${S + 56} L${CX + 8},${S + 56} Z`} fill={color} />
          <path d={`M${CX + 8},${S + 22} L${CX + 21},${S + 22} M${CX + 8},${S + 38} L${CX + 22},${S + 38}`} stroke={dark} strokeWidth={4} />
          <path d={`M${CX + 9},${S + 56} l0,6 M${CX + 13},${S + 56} l0,6 M${CX + 17},${S + 56} l0,6 M${CX + 21},${S + 56} l0,6`} stroke={color} strokeWidth={1.6} />
          <path d={`M${CX - 19},${S - 8} Q${CX},${S + 6} ${CX + 19},${S - 8} L${CX + 20},${S + 2} Q${CX},${S + 18} ${CX - 20},${S + 2} Z`} fill={color} />
          <path d={`M${CX - 18},${S - 2} Q${CX},${S + 12} ${CX + 18},${S - 2}`} stroke={dark} strokeWidth={1.5} fill="none" />
        </g>
      );
    default:
      return null;
  }
}

/** Accessories on the wrist or in a hand, drawn over the arms. */
export function HandAccessory({ c, g }: P) {
  const color = c.accessoryColor;
  const dark = shade(color, -0.25);
  const side = g.holding ?? 'right';
  const hand = handCenter(g, side);
  const s = dir(side);
  const thumb = <circle cx={hand.x - s * 3} cy={hand.y} r={4} fill={c.faceColor} />;
  // Small items sit above the hand so the hand grips their lower end.
  const h = { x: hand.x, y: hand.y - 9 };

  switch (c.accessoryStyle) {
    case 'watch': {
      const wrist = armPoints(g, 'left')[2];
      const angle = forearmAngle(g, 'left') - 90;
      return (
        <g transform={`rotate(${angle.toFixed(1)} ${wrist.x} ${wrist.y})`}>
          <rect x={wrist.x - g.armW / 2 - 2} y={wrist.y - 5} width={g.armW + 4} height={7} rx={2} fill={dark} />
          <circle cx={wrist.x} cy={wrist.y - 1.5} r={4.5} fill={color} />
          <circle cx={wrist.x} cy={wrist.y - 1.5} r={2.5} fill="#FFFFFF" />
        </g>
      );
    }
    case 'coffee':
      return (
        <g>
          <path d={`M${h.x - 7},${h.y - 14} L${h.x + 7},${h.y - 14} L${h.x + 5.5},${h.y + 8} L${h.x - 5.5},${h.y + 8} Z`} fill="#FFFFFF" stroke="#E5E7EB" strokeWidth={0.8} />
          <rect x={h.x - 7} y={h.y - 5} width={14} height={8} fill={color} />
          <rect x={h.x - 8.5} y={h.y - 17} width={17} height={4} rx={2} fill="#374151" />
          {thumb}
        </g>
      );
    case 'phone':
      return (
        <g>
          <rect x={h.x - 6} y={h.y - 16} width={12} height={21} rx={2.5} fill="#111827" />
          <rect x={h.x - 4.5} y={h.y - 14} width={9} height={16} rx={1.5} fill={color} />
          {thumb}
        </g>
      );
    case 'laptop': {
      const h = hand;
      return (
        <g>
          <rect x={h.x - 20} y={h.y - 30} width={40} height={30} rx={3} fill="#9CA3AF" />
          <rect x={h.x - 20} y={h.y - 3} width={40} height={4} rx={2} fill="#6B7280" />
          <circle cx={h.x} cy={h.y - 15} r={4} fill={color} />
          {thumb}
        </g>
      );
    }
    case 'clipboard': {
      const h = hand;
      return (
        <g>
          <rect x={h.x - 14} y={h.y - 38} width={28} height={38} rx={3} fill="#A16207" />
          <rect x={h.x - 11} y={h.y - 33} width={22} height={30} rx={1} fill="#FFFFFF" />
          <rect x={h.x - 6} y={h.y - 41} width={12} height={7} rx={2} fill={dark} />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={h.x - 8} y={h.y - 27 + i * 6} width={i === 3 ? 10 : 16} height={2} rx={1} fill={color} opacity={0.7} />
          ))}
          {thumb}
        </g>
      );
    }
    default:
      return null;
  }
}

/** Accessories worn on the head, drawn last. */
export function HeadAccessory({ c }: { c: AvatarFullConfig }) {
  if (c.accessoryStyle !== 'headset') return null;
  const HY = Y.head;
  const color = c.accessoryColor;
  return (
    <g>
      <path d={`M${CX - 39},${HY} Q${CX - 44},${HY - 52} ${CX},${HY - 52} Q${CX + 44},${HY - 52} ${CX + 39},${HY}`} stroke="#374151" strokeWidth={4} fill="none" />
      <rect x={CX - 46} y={HY - 8} width={11} height={22} rx={5} fill={color} />
      <rect x={CX + 35} y={HY - 8} width={11} height={22} rx={5} fill={color} />
      <path d={`M${CX - 40},${HY + 12} Q${CX - 34},${HY + 32} ${CX - 12},${HY + 30}`} stroke="#374151" strokeWidth={2.5} fill="none" strokeLinecap="round" />
      <circle cx={CX - 11} cy={HY + 30} r={3.5} fill="#374151" />
    </g>
  );
}
