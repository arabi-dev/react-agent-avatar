import { shade } from '../color';
import {
  armPoints,
  CX,
  handCenter,
  legPoints,
  partialPolyline,
  SIDES,
  toPath,
  toPolyline,
  torsoPath,
  Y,
  type BodyGeometry,
} from '../geometry';
import type { AvatarFullConfig } from '../types';
import { sleeveSpec } from './Clothes';

interface P {
  c: AvatarFullConfig;
  g: BodyGeometry;
}

export function Legs({ c, g }: P) {
  return (
    <g fill={c.faceColor}>
      {SIDES.map((side) => (
        <path key={side} d={toPath(legPoints(g, side))} />
      ))}
    </g>
  );
}

/**
 * Both arms with their sleeves and hands. Drawn in front of the torso so poses
 * like crossed arms or hands on hips read correctly.
 */
export function Arms({ c, g }: P) {
  const sleeve = sleeveSpec(c);
  const handsHidden = g.pose === 'pockets';
  // With crossed arms the right forearm goes over the left one.
  const order = g.pose === 'crossed' ? (['left', 'right'] as const) : SIDES;
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      {order.map((side) => {
        const pts = armPoints(g, side);
        const hand = handCenter(g, side);
        const sleevePts = sleeve.length > 0 ? partialPolyline(pts, sleeve.length) : [];
        const cuffPts = sleeve.cuff && sleeve.length > 0.1 ? partialPolyline(pts, sleeve.length) : [];
        const cuffStart = sleeve.cuff && sleeve.length > 0.1 ? partialPolyline(pts, sleeve.length - 0.07) : [];
        return (
          <g key={side}>
            <polyline points={toPolyline(pts)} stroke={c.faceColor} strokeWidth={g.armW} />
            {sleevePts.length > 1 && <polyline points={toPolyline(sleevePts)} stroke={sleeve.color} strokeWidth={g.armW + 4} />}
            {cuffPts.length > 1 && (
              <line
                x1={cuffStart[cuffStart.length - 1].x}
                y1={cuffStart[cuffStart.length - 1].y}
                x2={cuffPts[cuffPts.length - 1].x}
                y2={cuffPts[cuffPts.length - 1].y}
                stroke={sleeve.cuff}
                strokeWidth={g.armW + 4}
              />
            )}
            {!(handsHidden && side !== g.holding) && <circle cx={hand.x} cy={hand.y} r={g.armW / 2 + 2} fill={c.faceColor} />}
          </g>
        );
      })}
    </g>
  );
}

export function TorsoSkin({ c, g }: P) {
  return <path d={torsoPath(g, Y.hem)} fill={c.faceColor} />;
}

export function Neck({ c }: { c: AvatarFullConfig }) {
  return (
    <g>
      <rect x={CX - 9} y={Y.neck} width={18} height={Y.shoulder - Y.neck + 8} fill={c.faceColor} />
      <ellipse cx={CX} cy={Y.head + 41} rx={10} ry={4} fill={shade(c.faceColor, -0.14)} />
    </g>
  );
}

export function GroundShadow() {
  return <ellipse cx={CX} cy={Y.ground} rx={72} ry={8} fill="#000000" opacity={0.12} />;
}
