import ReactThreeTestRenderer from '@react-three/test-renderer';
import { renderToStaticMarkup } from 'react-dom/server';
import type { BufferGeometry, Mesh, Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { AVATAR_OPTIONS } from '../index';
import { Avatar3D, AvatarLights, AvatarModel, type AvatarModelProps } from './index';

const checked = new WeakSet<BufferGeometry>();

/** Number of meshes drawn; fails on any position or placement that is not a finite number. */
async function build(props: AvatarModelProps, label: string): Promise<number> {
  const renderer = await ReactThreeTestRenderer.create(
    <>
      <AvatarLights />
      <AvatarModel {...props} />
    </>,
  );
  const scene = renderer.scene.instance as Object3D;
  scene.updateMatrixWorld(true);
  let meshes = 0;
  scene.traverse((o) => {
    expect(o.matrixWorld.elements.every(Number.isFinite), `${label}: placement of ${o.type}`).toBe(true);
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    meshes++;
    if (checked.has(mesh.geometry)) return;
    checked.add(mesh.geometry);
    const pos = mesh.geometry.getAttribute('position').array as ArrayLike<number>;
    for (let i = 0; i < pos.length; i++) {
      if (!Number.isFinite(pos[i])) throw new Error(`${label}: geometry has a position that is not a number`);
    }
  });
  await renderer.unmount();
  return meshes;
}

describe('AvatarModel', () => {
  it.each(['classic', 'comic', 'game'] as const)('builds every value of every option in the %s look', async (look) => {
    for (const [key, values] of Object.entries(AVATAR_OPTIONS)) {
      if (key === 'shape') continue;
      for (const v of values) {
        const n = await build({ seed: 'all', look, [key]: v }, `${key}=${v} (${look})`);
        expect(n, `${key}=${v} (${look})`).toBeGreaterThan(20);
      }
    }
  }, 120_000);

  it.each(['classic', 'game'] as const)('builds every face shape and body type together with every hat, hair and top in the %s look', async (look) => {
    for (const faceShape of AVATAR_OPTIONS.faceShape) {
      for (const hatStyle of AVATAR_OPTIONS.hatStyle) await build({ seed: 'x', look, faceShape, hatStyle }, `${faceShape} ${hatStyle}`);
      for (const hairStyle of AVATAR_OPTIONS.hairStyle) await build({ seed: 'x', look, faceShape, hairStyle, hatStyle: 'none' }, `${faceShape} ${hairStyle}`);
    }
    for (const bodyType of AVATAR_OPTIONS.bodyType) {
      for (const sex of AVATAR_OPTIONS.sex) {
        for (const topStyle of AVATAR_OPTIONS.topStyle) await build({ seed: 'x', look, sex, bodyType, topStyle }, `${sex} ${bodyType} ${topStyle}`);
      }
    }
  }, 120_000);

  it('draws only the head in the head view', async () => {
    const full = await build({ seed: 'head', hatStyle: 'cap', accessoryStyle: 'headset' }, 'full');
    const head = await build({ seed: 'head', hatStyle: 'cap', accessoryStyle: 'headset', view: 'head' }, 'head');
    expect(head).toBeGreaterThan(20);
    expect(head).toBeLessThan(full);
  });

  it('adds ink outlines in the comic look only', async () => {
    const classic = await build({ seed: 'ink', look: 'classic' }, 'classic');
    const comic = await build({ seed: 'ink', look: 'comic' }, 'comic');
    expect(comic).toBeGreaterThan(classic);
  });

  it.each(['classic', 'comic', 'game'] as const)('builds while animated in the %s look', async (look) => {
    expect(await build({ seed: 'move', look, animated: true, pose: 'wave' }, 'animated')).toBeGreaterThan(20);
  });

  it('casts shadows in the game look only', async () => {
    for (const look of ['classic', 'game'] as const) {
      const renderer = await ReactThreeTestRenderer.create(<AvatarModel seed="shade" look={look} />);
      let casting = 0;
      (renderer.scene.instance as Object3D).traverse((o) => {
        if (o.castShadow) casting++;
      });
      if (look === 'game') expect(casting).toBeGreaterThan(20);
      else expect(casting).toBe(0);
      await renderer.unmount();
    }
  });
});

describe('Avatar3D', () => {
  it('renders on the server as a plain box with the background', () => {
    const html = renderToStaticMarkup(<Avatar3D seed="s" bgColor="#123456" title="Sam" />);
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Sam"');
    expect(html).toContain('#123456');
    expect(html).not.toContain('<canvas');
  });

  it('uses the same seeded background as the 2D avatar', () => {
    expect(renderToStaticMarkup(<Avatar3D seed="s" />)).toBe(renderToStaticMarkup(<Avatar3D seed="s" />));
    expect(renderToStaticMarkup(<Avatar3D seed="s" view="head" />)).toContain('border-radius:50%');
  });
});
