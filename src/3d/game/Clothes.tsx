import type { ReactNode } from 'react';
import { isLight, shade } from '../../color';
import { SIDES, Y } from '../../geometry';
import { coversBottom } from '../../parts/Clothes';
import { ellipse, type P2, type P3, quad, type Ring, type Surface, torus } from '../geo';
import { H } from '../parts/Body3D';
import { Box, Dot, Patch, Solid, Stroke, Tube } from '../prims';
import { LEG, NECK_R, type P, topKind, torso } from './Body';
import { band, collar, creases, rounded, shell, type Shell, sweep } from './form';
import type { Kind } from './material';
import { bell, clamp, meshSdf, mix, type Sdf, smax, smin, smooth } from './sdf';

const S = Y.shoulder;
const t2 = (x: number, y: number): P2 => [x, H(y)];
const rect = (x1: number, y1: number, x2: number, y2: number): P2[] => [t2(x1, y1), t2(x2, y1), t2(x2, y2), t2(x1, y2)];
const TWO = [-1, 1] as const;

/** 2D height of a height above the ground, in the upper body, which stands on longer legs. */
const up = (y: number) => Y.ground - (y - LEG);

/** Opening that is closed below `from` and widens to `wide` (half angle) at the neck. */
const vee = (from: number, wide: number, power = 1, slit = 0) => (y: number) => slit + wide * clamp((y - H(from)) / (H(S - 5) - H(from))) ** power;

const Cloth = ({ s, color, kind = 'cloth' }: { s: Shell; color: string; kind?: Kind }) => <Solid geometry={s.geometry} color={color} kind={kind} />;

// ---------------------------------------------------------------- trimmings

/** Round neckband of a t-shirt or sweater. */
function Neckband({ color, kind = 'cloth', r = NECK_R + 3.6, thick = 2, y = S - 6.6 }: { color: string; kind?: Kind; r?: number; thick?: number; y?: number }) {
  return <Solid geometry={torus(r, thick)} position={[0, H(y), 0.9]} rotation={[Math.PI / 2 + 0.29, 0, 0]} scale={[1.03, 1.03, 1.2]} color={color} kind={kind} />;
}

function Buttons({ s, pts, r = 1.6, color, kind = 'plastic' }: { s: Surface; pts: P2[]; r?: number; color: string; kind?: Kind }) {
  return pts.map(([x, y]) => <Dot key={`${x}|${y}`} s={s} x={x} y={H(y)} rx={r} depth={r * 0.55} lift={0.25} color={color} kind={kind} />);
}

/** Line of stitching. */
const Seam = ({ s, pts, color, w = 0.9, lift = 0.05 }: { s: Surface; pts: P2[]; color: string; w?: number; lift?: number }) => <Stroke s={s} pts={pts} w={w} lift={lift} color={color} />;

function Pocket({ s, pts, color, flap }: { s: Surface; pts: P2[]; color: string; flap?: string }) {
  const [a, b] = pts;
  return (
    <>
      <Patch s={s} pts={dense(pts)} lift={0.9} rim={0.7} rings={5} color={color} />
      {flap && <Patch s={s} pts={dense([[a[0] - 0.6, a[1] + 0.8], [b[0] + 0.6, b[1] + 0.8], [b[0] + 0.6, b[1] - 3.6], [a[0] - 0.6, a[1] - 3.6]])} lift={1.6} rim={0.7} color={flap} />}
    </>
  );
}

/** More points on the straight sides of an outline, so it can follow a curved body. */
export function dense(pts: P2[], step = 4): P2[] {
  const out: P2[] = [];
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step));
    for (let k = 0; k < n; k++) out.push([mix(p[0], q[0], k / n), mix(p[1], q[1], k / n)]);
  });
  return out;
}

/** Turned-back front edges of a jacket, from the neck to the first button. */
function Lapels({ s, edge, bottom, color, kind }: { s: Shell; edge: (y: number) => number; bottom: number; color: string; kind?: Kind }) {
  const x = (y: number, out: number) => Math.sin(edge(H(y))) * s.at(H(y)).rx + out;
  return TWO.map((k) => {
    const side = (y: number, out: number): P2 => [k * x(y, out), H(y)];
    const pts = [side(S - 2, 0), side(S + 6, 0.2), side(S + 18, 0), side(S + 34, 0), side(bottom, -0.4), side(bottom - 14, 5), side(S + 32, 10.5), side(S + 21, 12.5), side(S + 19, 8.6), side(S + 14, 10), side(S + 4, 6)];
    return <Patch key={k} s={s.surface} pts={dense(pts, 3)} lift={1.7} rim={1.2} rings={6} color={color} kind={kind} />;
  });
}

export function Tie({ s, color, top, length, lift = 0.6 }: { s: Surface; color: string; top: number; length: number; lift?: number }) {
  return (
    <>
      <Patch s={s} lift={lift + 1.4} rim={1} rings={6} color={color} kind="satin" pts={dense([t2(-2.6, top + 6), t2(2.6, top + 6), t2(5.4, top + length - 6), t2(0, top + length), t2(-5.4, top + length - 6)])} />
      <Dot s={s} x={0} y={H(top + 3)} rx={3.6} ry={4.4} depth={2.4} lift={lift + 1} color={shade(color, -0.08)} kind="satin" />
    </>
  );
}

function star(cx: number, cy: number, r: number): P2[] {
  return Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const q = i % 2 ? r * 0.47 : r;
    return [cx + Math.cos(a) * q, cy + Math.sin(a) * q];
  });
}

