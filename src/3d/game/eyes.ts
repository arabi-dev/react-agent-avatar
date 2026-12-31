import { type BufferGeometry, Color, type Material, MeshPhysicalMaterial, SphereGeometry } from 'three';
import { cached } from '../geo';
import { Builder } from './form';

const irises = new Map<string, Material>();

/** Eyeball paint: white, a shaded iris with fine rays, a dark ring and the pupil, under a wet cornea. It looks along z. */
export function eyeMaterial(color: string, size: number): Material {
  const key = `${color}|${size}`;
  let m = irises.get(key);
  if (m) return m;
  const iris = new Color(color);
  const hsl = { h: 0, s: 0, l: 0 };
  iris.getHSL(hsl);
  // Very dark eyes still need an iris that can be told from the pupil.
  if (hsl.l < 0.16) iris.setHSL(hsl.h || 0.07, Math.max(hsl.s, 0.25), 0.16);
  const p = new MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.04 });
  p.onBeforeCompile = (shader) => {
    shader.uniforms.iris = { value: iris };
    shader.uniforms.size = { value: size };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEye;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEye = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vEye;\nuniform vec3 iris;\nuniform float size;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          vec3 e = normalize(vEye);
          float r = (e.z > 0.0 ? length(e.xy) : 2.0) / size;
          float soft = max(fwidth(r), 0.02);
          float a = atan(e.y, e.x);
          float rays = 0.5 + 0.5 * sin(a * 23.0 + sin(a * 7.0) * 2.0);
          // Light falls in from above and gathers at the bottom of the iris.
          float glow = smoothstep(0.35, -0.9, e.y / size);
          vec3 inner = iris * (0.5 + 1.15 * glow + 0.25 * rays) + vec3(0.03) * glow;
          vec3 ring = iris * 0.22;
          vec3 c = mix(inner, ring, smoothstep(0.76, 0.98, r));
          c = mix(vec3(0.006), c, smoothstep(0.49 - soft, 0.51 + soft, r));
          vec3 white = mix(vec3(0.9, 0.9, 0.92), vec3(0.82, 0.68, 0.66), smoothstep(0.62, 1.0, length(e.xy)));
          diffuseColor.rgb = mix(c, white, smoothstep(1.0 - soft, 1.0 + soft, r));
        }`,
      );
  };
  p.customProgramCacheKey = () => 'avatar-eye';
  irises.set(key, p);
  m = p;
  return m;
}

export function releaseEyes(): void {
  for (const m of irises.values()) m.dispose();
}

export const eyeball = () => cached('eyeball', () => new SphereGeometry(1, 40, 28));

/** Half a sphere shell with a thick rim: an eyelid. It covers the top half, and turns around x to open. */
export function lidGeometry(): BufferGeometry {
  return cached('lid', () => {
    const b = new Builder();
    const rows = 14;
    const seg = 40;
    for (let i = 0; i < rows + 2; i++) {
      // The first two rows wrap the rim round to the eyeball.
      const e = i < 2 ? 0 : ((i - 2) / (rows - 1)) * (Math.PI / 2);
      const r = i === 0 ? 0.98 : i === 1 ? 1.07 : 1.1;
      const drop = i === 1 ? -0.035 : 0;
      for (let j = 0; j < seg; j++) {
        const a = (j / seg) * Math.PI * 2;
        b.vertex(Math.sin(a) * Math.cos(e) * r, Math.sin(e) * r + drop, Math.cos(a) * Math.cos(e) * r, i < 2 ? 0.86 : 0.98);
      }
    }
    b.grid(0, rows + 2, seg, true);
    return b.build();
  });
}
