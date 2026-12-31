import { useThree } from '@react-three/fiber';
import { useLayoutEffect } from 'react';
import { DataTexture, DataUtils, EquirectangularReflectionMapping, HalfFloatType, LinearFilter, RGBAFormat } from 'three';

export let studio: DataTexture | undefined;

/** Soft-edged lamp: how bright it is seen in a direction. */
const lamp = (azimuth: number, height: number, w: number, h: number, a: number, e: number) => {
  let da = Math.abs(a - azimuth);
  if (da > Math.PI) da = Math.PI * 2 - da;
  const edge = (d: number, half: number) => Math.min(1, Math.max(0, (half - d) / (half * 0.45)));
  return edge(da, w) * edge(Math.abs(e - height), h);
};

/** The room the character stands in, as a picture all around it: a pale studio with three soft lamps. */
function studioTexture(): DataTexture {
  if (studio) return studio;
  const w = 128;
  const h = 64;
  const data = new Uint16Array(w * h * 4);
  for (let j = 0; j < h; j++) {
    const e = ((j + 0.5) / h - 0.5) * Math.PI;
    for (let i = 0; i < w; i++) {
      // Azimuth 0 is where the camera is, positive to its right.
      const a = (0.75 - (i + 0.5) / w) * Math.PI * 2;
      const around = a > Math.PI ? a - Math.PI * 2 : a;
      const up = Math.sin(e);
      const sky = 0.46 + 0.34 * up;
      const key = 5.5 * lamp(0.75, 0.75, 0.5, 0.34, around, e);
      const fill = 1.5 * lamp(-1.1, 0.25, 0.5, 0.55, around, e);
      const rim = 6 * lamp(-2.45, 0.5, 0.3, 0.6, around, e) + 4 * lamp(2.5, 0.4, 0.25, 0.6, around, e);
      const warm = up < 0 ? 0.05 * -up : 0;
      const q = (j * w + i) * 4;
      data[q] = DataUtils.toHalfFloat(sky + warm + key * 1.03 + fill * 0.92 + rim * 0.95);
      data[q + 1] = DataUtils.toHalfFloat(sky + key * 0.99 + fill * 0.98 + rim);
      data[q + 2] = DataUtils.toHalfFloat(sky * 1.03 + key * 0.92 + fill * 1.1 + rim * 1.08);
      data[q + 3] = DataUtils.toHalfFloat(1);
    }
  }
  studio = new DataTexture(data, w, h, RGBAFormat, HalfFloatType, EquirectangularReflectionMapping);
  studio.minFilter = LinearFilter;
  studio.magFilter = LinearFilter;
  studio.needsUpdate = true;
  return studio;
}

/** Studio light for the game look: a warm key light that casts shadows, a cool rim and a room to reflect. */
export function StudioLights() {
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    const before = [scene.environment, scene.environmentIntensity] as const;
    scene.environment = studioTexture();
    scene.environmentIntensity = 0.6;
    invalidate();
    return () => {
      [scene.environment, scene.environmentIntensity] = before;
    };
  }, [scene, invalidate]);
  return (
    <>
      <directionalLight
        position={[230, 360, 480]}
        intensity={2.35}
        color="#FFF1E0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-190}
        shadow-camera-right={190}
        shadow-camera-top={400}
        shadow-camera-bottom={-160}
        shadow-camera-near={100}
        shadow-camera-far={1300}
        shadow-radius={5}
        shadow-bias={-0.0006}
        shadow-normalBias={0.9}
      />
      <directionalLight position={[-320, 300, -260]} intensity={1.5} color="#CFE0FF" />
    </>
  );
}
