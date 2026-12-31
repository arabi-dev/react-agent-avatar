import { createContext, type RefObject, useContext } from 'react';
import {
  BackSide,
  Color,
  DataTexture,
  type Material,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshToonMaterial,
  NearestFilter,
  RedFormat,
  ShaderMaterial,
} from 'three';
import { releaseEyes } from './game/eyes';
import { gameMaterial, type Kind } from './game/material';
import { studio, StudioLights } from './game/studio';

/**
 * How the avatar is drawn.
 * - `classic`: soft, matte colours, close to the flat 2D avatar.
 * - `comic`: flat colours with two-tone shading and wobbly ink outlines, like a hand-drawn comic.
 * - `game`: a sculpted video game character, with folded cloth, locks of hair, soft skin and cast shadows.
 */
export type AvatarLook = 'classic' | 'comic' | 'game';

export const INK = '#1F1F1F';

export interface LookState {
  look: AvatarLook;
  animated: boolean;
  /** Where the pointer is, from -1 to 1 each way, for eyes that follow it. */
  pointer?: RefObject<{ x: number; y: number }>;
}

export const LookContext = createContext<LookState>({ look: 'classic', animated: false });
export const useLook = () => useContext(LookContext);

const materials = new Map<string, Material>();
const MAX_MATERIALS = 400;

let gradient: DataTexture | undefined;
/** Two flat tones: shadow and light. */
function toonGradient(): DataTexture {
  if (!gradient) {
    gradient = new DataTexture(new Uint8Array([90, 90, 255, 255]), 4, 1, RedFormat);
    gradient.minFilter = NearestFilter;
    gradient.magFilter = NearestFilter;
    gradient.needsUpdate = true;
  }
  return gradient;
}

/** Shared material for a colour. `flat` ignores the lights (ink lines, eye shine); `kind` and `painted` (the mesh has its own shading per vertex) matter to the game look only. */
export function materialFor(look: AvatarLook, color: string, opacity = 1, flat = false, kind: Kind = 'cloth', painted = false): Material {
  const key = `${flat ? 'flat' : look === 'game' ? `${kind}${painted ? '+' : ''}` : look}|${color}|${opacity}`;
  let m = materials.get(key);
  if (!m) {
    if (materials.size >= MAX_MATERIALS) {
      for (const old of materials.values()) old.dispose();
      materials.clear();
    }
    const base = { color: new Color(color), transparent: opacity < 1, opacity, depthWrite: opacity >= 1 };
    if (flat) m = new MeshBasicMaterial(base);
    else if (look === 'comic') m = new MeshToonMaterial({ ...base, gradientMap: toonGradient() });
    else if (look === 'game') m = gameMaterial(kind, base, painted);
    else m = new MeshLambertMaterial(base);
    materials.set(key, m);
  }
  return m;
}

/** As `releaseGeometries`, for the shared materials. */
export function releaseMaterials(): void {
  for (const m of materials.values()) m.dispose();
  outline?.dispose();
  gradient?.dispose();
  studio?.dispose();
  releaseEyes();
}

let outline: ShaderMaterial | undefined;
/**
 * Ink outline: the back faces of a mesh pushed out along their normals. The
 * width varies over the surface so the line wobbles like a pen stroke.
 */
export function outlineMaterial(): ShaderMaterial {
  if (!outline) {
    outline = new ShaderMaterial({
      side: BackSide,
      uniforms: { width: { value: 2 }, ink: { value: new Color(INK) } },
      vertexShader: `
        uniform float width;
        void main() {
          vec3 n = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
          float wobble = 1.0 + 0.4 * sin(w.x * 0.23 + w.y * 0.19 + w.z * 0.17) + 0.2 * sin(w.y * 0.71 - w.x * 0.53);
          mv.xyz += n * width * wobble;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform vec3 ink;
        void main() {
          gl_FragColor = vec4(ink, 1.0);
          #include <colorspace_fragment>
        }`,
    });
  }
  return outline;
}

/**
 * Lights the looks are tuned for. `Avatar3D` adds them itself; add them once
 * to your own `<Canvas>` when you use `AvatarModel` there. The `game` look has
 * its own set, with a shadow and reflections.
 */
export function AvatarLights({ look = 'classic' }: { look?: AvatarLook }) {
  return look === 'game' ? <StudioLights /> : (
    <>
      <ambientLight intensity={Math.PI * 0.72} />
      <directionalLight position={[160, 320, 420]} intensity={Math.PI * 0.32} />
    </>
  );
}
