import { useEffect, useMemo } from 'react';
import { type BufferGeometry, Quaternion, Vector3 } from 'three';
import {
  bandGeometry,
  disposeGeometry,
  hullOf,
  limb,
  type P2,
  type P3,
  patchGeometry,
  type Surface,
  surfaceNormal,
  tubeGeometry,
  unitBox,
  unitCone,
  unitCylinder,
  unitSphere,
} from './geo';
import type { Kind } from './game/material';
import { INK, materialFor, outlineMaterial, useLook } from './look';

const UP = new Vector3(0, 1, 0);
const FRONT = new Vector3(0, 0, 1);

interface Placed {
  position?: P3;
  rotation?: P3;
  scale?: P3 | number;
  quaternion?: Quaternion;
}

export interface SolidProps extends Placed {
  geometry: BufferGeometry;
  color: string;
  opacity?: number;
  /** Draw an ink outline in the comic look. Default `true`. */
  outline?: boolean;
  /** Ignore the lights. */
  flat?: boolean;
  /** What it is made of, for the game look. Default `cloth`. */
  kind?: Kind;
}

/** A coloured mesh, drawn for the current look. */
export function Solid({ geometry, color, opacity = 1, outline = true, flat = false, kind, ...placed }: SolidProps) {
  const { look } = useLook();
  // Leave out unset placement props so they keep their defaults.
  const set = Object.fromEntries(Object.entries(placed).filter(([, v]) => v !== undefined));
  const shadows = look === 'game' && !flat && opacity >= 1;
  return (
    <mesh geometry={geometry} material={materialFor(look, color, opacity, flat, kind, geometry.hasAttribute('color'))} castShadow={shadows} receiveShadow={shadows} dispose={null} {...set}>
      {look === 'comic' && outline && opacity >= 1 && <mesh geometry={hullOf(geometry)} material={outlineMaterial()} dispose={null} />}
    </mesh>
  );
}

export type Paint = Pick<SolidProps, 'color' | 'opacity' | 'outline' | 'flat' | 'kind'>;

/** Sphere or ellipsoid. */
export function Ball({ at, r, rot, ...paint }: { at: P3; r: number | P3; rot?: P3 } & Paint) {
  return <Solid geometry={unitSphere()} position={at} scale={r} rotation={rot} {...paint} />;
}

export function Box({ at, size, rot, ...paint }: { at: P3; size: P3; rot?: P3 } & Paint) {
  return <Solid geometry={unitBox()} position={at} scale={size} rotation={rot} {...paint} />;
}

/** Upright cylinder centred on `at`. */
export function Cyl({ at, r, h, rot, ...paint }: { at: P3; r: number; h: number; rot?: P3 } & Paint) {
  return <Solid geometry={unitCylinder()} position={at} scale={[r, h, r]} rotation={rot} {...paint} />;
}

const towards = (dir: P3) => new Quaternion().setFromUnitVectors(UP, new Vector3(...dir).normalize());

/** Cone whose base centre is at `at`, pointing along `dir`. */
export function Cone({ at, r, h, dir = [0, 1, 0], ...paint }: { at: P3; r: number; h: number; dir?: P3 } & Paint) {
  const key = dir.join();
  // biome-ignore lint/correctness/useExhaustiveDependencies: `dir` is compared by value through `key`.
  const [q, centre] = useMemo(() => {
    const d = new Vector3(...dir).normalize();
    return [towards(dir), [at[0] + (d.x * h) / 2, at[1] + (d.y * h) / 2, at[2] + (d.z * h) / 2] as P3];
  }, [key, at[0], at[1], at[2], h]);
  return <Solid geometry={unitCone()} position={centre} scale={[r, h, r]} quaternion={q} {...paint} />;
}

/** Round-ended limb from `a` (radius `ra`) to `b` (radius `rb`). */
export function Limb({ a, b, ra, rb = ra, ...paint }: { a: P3; b: P3; ra: number; rb?: number } & Paint) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const key = `${a.join()}|${b.join()}`;
  // biome-ignore lint/correctness/useExhaustiveDependencies: the points are compared by value through `key`.
  const q = useMemo(() => towards(len > 0.001 ? [b[0] - a[0], b[1] - a[1], b[2] - a[2]] : [0, 1, 0]), [key]);
  return <Solid geometry={limb(len, ra, rb)} position={a} quaternion={q} {...paint} />;
}

