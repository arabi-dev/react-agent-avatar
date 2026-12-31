import { Canvas, useFrame } from '@react-three/fiber';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { genConfig } from '../genConfig';
import type { Shape } from '../types';
import { AvatarModel, type AvatarModelProps, type AvatarView } from './AvatarModel';
import { FOV, FRAMES, Framing } from './framing';
import { AvatarLights } from './look';
import { takePicture } from './photo';

export interface Avatar3DProps extends Omit<AvatarModelProps, 'animated'> {
  id?: string;
  className?: string;
  /** Style of the wrapping element; set `width` (height follows 3:5, or 1:1 for the head view) or both. */
  style?: CSSProperties;
  /** Background shape. `none` draws no background. Default `rounded`, or `circle` for the head view. */
  shape?: Shape;
  /** Accessible label. */
  title?: string;
  /**
   * When the avatar moves (breathes, blinks, waves, looks towards the pointer).
   * - `'hover'` (default): a still picture that comes alive under the pointer.
   * - `true`: always, while it is on screen. Each one holds a WebGL context, and
   *   browsers allow about 16 per page.
   * - `false`: never.
   */
  animated?: boolean | 'hover';
}

const RADIUS: Record<Shape, string | number> = { rounded: 16, square: 0, circle: '50%', none: 0 };
const DEFAULT_SEED = 'react-agent-avatar';

/** Pictures are drawn in steps of this many pixels, so small resizes reuse them. */
const STEP = 40;

/** Size of the picture for a box: at least as wide as the box, in its proportions. */
function pictureSize(width: number, height: number, view: AvatarView): [number, number] {
  const w = Math.ceil(width / STEP) * STEP;
  const usual = 1 / FRAMES[view].aspect;
  // Box sizes are rounded to whole pixels; that must not count as another shape.
  const ratio = Math.abs(height - width * usual) < 1.5 ? usual : Math.round((height / width) * 50) / 50;
  return [w, Math.max(1, Math.round(w * ratio))];
}

/** Tells when the live canvas has drawn, so the still picture under it can go. */
function FirstFrame({ onReady }: { onReady: () => void }) {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    onReady();
  });
  return null;
}

/**
 * A 3D avatar. It takes the same options and seeds as the 2D `Avatar`, plus a
 * `look` (drawing style) and a `view` (full figure or head only).
 */
export function Avatar3D(props: Avatar3DProps) {
  const { id, className, style, shape, title, view = 'full', animated = 'hover', ...model } = props;
  const { seed = DEFAULT_SEED, look, shadow, turn, ...overrides } = model;
  const bg = overrides.bgColor ?? genConfig({ ...overrides, seed }).bgColor;
  const resolvedShape = shape ?? (view === 'head' ? 'circle' : 'rounded');

  const wrapper = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [box, setBox] = useState<[number, number]>();
  const [picture, setPicture] = useState<{ key: string; url: string }>();
  const [liveDrawn, setLiveDrawn] = useState(false);
  /** The avatar that could not be drawn. Hovering still tries. */
  const [failed, setFailed] = useState<string>();

  useEffect(() => {
    const el = wrapper.current;
    if (!el) return;
    const measure = () => {
      if (!el.clientWidth || !el.clientHeight) return;
      const [w, h] = pictureSize(el.clientWidth, el.clientHeight, view);
      setBox((old) => (old?.[0] === w && old[1] === h ? old : [w, h]));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [view]);

  // An always-animated avatar gives up its canvas while it is scrolled out of view.
  useEffect(() => {
    const el = wrapper.current;
    if (animated !== true || !el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [animated]);

  const key = JSON.stringify([model, view, box]);
  const live = animated === true ? onScreen : animated === 'hover' && hovered;
  const needsPicture = !live && box !== undefined && picture?.key !== key && failed !== key;

  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands for `model`, `view` and `box`.
  useEffect(() => {
    if (!needsPicture || !box) return;
    return takePicture(key, { model, view, width: box[0], height: box[1] }, (url) => {
      if (url) setPicture({ key, url });
      else setFailed(key);
    });
  }, [needsPicture, key]);

  useEffect(() => {
    if (!live) setLiveDrawn(false);
  }, [live]);

  return (
    <div
      ref={wrapper}
      id={id}
      className={className}
      role="img"
      aria-label={title ?? 'avatar'}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      style={{
        position: 'relative',
        width: 180,
        aspectRatio: `${FRAMES[view].aspect}`,
        overflow: 'hidden',
        background: resolvedShape === 'none' ? 'transparent' : bg,
        borderRadius: RADIUS[resolvedShape],
        display: 'inline-block',
        ...style,
      }}
    >
      {picture && (
        <img src={picture.url} alt="" draggable={false} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', opacity: live && liveDrawn ? 0 : 1 }} />
      )}
      {live && (
        <Canvas
          flat
          shadows={look === 'game' ? 'percentage' : false}
          dpr={[1, 2]}
          gl={{ alpha: true, antialias: true }}
          camera={{ fov: FOV, near: 50, far: 4000 }}
          style={{ position: 'absolute', inset: 0, opacity: liveDrawn || !picture ? 1 : 0 }}
        >
          <Framing view={view} look={look} />
          <AvatarLights look={look} />
          <AvatarModel {...model} view={view} animated />
          <FirstFrame onReady={() => setLiveDrawn(true)} />
        </Canvas>
      )}
    </div>
  );
}