// ---------------------------------------------------------------- tops

export function Top({ c, g }: P) {
  const color = c.topColor;
  const dark = shade(color, -0.18);
  const accent = c.topAccentColor;
  const kind = topKind(c);
  const { sh } = g;
  const skin = () => <Solid geometry={torso(c, g, { extra: 0, fold: 0 }).geometry} color={c.faceColor} kind="skin" />;
  const button = isLight(color) ? shade(color, -0.35) : shade(color, 0.45);

  /** Plain pullover with a neckband. */
  const pullover = (extra: ReactNode = null, opts: Parameters<typeof torso>[2] = {}) => {
    const s = torso(c, g, opts);
    return { s, body: <><Cloth s={s} color={color} kind={kind} />{extra}</> };
  };

  switch (c.topStyle) {
    case 'tank': {
      // Two broad straps with deep scoops at the neck and the arms.
      const body = torso(c, g, { extra: 0, fold: 0 });
      const cut = (a: number, y: number) => {
        const x = Math.abs(Math.sin(a)) * body.at(y).rx;
        const low = H(Math.cos(a) > 0 ? S + 21 : S + 9);
        const neck = 12.5 * Math.sqrt(clamp((y - low) / 14));
        const arm = mix(sh * 1.06, sh * 0.62, Math.sqrt(clamp((y - H(S + 33)) / 26)));
        return Math.max(y > low ? smooth(neck + 0.8, neck - 0.8, x) : 0, smooth(arm - 0.8, arm + 0.8, x));
      };
      const s = torso(c, g, { extra: 1.2, fold: 0.8, cut });
      return (
        <>
          {skin()}
          <Cloth s={s} color={color} />
        </>
      );
    }
    case 'vneck': {
      const gap = vee(S + 26, 1.0, 0.85);
      const s = torso(c, g, { gap, gapKey: 'vneck' });
      return (
        <>
          {skin()}
          <Cloth s={s} color={color} />
          <NeckEdge s={s} gap={gap} from={S + 26} color={dark} />
        </>
      );
    }
    case 'jersey': {
      const gap = vee(S + 17, 0.95, 0.85);
      const s = torso(c, g, { gap, gapKey: 'jersey' });
      return (
        <>
          {skin()}
          <Cloth s={s} color={color} kind="satin" />
          <NeckEdge s={s} gap={gap} from={S + 17} color={accent} />
          <Patch s={s.surface} lift={0.55} rim={0.2} color={accent} pts={dense([t2(-9.5, S + 32), t2(9.5, S + 32), t2(9.5, S + 38.5), t2(-9.5, S + 38.5)], 3)} />
          <Patch s={s.surface} lift={0.5} rim={0.2} color={accent} pts={dense([t2(2.8, S + 36), t2(9.5, S + 36), t2(2, S + 62), t2(-5, S + 62)], 3)} />
          <Solid geometry={band(s, H(Y.hem - 1), H(Y.hem - 6), 0.5)} color={accent} kind="satin" />
        </>
      );
    }
    case 'polo':
    case 'shirt': {
      const shirt = c.topStyle === 'shirt';
      const from = shirt ? S + 14 : S + 20;
      const gap = vee(from, 0.8, 1, shirt ? 0.012 : 0);
      const s = torso(c, g, { gap, gapKey: c.topStyle });
      const trim = shirt ? shade(color, 0.12) : accent;
      return (
        <>
          {skin()}
          <Cloth s={s} color={color} />
          <Solid geometry={collar(c.topStyle, { gap: 0.36, neck: NECK_R + 2.2, out: NECK_R + 9, y: H(S - 12), fall: 11, point: 7 })} color={trim} />
          {shirt ? (
            <>
              <Patch s={s.surface} lift={0.75} rim={0.5} color={shade(color, 0.05)} pts={dense(rect(-3, S + 15, 3, Y.hem - 0.5), 5)} rings={3} />
              <Buttons s={s.surface} color={button} pts={[0, 1, 2, 3, 4].map((i): P2 => [0, S + 20 + i * 18.5])} r={1.35} />
              <Pocket s={s.surface} pts={[t2(sh * 0.28, S + 27), t2(sh * 0.7, S + 27), t2(sh * 0.7, S + 39), t2(sh * 0.49, S + 43), t2(sh * 0.28, S + 39)]} color={shade(color, 0.05)} />
            </>
          ) : (
            <>
              <Patch s={s.surface} lift={0.75} rim={0.5} color={shade(color, 0.06)} pts={dense(rect(-3, S + 20, 3, S + 40), 3)} rings={3} />
              <Buttons s={s.surface} color={accent} pts={[[0, S + 25], [0, S + 33]]} r={1.35} />
            </>
          )}
        </>
      );
    }
    case 'striped': {
      const { s, body } = pullover();
      return (
        <>
          {body}
          {Array.from({ length: 9 }, (_, i) => S + 12 + i * 12.4)
            .filter((y) => y + 6 < Y.hem)
            .map((y) => (
              <Solid key={y} geometry={band(s, H(y + 5.6), H(y), 0.16)} color={accent} />
            ))}
          <Neckband color={dark} />
        </>
      );
    }
    case 'graphic': {
      const { s, body } = pullover();
      return (
        <>
          {body}
          <Patch s={s.surface} lift={0.35} rings={8} color={accent} pts={ellipse(0, H(S + 42), 14, 14, 36)} />
          <Patch s={s.surface} lift={0.9} rim={0.4} rings={6} color={color} pts={dense(star(0, H(S + 43), 10.5), 2)} />
          <Neckband color={dark} />
        </>
      );
    }
    case 'turtleneck': {
      const { body } = pullover(null, { extra: 1.4, cinch: 1.5 });
      const s = torso(c, g, { extra: 1.4, cinch: 1.5 });
      return (
        <>
          {body}
          <Solid geometry={band(s, H(Y.hem), H(Y.hem - 8), 0.7, 40)} color={dark} kind="knit" />
          <Solid geometry={shell('rollNeck', [{ y: H(S + 1), rx: 13.5, rz: 13 }, { y: H(S - 7), rx: 12.6, rz: 12.4 }, { y: H(S - 11), rx: 13.2, rz: 13 }, { y: H(S - 17), rx: 12, rz: 12 }], { rows: 20, seg: 128, relief: (a) => 0.3 * Math.cos(a * 32) }).geometry} color={shade(color, -0.06)} kind="knit" />
        </>
      );
    }
    case 'sweater': {
      const { s, body } = pullover(null, { extra: 3, cinch: 2.4 });
      return (
        <>
          {body}
          <Solid geometry={band(s, H(Y.hem), H(Y.hem - 10), 0.9, 40)} color={dark} kind="knit" />
          {[S + 34, S + 52].map((y) => (
            <Solid key={y} geometry={band(s, H(y + 4), H(y), 0.35)} color={dark} kind="knit" />
          ))}
          {Array.from({ length: 9 }, (_, i) => i - 4).map((i) => (
            <Dot key={i} s={s.surface} x={i * sh * 0.19} y={H(S + 45)} rx={2.4} ry={2.4} depth={0.8} color={accent} kind="knit" />
          ))}
          <Neckband color={dark} kind="knit" thick={2.7} r={NECK_R + 3.8} />
        </>
      );
    }
    case 'hoodie': {
      const { s, body } = pullover(null, { extra: 3.4, cinch: 2.8, fold: 1.25 });
      const f = s.surface;
      const strings = (k: 1 | -1): P3[] => [[k * 7.4, H(S + 3), f(k * 7, H(S + 4)) + 3.4], [k * 8.4, H(S + 14), f(k * 8, H(S + 14)) + 1.6], [k * 8.8, H(S + 38), f(k * 9, H(S + 38)) + 1.2]];
      return (
        <>
          {body}
          <Solid geometry={band(s, H(Y.hem), H(Y.hem - 9), 0.9, 40)} color={dark} />
          <Patch s={f} lift={2} rim={1.6} rings={6} color={shade(color, -0.05)} pts={dense([t2(-14, Y.hem - 42), t2(14, Y.hem - 42), t2(23, Y.hem - 22), t2(22, Y.hem - 10), t2(-22, Y.hem - 10), t2(-23, Y.hem - 22)], 3)} />
          <Hood color={color} />
          {TWO.map((k) => (
            <group key={k}>
              <Tube pts={strings(k)} r={0.9} color={accent} />
              <Tube pts={[strings(k)[2], [strings(k)[2][0], strings(k)[2][1] - 4, strings(k)[2][2]]]} r={1.25} color="#C9CDD3" kind="metal" />
            </group>
          ))}
        </>
      );
    }
    case 'cardigan':
    case 'jacket':
    case 'blazer':
    case 'suit':
    case 'labCoat':
      return <OpenTop c={c} g={g} />;
    case 'dress': {
      const waist = Y.waist - 10;
      const gap = vee(S + 20, 1.05, 0.6);
      const bodice = torso(c, g, { hem: Y.waist - 8, extra: 1.4, fold: 0.5, gap, gapKey: 'dress' });
      return (
        <>
          {skin()}
          <Cloth s={bodice} color={color} />
          <NeckEdge s={bodice} gap={gap} from={S + 20} color={dark} />
          <Skirt g={g} color={color} bottom={up(76)} flare={18} waist={waist} pleats={11} kind="cloth" />
          <Solid geometry={band(bodice, H(waist + 5), H(waist - 2), 1.6)} color={accent} kind="satin" />
        </>
      );
    }
    case 'overalls': {
      const s = torso(c, g, { hem: Y.hem, extra: 1.2 });
      const f = s.surface;
      const wide = g.wh * 0.72;
      return (
        <>
          <Cloth s={s} color={accent} />
          <Neckband color={shade(accent, -0.15)} />
          <Solid geometry={band(s, H(Y.hem), H(Y.waist - 14), 1.7)} color={color} kind="denim" />
          <Patch s={f} lift={2} rim={1.2} rings={7} color={color} kind="denim" pts={dense([t2(-wide * 0.82, S + 34), t2(wide * 0.82, S + 34), t2(wide * 1.08, Y.waist - 12), t2(-wide * 1.08, Y.waist - 12)], 4)} />
          <Pocket s={(x, y) => f(x, y) + 1.9} pts={[t2(-9, S + 48), t2(9, S + 48), t2(9, S + 61), t2(0, S + 65), t2(-9, S + 61)]} color={shade(color, -0.06)} />
          {TWO.map((k) => (
            <group key={k}>
              <Patch s={f} lift={1.7} rim={1} rings={4} color={color} kind="denim" pts={dense([t2(k * wide * 0.5, S + 38), t2(k * wide * 0.82, S + 38), t2(k * (sh * 0.62), S + 8), t2(k * (sh * 0.5), S - 1), t2(k * (sh * 0.36), S + 1), t2(k * (sh * 0.42), S + 12)], 3)} />
              <Dot s={f} x={k * wide * 0.66} y={H(S + 38)} rx={2.6} depth={1.3} lift={2.4} color="#D9A441" kind="metal" />
            </group>
          ))}
        </>
      );
    }
    default:
      return (
        <>
          {pullover().body}
          <Neckband color={dark} />
        </>
      );
  }
}