/** Geometry built for one avatar; freed when it changes or the avatar goes away. */
export function useOwned(make: () => BufferGeometry, key: string, surface?: Surface): BufferGeometry {
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` describes everything `make` reads.
  const g = useMemo(make, [key, surface]);
  useEffect(() => () => disposeGeometry(g), [g]);
  return g;
}

/** Round tube through 3D points, with rounded ends. */
export function Tube({ pts, r, closed = false, ...paint }: { pts: P3[]; r: number; closed?: boolean } & Paint) {
  const g = useOwned(() => tubeGeometry(pts, r, closed), `${JSON.stringify(pts)}|${r}|${closed}`);
  return (
    <>
      <Solid geometry={g} {...paint} />
      {!closed && <Ball at={pts[0]} r={r} {...paint} />}
      {!closed && <Ball at={pts[pts.length - 1]} r={r} {...paint} />}
    </>
  );
}

interface OnSurface {
  s: Surface;
  /** Distance above the surface. */
  lift?: number;
}

/**
 * A drawn line lying on a surface. With `ink` it turns into a black pen line in the comic look.
 */
export function Stroke({ s, pts, w, lift = 0.4, color, ink = false, closed = false, opacity, kind }: OnSurface & { pts: P2[]; w: number; color: string; ink?: boolean; closed?: boolean; opacity?: number; kind?: Kind }) {
  const { look } = useLook();
  const comic = look === 'comic';
  const r = (w / 2) * (comic ? 1.25 : 1);
  const g = useOwned(() => tubeGeometry(pts.map(([x, y]) => [x, y, s(x, y) + lift] as P3), r, closed), `${JSON.stringify(pts)}|${r}|${lift}|${closed}`, s);
  const paint: Paint = { color: comic && ink ? INK : color, outline: false, flat: comic && ink, opacity, kind };
  const end = (p: P2): P3 => [p[0], p[1], s(p[0], p[1]) + lift];
  return (
    <>
      <Solid geometry={g} {...paint} />
      {!closed && <Ball at={end(pts[0])} r={r} {...paint} />}
      {!closed && <Ball at={end(pts[pts.length - 1])} r={r} {...paint} />}
    </>
  );
}

/** A filled shape lying on a surface. */
export function Patch({ s, pts, lift = 0.4, color, opacity, flat, kind, rim = 0, rings = 4 }: OnSurface & { pts: P2[]; color: string; opacity?: number; flat?: boolean; kind?: Kind; rim?: number; rings?: number }) {
  const g = useOwned(() => patchGeometry(s, pts, lift, rings, rim), `${JSON.stringify(pts)}|${lift}|${rings}|${rim}`, s);
  return <Solid geometry={g} color={color} opacity={opacity} flat={flat} kind={kind} outline={false} />;
}

/** A strip between two lines lying on a surface. */
export function Band({ s, outer, inner, lift = 0.4, color, opacity, kind }: OnSurface & { outer: P2[]; inner: P2[]; color: string; opacity?: number; kind?: Kind }) {
  const g = useOwned(() => bandGeometry(s, outer, inner, lift), `${JSON.stringify([outer, inner])}|${lift}`, s);
  return <Solid geometry={g} color={color} opacity={opacity} kind={kind} outline={false} />;
}

/** A flattened ball sitting on a surface, facing outwards. */
export function Dot({ s, x, y, rx, ry = rx, depth = Math.min(rx, ry) * 0.4, lift = 0, ...paint }: OnSurface & { x: number; y: number; rx: number; ry?: number; depth?: number } & Paint) {
  const [q, at] = useMemo(() => {
    const n = surfaceNormal(s, x, y, new Vector3());
    const z = s(x, y);
    return [new Quaternion().setFromUnitVectors(FRONT, n), [x + n.x * lift, y + n.y * lift, z + n.z * lift] as P3];
  }, [s, x, y, lift]);
  return <Solid geometry={unitSphere()} position={at} scale={[rx, ry, depth]} quaternion={q} outline={false} {...paint} />;
}
