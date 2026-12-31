import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import type { Group } from 'three';
import { genConfig } from '../genConfig';
import { getGeometry, holdingSide, Y } from '../geometry';
import { HANDHELD } from '../parts/Accessory';
import type { AvatarConfig } from '../types';
import { gameGeometry, LEG, NECK, Neck as GameNeck } from './game/Body';
import * as Face from './game/Face';
import { GameBody, releaseShadow, SoftShadow } from './game/Figure';
import { Hair as GameHair } from './game/Hair';
import { Hat as GameHat, HatDrape as GameDrape } from './game/Hats';
import { releaseGeometries } from './geo';
import { type AvatarLook, LookContext, releaseMaterials } from './look';
import { BackAccessory, ChestAccessory, HandAccessory, HeadAccessory } from './parts/Accessory3D';
import { Arms, Bottom, GroundShadow, H, Legs, Neck, Shoes, Top } from './parts/Body3D';
import { coversHead, Hair } from './parts/Hair3D';
import { Hat, HatDrape } from './parts/Hats3D';
import { Earrings, Ears, EyeBrows, Eyes, FacialHair, Glasses, Mouth, Nose, SkinDetail, Skull } from './parts/Head3D';

/** How much of the avatar is drawn. */
export type AvatarView = 'full' | 'head';

/** Seed used for props you leave out when no `seed` is given, so renders are stable. */
const DEFAULT_SEED = 'react-agent-avatar';

export interface AvatarModelProps extends AvatarConfig {
  /** Seed for every prop you leave out. */
  seed?: string;
  /** Drawing style. Default `classic`. */
  look?: AvatarLook;
  /** `full` draws the whole figure, `head` only the head. Default `full`. */
  view?: AvatarView;
  /** Breathe, blink, wave and look towards the pointer. Default `false`. */
  animated?: boolean;
  /** Draw a soft shadow under the feet. Default `true`. */
  shadow?: boolean;
  /** How far the avatar is turned to its left at rest, in degrees. Default `0`. */
  turn?: number;
}

/** Height of the neck joint, which the head turns around. */
const NECK_Y = H(Y.neck + 6);
const HEAD_Y = H(Y.head);

/**
 * The avatar as a three.js group, for use inside your own `<Canvas>`. One unit
 * is one pixel of the 2D avatar: the feet stand on y = 0 and the head centre is
 * at y = 294. In the `head` view the head centre is at the origin instead.
 */
export function AvatarModel(props: AvatarModelProps) {
  const { seed = DEFAULT_SEED, look = 'classic', view = 'full', animated = false, shadow = true, turn = 0, ...overrides } = props;
  const key = JSON.stringify(overrides);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `overrides` is a new object on every render, so compare it by value through `key`.
  const c = useMemo(() => genConfig({ ...overrides, seed }), [key, seed]);
  const holding = HANDHELD.includes(c.accessoryStyle) ? holdingSide(c.pose) : undefined;
  const game = look === 'game';
  const build = getGeometry(c.sex, c.bodyType, c.pose, holding);
  const g = game ? gameGeometry(build) : build;
  const headCovered = coversHead(c.hatStyle);
  const full = view === 'full';

  const body = useRef<Group>(null);
  const head = useRef<Group>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const state = useMemo(() => ({ look, animated, pointer }), [look, animated]);
  const canvas = useThree((s) => s.gl.domElement);
  const invalidate = useThree((s) => s.invalidate);
  const rest = (turn * Math.PI) / 180;

  useEffect(() => {
    if (!animated || typeof window === 'undefined') return;
    const onMove = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect?.();
      if (!box) return;
      // Direction from the avatar to the pointer, levelling off further away.
      const dx = (e.clientX - (box.left + box.width / 2)) / Math.max(box.width, 160);
      const dy = (e.clientY - (box.top + box.height * (full ? 0.25 : 0.5))) / Math.max(box.height, 160);
      pointer.current = { x: Math.tanh(dx), y: Math.tanh(dy) };
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [animated, canvas, full]);

  // When an avatar goes away its renderer may go with it, so cut the links
  // from the shared geometries and materials to every renderer.
  useEffect(
    () => () => {
      releaseGeometries();
      releaseMaterials();
      releaseShadow();
    },
    [],
  );

  // biome-ignore lint/correctness/useExhaustiveDependencies: redraw a still avatar when anything it shows changes.
  useEffect(() => invalidate(), [c, look, view, animated, shadow, turn, invalidate]);

  useFrame(({ clock }, delta) => {
    const b = body.current;
    const hd = head.current;
    if (!b || !hd) return;
    if (!animated) {
      b.rotation.set(0, rest, 0);
      b.position.y = 0;
      hd.rotation.set(0, 0, 0);
      return;
    }
    const t = clock.elapsedTime;
    const k = Math.min(1, delta * 6);
    const { x, y } = pointer.current;
    b.rotation.y += (rest + x * 0.22 - b.rotation.y) * k;
    b.position.y = full ? Math.sin(t * 2) * 1.2 : 0;
    hd.rotation.y += (x * 0.5 - hd.rotation.y) * k;
    hd.rotation.x += (y * 0.3 - hd.rotation.x) * k;
    hd.rotation.z = Math.sin(t * 1.3) * 0.03;
  });

  // The comic look has a bigger head.
  const headScale = look === 'comic' ? 1.14 : 1;

  return (
    <LookContext.Provider value={state}>
      <group position={full ? [0, 0, 0] : [0, -HEAD_Y, 0]}>
        {full && shadow && (game ? <SoftShadow /> : <GroundShadow />)}
        <group ref={body}>
          {full && (game ? <GameBody c={c} g={g} /> : (
            <>
              <Legs c={c} g={g} />
              <Bottom c={c} g={g} />
              <Shoes c={c} g={g} />
              <Top c={c} g={g} />
              <BackAccessory c={c} g={g} />
              <ChestAccessory c={c} g={g} />
              <Arms c={c} g={g} />
              <HandAccessory c={c} g={g} />
            </>
          ))}
          <group position={[0, full && game ? LEG + NECK : 0, 0]}>
            {game ? <GameNeck c={c} short={!full} /> : <Neck c={c} short={!full} />}
            <group position={[0, HEAD_Y, 0]}>
              {game ? <GameDrape c={c} sh={g.sh} /> : <HatDrape c={c} g={g} />}
            </group>
            <group ref={head} position={[0, NECK_Y, 0]}>
              <group position={[0, (HEAD_Y - NECK_Y) * headScale, 0]} scale={headScale}>
                {game ? (
                  <>
                    <Face.Skull c={c} />
                    {!headCovered && <Face.Ears c={c} />}
                    <SkinDetail c={c} />
                    <Face.FacialHair c={c} />
                    <Face.Mouth c={c} />
                    <Face.Eyes c={c} />
                    <Face.EyeBrows c={c} />
                    <GameHair c={c} />
                  </>
                ) : (
                  <>
                    <Skull c={c} />
                    {!headCovered && <Ears c={c} />}
                    <SkinDetail c={c} />
                    <FacialHair c={c} />
                    <Mouth c={c} />
                    <Nose c={c} />
                    <Eyes c={c} />
                    <EyeBrows c={c} />
                    <Hair c={c} />
                  </>
                )}
                <Glasses c={c} />
                {!headCovered && <Earrings c={c} />}
                {game ? <GameHat c={c} sh={g.sh} /> : <Hat c={c} />}
                <HeadAccessory c={c} />
              </group>
            </group>
          </group>
        </group>
      </group>
    </LookContext.Provider>
  );
}