/** Band along the edge of a neckline. */
function NeckEdge({ s, gap, from, color }: { s: Shell; gap: (y: number) => number; from: number; color: string }) {
  const at = (a: number, y: number): P3 => {
    const q = s.at(y);
    const d = s.push(a, y) - 0.1;
    return [q.x + (q.rx + d) * Math.sin(a), y, q.z + (q.rz + d) * Math.cos(a)];
  };
  const y0 = H(from);
  const y1 = H(S - 5.5);
  const side = (k: 1 | -1) => Array.from({ length: 9 }, (_, i) => mix(y0, y1, (i / 8) ** 1.4)).map((y) => at(k * gap(y), y));
  const back = Array.from({ length: 9 }, (_, i) => {
    const a = gap(y1) + ((Math.PI * 2 - 2 * gap(y1)) * (i + 1)) / 10;
    return at(a > Math.PI ? a - Math.PI * 2 : a, y1);
  });
  return <Tube closed pts={[...side(1), ...back, ...side(-1).reverse().slice(0, -1)]} r={1.15} color={color} />;
}

/** The hood of a hoodie, lying around the neck and on the back. */
function Hood({ color }: { color: string }) {
  const y = H(S - 6);
  const ring = Array.from({ length: 17 }, (_, i): P3 => {
    const a = 0.2 + ((Math.PI * 2 - 0.4) * i) / 16;
    const back = (1 - Math.cos(a)) / 2;
    return [Math.sin(a) * 17, y - 8 * (1 - back) ** 1.4 + 5 * back, Math.cos(a) * 16 - 1 - 3 * back];
  });
  return (
    <>
      <Solid geometry={sweep('hood', ring, { r: rounded((t) => 4.8 + 3.4 * Math.sin(Math.PI * t) ** 2, 0.05, 0.05), flat: 0.9, relief: (a, t) => 0.4 * Math.sin(t * 38 + a), rows: 70, seg: 20 })} color={color} />
      <Solid geometry={sweep('hoodBack', [[0, y + 6, -17], [0, y - 8, -25], [0, y - 28, -23]], { r: rounded((t) => mix(17, 6, t), 0.25, 0.3), flat: 0.36, rows: 24, seg: 24 })} color={color} />
    </>
  );
}

