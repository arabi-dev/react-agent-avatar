import { useThree } from '@react-three/fiber';
import { useLayoutEffect } from 'react';
import type { PerspectiveCamera } from 'three';
import type { AvatarView } from './AvatarModel';
import type { AvatarLook } from './look';

export const FOV = 22;
const TAN = Math.tan((FOV / 2) * (Math.PI / 180));

interface Frame {
  y: number;
  height: number;
  aspect: number;
}

/** Where the camera looks and how much height it shows, per view. */
export const FRAMES: Record<AvatarView, Frame> = {
  // Same framing as the 2D avatar: a 240 x 400 box with the ground 28 above its bottom edge.
  full: { y: 172, height: 400, aspect: 240 / 400 },
  head: { y: 10, height: 166, aspect: 1 },
};

/** The comic look has a bigger head, so it needs a little more room. */
const frameFor = (view: AvatarView, look: AvatarLook = 'classic'): Frame => {
  const f = FRAMES[view];
  // A game character has longer legs.
  if (look === 'game') return view === 'full' ? { ...f, y: f.y + 14, height: f.height + 34 } : f;
  if (look !== 'comic') return f;
  return view === 'full' ? { ...f, y: f.y + 7, height: f.height + 22 } : { ...f, y: f.y + 9, height: f.height * 1.14 };
};

/** Keeps the camera framed on the avatar whatever the size of the canvas. */
export function Framing({ view, look }: { view: AvatarView; look?: AvatarLook }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    const frame = frameFor(view, look);
    const aspect = size.width / Math.max(1, size.height);
    // Fit the frame's height, or its width when the canvas is narrower than the frame.
    const height = Math.max(frame.height, (frame.height * frame.aspect) / aspect);
    camera.fov = FOV;
    camera.near = 50;
    camera.far = 4000;
    camera.position.set(0, frame.y, height / 2 / TAN);
    camera.rotation.set(0, 0, 0);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size, view, look, invalidate]);
  return null;
}
