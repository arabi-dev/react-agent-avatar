import { Color, type Material, MeshPhysicalMaterial, type MeshPhysicalMaterialParameters } from 'three';

/** What a part of a game character is made of. */
export type Kind = 'skin' | 'lip' | 'hair' | 'cloth' | 'knit' | 'denim' | 'satin' | 'leather' | 'rubber' | 'plastic' | 'metal' | 'glass';

interface Recipe {
  props: MeshPhysicalMaterialParameters;
  /** Bumpiness, as shader code for a height at `p`, a position in drawing units. */
  bump?: string;
  /** Soft edge glow of light coming through, as for skin. */
  glow?: number;
  /** Colour of the fuzz seen at grazing angles, mixed from the base colour and white. */
  fuzz?: number;
}

const RECIPES: Record<Kind, Recipe> = {
  skin: { props: { roughness: 0.5, specularIntensity: 0.75 }, glow: 0.36 },
  lip: { props: { roughness: 0.34, clearcoat: 0.35, clearcoatRoughness: 0.3 }, glow: 0.2 },
  hair: { props: { roughness: 0.46, specularIntensity: 0.7 }, glow: 0.16 },
  cloth: { props: { roughness: 0.86, sheen: 0.55, sheenRoughness: 0.55 }, fuzz: 0.45, bump: '0.10 * (sin(p.x * 5.0) * sin(p.y * 5.0))' },
  knit: { props: { roughness: 0.95, sheen: 0.9, sheenRoughness: 0.6 }, fuzz: 0.5, bump: '0.42 * abs(sin(atan(p.x, p.z) * 34.0)) + 0.12 * sin(p.y * 3.2)' },
  denim: { props: { roughness: 0.9, sheen: 0.4, sheenRoughness: 0.7 }, fuzz: 0.35, bump: '0.16 * sin((p.x + p.y) * 4.2)' },
  satin: { props: { roughness: 0.42, sheen: 0.6, sheenRoughness: 0.3 }, fuzz: 0.5 },
  leather: { props: { roughness: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.35 } },
  rubber: { props: { roughness: 0.62 } },
  plastic: { props: { roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.15 } },
  metal: { props: { roughness: 0.24, metalness: 1 } },
  glass: { props: { roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03 } },
};

/** Physically based material for one part of a game character. */
export function gameMaterial(kind: Kind, base: { color: Color; transparent: boolean; opacity: number; depthWrite: boolean }, painted: boolean): Material {
  const { props, bump, glow, fuzz } = RECIPES[kind];
  const m = new MeshPhysicalMaterial({ ...base, ...props });
  // Pure black and white leave no room for light and shade.
  const hsl = { h: 0, s: 0, l: 0 };
  m.color.getHSL(hsl);
  if (kind !== 'metal') m.color.setRGB(0.012 + m.color.r * 0.9, 0.012 + m.color.g * 0.9, 0.012 + m.color.b * 0.9);
  if (fuzz) m.sheenColor = m.color.clone().lerp(new Color(1, 1, 1), fuzz * 0.4).multiplyScalar(fuzz);
  m.vertexColors = painted;
  if (!bump && !glow) return m;
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));');
    let f = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vPlace;
      float heightAt(vec3 p) { return ${bump ?? '0.0'}; }`);
    if (bump) {
      // Fades out where the pattern would be finer than the pixels.
      f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          float fine = length(fwidth(vPlace));
          float amount = 1.0 - smoothstep(0.25, 0.75, fine);
          if (amount > 0.0) {
            float h = heightAt(vPlace);
            vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
            vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx);
            float det = dot(dpx, r1);
            vec3 slope = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
            normal = normalize(abs(det) * normal - amount * slope);
          }
        }`);
    }
    if (glow) {
      f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {
          float edge = 1.0 - saturate(dot(normal, normalize(vViewPosition)));
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.52, 0.4) * edge * edge * ${glow.toFixed(2)};
        }`);
    }
    if (kind === 'skin' || kind === 'lip') {
      // Light that has travelled through skin comes out redder, which keeps the shaded side warm.
      f = f.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse *= vec3(1.26, 1.0, 0.93);`);
    }
    shader.fragmentShader = f;
  };
  m.customProgramCacheKey = () => `avatar-${kind}`;
  return m;
}