type Style = P['c']['topStyle'];

/** How far each jacket or coat stands open, as a half angle by height. */
function opening(style: Style): { closed: (y: number) => number; gap: (y: number) => number; bottom: number } {
  if (style === 'cardigan') {
    const gap = vee(S + 40, 0.62, 0.8, 0.012);
    return { closed: gap, gap, bottom: S + 40 };
  }
  if (style === 'jacket') {
    const gap = (y: number) => mix(0.2, 0.62, smooth(H(Y.hem), H(S), y));
    return { closed: gap, gap, bottom: Y.hem };
  }
  const coat = style === 'labCoat';
  const bottom = coat ? S + 56 : S + 60;
  const closed = vee(bottom, 0.8, 0.82, 0.012);
  // Below the button the fronts part again.
  const gap = (y: number) => closed(y) + (y < H(Y.waist - 8) ? (coat ? 0.09 : 0.16) * clamp((H(Y.waist - 8) - y) / (coat ? 90 : 22)) ** 1.2 : 0);
  return { closed, gap, bottom };
}

/** Shirt and outer layer of a jacket or coat. */
function openLayers(c: P['c'], g: P['g']): { under: Shell; outer: Shell } {
  const style = c.topStyle;
  const { gap } = opening(style);
  const card = style === 'cardigan';
  if (card || style === 'jacket') {
    return { under: torso(c, g, { extra: 0.8, fold: 0.4 }), outer: torso(c, g, { extra: card ? 2.6 : 3.4, cinch: card ? 1.6 : 2.6, gap, gapKey: style, fold: card ? 1 : 1.3, top: S - 5 }) };
  }
  const coat = style === 'labCoat';
  return { under: torso(c, g, { extra: 0.8, fold: 0.3 }), outer: torso(c, g, { hem: coat ? up(74) : Y.hem + 6, extra: coat ? 3.4 : 2.8, gap, gapKey: style, fold: 0.7, flare: coat ? 4 : 0, top: S - 5 }) };
}

const LAYERED: Style[] = ['cardigan', 'jacket', 'blazer', 'suit', 'labCoat'];
/** Cloth thickness of the closed tops that are not the usual one. */
const THICK: Partial<Record<Style, number>> = { sweater: 3, hoodie: 3.4 };

const outers = new Map<string, Surface>();
/** Front of whatever is worn on the chest, for accessories to lie on. */
export function outerSurface(c: P['c'], g: P['g']): Surface {
  const key = [c.topStyle, c.sex, g.sh, g.wh, g.hh, g.belly].join('|');
  let s = outers.get(key);
  if (!s) {
    if (LAYERED.includes(c.topStyle)) {
      const { under, outer } = openLayers(c, g);
      const { gap } = opening(c.topStyle);
      s = (x, y) => (Math.abs(x) < Math.sin(gap(y)) * outer.at(y).rx ? under.surface(x, y) : outer.surface(x, y) + (y > H(S + 50) ? 1.4 : 0));
    } else s = torso(c, g, { extra: THICK[c.topStyle] ?? 1.6 }).surface;
    outers.set(key, s);
  }
  return s;
}

