// @vitest-environment happy-dom
import ReactThreeTestRenderer from '@react-three/test-renderer';
import type { Mesh, MeshBasicMaterial, Object3D } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { AvatarModel, type AvatarModelProps } from './index';
import { type Shot, takePicture } from './photo';

const shot = (seed: string): Shot => ({ model: { seed }, view: 'full', width: 240, height: 400 });

describe('takePicture', () => {
  // happy-dom has no WebGL, as some browsers have not.
  it('hands over nothing without WebGL, and goes on with the next avatar', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const done: Array<[string, string | undefined]> = [];
    takePicture('a', shot('a'), (url) => done.push(['a', url]));
    const cancel = takePicture('b', shot('b'), (url) => done.push(['b', url]));
    takePicture('c', shot('c'), (url) => done.push(['c', url]));
    cancel();
    await vi.waitFor(() => expect(done).toHaveLength(2));
    expect(done).toEqual([['a', undefined], ['c', undefined]]);
    error.mockRestore();
  });
});

/** Everything about a scene that shows in a picture. */
function look(scene: Object3D): unknown[] {
  const out: unknown[] = [];
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const paint = m.material as MeshBasicMaterial;
    const pos = m.geometry.getAttribute('position').array;
    let sum = 0;
    for (let i = 0; i < pos.length; i++) sum += pos[i] * ((i % 97) + 1);
    out.push([pos.length, sum, m.matrixWorld.elements.join(), paint.type, paint.color?.getHex(), paint.opacity, paint.side, m.castShadow, m.receiveShadow, m.visible, m.renderOrder]);
  });
  return out;
}

describe('the scene all pictures share', () => {
  it('shows an avatar the same after others as on its own', async () => {
    const avatars: AvatarModelProps[] = (['game', 'classic', 'comic', 'game', 'game', 'classic'] as const).map((l, i) => ({ seed: `shared-${i}`, look: l, view: i === 3 ? 'head' : 'full', turn: i * 9 }));
    const shared = await ReactThreeTestRenderer.create(<AvatarModel {...avatars[0]} />);
    for (const props of avatars) {
      await shared.update(<AvatarModel {...props} />);
      await shared.advanceFrames(1, 0);
      const alone = await ReactThreeTestRenderer.create(<AvatarModel {...props} />);
      await alone.advanceFrames(1, 0);
      expect(look(shared.scene.instance as Object3D)).toEqual(look(alone.scene.instance as Object3D));
      await alone.unmount();
    }
    await shared.unmount();
  }, 60_000);
});