/** Jackets and coats: an outer layer cut open over a shirt. */
function OpenTop({ c, g }: P) {
  const color = c.topColor;
  const dark = shade(color, -0.18);
  const accent = c.topAccentColor;
  const style = c.topStyle;
  const kind = topKind(c);
  const button = isLight(color) ? shade(color, -0.45) : shade(color, 0.35);
  const { under, outer: s } = openLayers(c, g);
  const { closed: edgeAt, gap, bottom: closing } = opening(style);

  if (style === 'cardigan' || style === 'jacket') {
    const card = style === 'cardigan';
    const inner = card ? accent : isLight(color) ? '#374151' : '#F3F4F6';
    const edge = (k: 1 | -1, lift = 0): P3[] =>
      Array.from({ length: 14 }, (_, i) => {
        const y = mix(H(Y.hem - 0.5), H(S - 4), i / 13);
        const q = s.at(y);
        const a = k * gap(y);
        const d = s.push(a, y) + lift;
        return [q.x + (q.rx + d) * Math.sin(a), y, q.z + (q.rz + d) * Math.cos(a)];
      });
    return (
      <>
        <Cloth s={under} color={inner} />
        <Neckband color={shade(inner, -0.1)} />
        <Cloth s={s} color={color} kind={kind} />
        <Solid geometry={band(s, H(Y.hem), H(Y.hem - 9), 0.9, 40, card ? 0.03 : 0.2)} color={dark} kind="knit" />
        {card ? (
          <>
            {TWO.map((k) => (
              <Tube key={k} pts={edge(k)} r={1.7} color={dark} kind="knit" />
            ))}
            <Buttons s={(x, y) => s.surface(x, y) + 1.4} color={button} pts={[0, 1, 2, 3].map((i): P2 => [0, S + 46 + i * 15])} r={1.9} />
            <Pocket s={s.surface} color={shade(color, -0.05)} pts={rect(g.wh * 0.36, Y.waist - 30, g.wh * 0.86, Y.waist - 14)} />
          </>
        ) : (
          <>
            {TWO.map((k) => (
              <Tube key={k} pts={edge(k)} r={0.9} color="#C9CDD3" kind="metal" />
            ))}
            <Solid geometry={shell('bomberNeck', [{ y: H(S + 1), rx: 16, rz: 15.5 }, { y: H(S - 5), rx: 14.4, rz: 14 }, { y: H(S - 10), rx: 14.6, rz: 14.2 }], { rows: 10, seg: 120, gap: () => 0.55, relief: (a) => 0.3 * Math.cos(a * 30) }).geometry} color={dark} kind="knit" />
            {TWO.map((k) => (
              <Seam key={k} s={s.surface} w={1.5} color={dark} pts={[t2(k * g.wh * 0.62, Y.waist - 34), t2(k * g.wh * 0.8, Y.waist - 16)]} />
            ))}
          </>
        )}
      </>
    );
  }

  const coat = style === 'labCoat';
  const shirt = style === 'suit' ? '#FFFFFF' : accent;
  const lapel = shade(color, isLight(color) ? -0.1 : 0.1);
  const f = s.surface;
  return (
    <>
      <Cloth s={under} color={shirt} />
      <Solid geometry={collar(`under${style}`, { gap: 0.34, neck: NECK_R + 2, out: NECK_R + 8, y: H(S - 12), fall: 10, point: 7 })} color={shirt} />
      {style === 'suit' && c.accessoryStyle !== 'tie' && c.accessoryStyle !== 'bowtie' && <Tie s={under.surface} color={accent} top={S + 1} length={58} />}
      {style !== 'suit' && <Buttons s={under.surface} color={shade(shirt, -0.25)} pts={[[0, S + 20], [0, S + 34]]} r={1.2} />}
      <Cloth s={s} color={color} kind={kind} />
      <Lapels s={s} edge={edgeAt} bottom={closing} color={lapel} kind={style === 'suit' ? 'satin' : 'cloth'} />
      <Solid geometry={sweep(`lapelBack|${g.sh}`, Array.from({ length: 13 }, (_, i): P3 => {
        const a = 0.95 + ((Math.PI * 2 - 1.9) * i) / 12;
        return [Math.sin(a) * 15.5, H(S - 3) + 2.5 * -Math.cos(a), Math.cos(a) * 14.5 - 0.5];
      }), { r: rounded(() => 4.4, 0.06, 0.06), flat: 0.4, up: (p) => p.clone().setY(9).normalize(), rows: 40, seg: 14 })} color={lapel} kind={style === 'suit' ? 'satin' : 'cloth'} />
      <Buttons s={f} color={button} r={2} pts={coat ? [[2, closing + 4], [2, closing + 22], [2, closing + 40]] : [[2, closing + 5], [2, closing + 20]]} />
      {TWO.map((k) => {
        const x = (t: number) => k * g.wh * t;
        const y = coat ? Y.waist + 10 : Y.waist - 14;
        return coat ? (
          <Pocket key={k} s={f} color={shade(color, -0.03)} pts={[t2(x(0.3), y), t2(x(0.88), y), t2(x(0.88), y + 22), t2(x(0.3), y + 22)]} flap={shade(color, -0.06)} />
        ) : (
          <Patch key={k} s={f} lift={1} rim={0.7} color={lapel} pts={dense([t2(x(0.42), y), t2(x(0.92), y - 1), t2(x(0.92), y + 4.4), t2(x(0.42), y + 5.4)], 3)} />
        );
      })}
      {coat && <Pocket s={f} color={shade(color, -0.03)} pts={rect(g.sh * 0.42, S + 34, g.sh * 0.76, S + 46)} />}
      {coat && <Tube pts={[[g.sh * 0.56, H(S + 30), f(g.sh * 0.56, H(S + 30)) + 1.3], [g.sh * 0.56, H(S + 38), f(g.sh * 0.56, H(S + 38)) + 1.3]]} r={0.8} color="#2563EB" kind="plastic" />}
      {style === 'suit' && <Patch s={f} lift={1.2} rim={0.8} color="#FFFFFF" pts={[t2(g.sh * 0.47, S + 35), t2(g.sh * 0.49, S + 30), t2(g.sh * 0.56, S + 32), t2(g.sh * 0.62, S + 28.5), t2(g.sh * 0.7, S + 34)]} />}
      {!coat && <Patch s={f} lift={0.9} rim={0.6} color={lapel} pts={dense([t2(g.sh * 0.44, S + 35), t2(g.sh * 0.74, S + 33.5), t2(g.sh * 0.74, S + 36.5), t2(g.sh * 0.44, S + 38)], 3)} />}
    </>
  );
}

// ---------------------------------------------------------------- skirts and trousers

function Skirt({ g, color, bottom, flare, waist, pleats, kind }: { g: P['g']; color: string; bottom: number; flare: number; /** 2D height of the waistband; without one the top of the skirt is hidden under a shirt. */ waist?: number; pleats: number; kind: Kind }) {
  const r = (y: number, rx: number, k = 0.62): Ring => ({ y: H(y), rx, rz: rx * k });
  const hips = Math.max(g.hh, g.wh);
  const top = waist ?? Y.hem - 10;
  const drop = bottom - top;
  const rings = waist
    ? [r(bottom, hips + flare, 0.74), r(top + drop * 0.45, hips + 3 + flare * 0.45, 0.72), r(top + 16, hips + 2.5, 0.66), r(top, g.wh + 2.4, 0.62)]
    : [r(bottom, hips + flare, 0.74), r(top + drop * 0.5, hips + 2 + flare * 0.5, 0.72), r(Y.hem + 4, hips + 1.5, 0.64), r(Y.hem - 2, hips - 2, 0.55), r(top, hips - 9, 0.4)];
  const long = drop > 100;
  const s = shell(`skirt2|${g.hh}|${g.wh}|${bottom}|${flare}|${waist}|${pleats}|${g.belly}`, rings, {
    rows: 60,
    seg: 168,
    relief: (a, y) => {
      const t = clamp((H(waist ?? Y.hem) - y) / (H(waist ?? Y.hem) - H(bottom)));
      return (long ? 2 : 2.4) * smooth(0.02, 0.85, t) * (Math.sin(a * pleats + 0.6 * Math.sin(a * 2 + t * 2)) + 0.35 * Math.sin(a * pleats * 2 + 1)) + g.belly * 0.5 * Math.max(0, Math.cos(a)) * (1 - t);
    },
  });
  return (
    <>
      <Solid geometry={s.geometry} color={color} kind={kind} />
      {waist && <Solid geometry={band(s, H(waist + 5), H(waist), 0.7)} color={shade(color, -0.14)} kind={kind} />}
    </>
  );
}

/** One leg from hip to ankle, in heights above the ground. */
export function legLine(g: P['g'], k: number): P3[] {
  const x = g.hh * 0.5;
  return [[k * x * 0.96, 142, 0], [k * x, 112, 1], [k * (x + 0.6), 80, 1.6], [k * (x + 1.2), 48, -0.6], [k * (x + 1.6), 14, -1.5]];
}

const LEG_TOP = 142;
const LEG_LOW = 14;
/** Radius of a bare leg at a height. */
const calf = (g: P['g'], y: number) => {
  const w = g.hh * 0.5;
  return mix(w * 0.36 + 1, w * 0.97, smooth(26, 138, y)) + w * 0.13 * bell(y, 58, 15) - w * 0.03 * bell(y, 80, 8);
};

export function Legs({ c, g }: P) {
  return SIDES.map((side, i) => <Solid key={side} geometry={sweep(`leg|${g.hh}|${i}`, legLine(g, i ? 1 : -1), { r: (t) => calf(g, mix(LEG_TOP, LEG_LOW, t)) })} color={c.faceColor} kind="skin" />);
}

interface Cut {
  /** Width at the thigh, knee and ankle, relative to the thigh. */
  fit: [number, number, number];
  /** Height of the hem. */
  hem: number;
  crease: number;
}

const CUTS: Record<string, Cut> = {
  pants: { fit: [1.02, 0.84, 0.76], hem: 18, crease: 0.8 },
  jeans: { fit: [1.02, 0.82, 0.74], hem: 21, crease: 1 },
  ripped: { fit: [1.02, 0.82, 0.74], hem: 21, crease: 1 },
  cargo: { fit: [1.04, 0.92, 0.84], hem: 18, crease: 1 },
  joggers: { fit: [1.04, 0.9, 0.7], hem: 23, crease: 1.2 },
  leggings: { fit: [0.99, 0.7, 0.5], hem: 20, crease: 0.12 },
  shorts: { fit: [1.05, 1.06, 1.1], hem: 86, crease: 0.5 },
};

export function Bottom({ c, g }: P) {
  if (coversBottom(c)) return c.topStyle === 'overalls' ? <Trousers c={c} g={g} style="jeans" color={c.topColor} /> : null;
  const style = c.bottomStyle;
  if (style === 'skirt' || style === 'longSkirt') {
    const short = style === 'skirt';
    const flare = c.topStyle === 'labCoat' ? 2 : short ? 15 : 17;
    return (
      <group position={[0, LEG, 0]}>
        <Skirt g={g} color={c.bottomColor} bottom={short ? up(88) : up(32)} flare={flare} pleats={short ? 14 : 9} kind="cloth" />
      </group>
    );
  }
  return <Trousers c={c} g={g} style={style} color={c.bottomColor} />;
}

const fronts = new Map<string, Surface>();
function seatFront(key: string, form: Sdf): Surface {
  let s = fronts.get(key);
  if (!s) {
    s = (x, y) => {
      let z = 40;
      for (let i = 0; i < 40 && z > 0; i++) {
        const d = form(x, y, z);
        if (d < 0.05) break;
        z -= Math.max(0.1, d * 0.7);
      }
      return Math.max(0, z);
    };
    fronts.set(key, s);
  }
  return s;
}

function Trousers({ c, g, style, color }: P & { style: string; color: string }) {
  const cut = CUTS[style] ?? CUTS.pants;
  const denim = style === 'jeans' || style === 'ripped' || c.topStyle === 'overalls';
  const kind: Kind = denim ? 'denim' : style === 'leggings' ? 'satin' : 'cloth';
  const dark = shade(color, -0.2);
  const stitch = denim ? '#D9A55B' : dark;
  const w = g.hh * 0.5;
  const width = (y: number) => {
    const [thigh, knee, ankle] = cut.fit;
    return y > 80 ? mix(w * knee, w * thigh, smooth(80, 138, y)) : mix(w * ankle, w * knee, smooth(20, 80, y));
  };
  const y = (t: number) => mix(LEG_TOP, cut.hem, t);
  const long = style !== 'shorts';
  const radius = (h: number) => Math.max(calf(g, h) + 0.8, width(h) + 0.9);
  /** How strong the folds at the knees, on the shoes and at the hips are at a height. */
  const fades = (h: number) => [bell(h, 79, 16), bell(h, cut.hem + 10, 15), bell(h, 120, 15)];
  /** Folds around one height; nothing is worked out where they have died away. */
  const folds = (fade: number, a: number, h: number, size: number, slant: number, seed: number) => (fade < 0.002 ? 0 : fade * creases(a, h, size, slant, seed));
  const relief = (a: number, h: number, k: number, [knees, shoe, lap]: number[]) => {
    const knee = long ? folds(knees, a, h, 9, 1.2 * k, 21 + k) * 1.3 : 0;
    // Cloth piles up on the shoe.
    const stack = long ? folds(shoe, a, h, 9, 0.8 * k, 31 + k) * 1.3 : 0;
    const hip = folds(lap, a, h, 10, -2.4 * k, 41 + k) * 1.1;
    return cut.crease * (knee + stack + hip) + (long ? 0 : 0.7 * Math.sin(a * 5) * smooth(110, 86, h));
  };
  const line = (k: number): P3[] => {
    const pts = legLine(g, k);
    const at = (h: number): P3 => {
      let i = 0;
      while (i < pts.length - 2 && h < pts[i + 1][1]) i++;
      const t = clamp((pts[i][1] - h) / (pts[i][1] - pts[i + 1][1]));
      return [mix(pts[i][0], pts[i + 1][0], t), h, mix(pts[i][2], pts[i + 1][2], t)];
    };
    return [0, 0.25, 0.5, 0.75, 1].map((t) => at(y(t)));
  };
  const hips = g.hh;
  const crotch = H(Y.crotch) + LEG;
  const deep = Math.max(15.5, hips * 0.56);
  const pelvis = shell(`pelvis2|${g.hh}|${g.wh}|${g.belly}|${style}`, [
    { y: crotch - 9, rx: hips * 0.66, rz: deep * 0.7 },
    { y: crotch - 1, rx: hips * 0.97, rz: deep * 0.93 },
    { y: crotch + 14, rx: hips + 1.1, rz: deep + 0.6 },
    { y: crotch + 23, rx: hips - 3, rz: deep - 5 + g.belly * 0.15, z: g.belly * 0.15 },
    { y: crotch + 34, rx: Math.min(hips, g.wh) - 7, rz: Math.max(15.5, g.wh * 0.56) - 8 + g.belly * 0.3, z: g.belly * 0.3 },
  ]);
  const front = pelvis.surface;
  const middle = legLine(g, 1);
  /** Centre of the right leg at a height. */
  const centre = (h: number) => {
    let i = 0;
    while (i < middle.length - 2 && h < middle[i + 1][1]) i++;
    const t = clamp((middle[i][1] - h) / (middle[i][1] - middle[i + 1][1]));
    return [mix(middle[i][0], middle[i + 1][0], t), mix(middle[i][2], middle[i + 1][2], t)];
  };
  /** Everything that depends on the height alone; the points of a mesh share few heights. */
  const levels = new Map<number, { cx: number; cz: number; r: number; hip: Required<Ring>; fade: number[] }>();
  const level = (h: number) => {
    let l = levels.get(h);
    if (!l) {
      const [cx, cz] = centre(h);
      l = { cx, cz, r: radius(h), hip: pelvis.at(h), fade: fades(h) };
      if (levels.size > 500) levels.clear();
      levels.set(h, l);
    }
    return l;
  };
  const seat: Sdf = (x, h, z) => {
    const k = x < 0 ? -1 : 1;
    const { cx, cz, r, hip: q, fade } = level(h);
    const lx = Math.abs(x) - cx;
    const lz = z - cz;
    let leg = Math.hypot(lx, lz) - r;
    if (Math.abs(leg) < 5) leg -= relief(Math.atan2(lx * k, lz), h, k, fade);
    const hip = smax((Math.hypot(x / q.rx, (z - q.z) / q.rz) - 1) * Math.min(q.rx, q.rz), crotch - 2 - h, 6);
    // Both legs meet in a soft crotch.
    const other = Math.hypot(Math.abs(x) + cx, lz) - r;
    const legs = smin(leg, other, 2.2);
    return smax(smax(smin(legs, hip, 7), h - (crotch + (c.topStyle === 'overalls' ? 32 : 26)), 1), cut.hem - h, 1.2);
  };
  const end = (k: number) => line(k)[4];
  /** Front of the cloth itself, folds included. */
  const legFront = seatFront(`${g.hh}|${g.wh}|${g.belly}|${style}|${c.topStyle === 'overalls'}`, seat);
  return (
    <>
      <Solid geometry={meshSdf(`trousers|${g.hh}|${g.wh}|${g.belly}|${style}|${c.topStyle === 'overalls'}`, seat, [-hips - 9, cut.hem - 3, -25 - g.belly * 0.4], [hips + 9, crotch + 35, 25 + g.belly], 1.35)} color={color} kind={kind} />
      {TWO.map((k) => {
        const e = end(k);
        const cuffR = radius(cut.hem);
        const outer = (h: number): P3 => [k * (w + radius(h)) + k * 0.8, h, 0.8];
        return (
          <group key={k}>
            {denim && <Solid geometry={sweep(`turnup|${g.hh}|${k}`, [[e[0], cut.hem - 1.5, e[2]], [e[0], cut.hem + 3, e[2]], [e[0], cut.hem + 7.5, e[2]]], { r: rounded(() => cuffR + 1.8, 0.2, 0.2), rows: 14, seg: 36 })} color={shade(color, 0.32)} kind="denim" />}
            {style === 'joggers' && <Solid geometry={sweep(`jogcuff|${g.hh}|${k}`, [[e[0], cut.hem - 4, e[2]], [e[0], cut.hem + 1, e[2]], [e[0], cut.hem + 6, e[2]]], { r: rounded(() => cuffR - 0.4, 0.2, 0.2), relief: (a) => 0.25 * Math.cos(a * 18), rows: 12, seg: 72 })} color={dark} kind="knit" />}
            {style === 'joggers' && <Tube pts={[outer(120), outer(84), outer(50), outer(30)]} r={1.1} color="#F3F4F6" />}
            {style === 'leggings' && <Tube pts={[outer(118), outer(84), outer(50), outer(26)].map(([a, b, d]): P3 => [a - k * 1.6, b, d])} r={1} color={shade(color, 0.4)} kind="satin" />}
            {style === 'shorts' && <Solid geometry={sweep(`shorthem|${g.hh}|${k}`, [[e[0], cut.hem - 0.5, e[2]], [e[0], cut.hem + 1.5, e[2]], [e[0], cut.hem + 4, e[2]]], { r: rounded(() => cuffR + 0.9, 0.2, 0.2), rows: 10, seg: 36 })} color={dark} />}
            {style === 'cargo' && (
              <>
                <Box at={[k * (w + radius(88) + 0.5), 88, 0]} size={[5, 25, 17]} color={shade(color, -0.06)} />
                <Box at={[k * (w + radius(88) + 1.1), 98, 0]} size={[6, 7, 18.4]} color={dark} />
              </>
            )}
            {style === 'ripped' && (
              <>
                {([[80, 6.2, 3.4, 0], [104, 4.6, 2.3, 2]] as const).map(([h, rx, ry, dx]) => (
                  <group key={h}>
                    <Patch s={legFront} lift={0.5} rings={6} color={c.faceColor} kind="skin" pts={ellipse(k * w + dx, h, rx, ry, 18).map(([a, b], i): P2 => [a, b + (i % 2 ? 0.7 : -0.3)])} />
                    {[-1, 0, 1].map((i) => (
                      <Stroke key={i} s={legFront} w={0.7} lift={0.8} color="#EEF2F7" pts={[[k * w + dx - rx, h + i * ry * 0.5], [k * w + dx, h + i * ry * 0.5 - 0.6], [k * w + dx + rx, h + i * ry * 0.5]]} />
                    ))}
                  </group>
                ))}
              </>
            )}
            {style !== 'leggings' && <Seam s={front} color={stitch} w={denim ? 0.8 : 1.1} pts={quad([k * hips * 0.52, crotch + 36], [k * hips * 0.6, crotch + 22], [k * hips * 0.94, crotch + 18], 8)} />}
          </group>
        );
      })}
      {style !== 'leggings' && <Seam s={front} color={stitch} w={0.8} pts={[[0, crotch + 36], [0, crotch + 14], [0, crotch + 2]]} />}
    </>
  );
}
