import { DataTexture, LinearFilter, RGBAFormat } from 'three';
import type { BodyGeometry } from '../../geometry';
import type { AvatarFullConfig } from '../../types';
import { BodyAccessory, HandAccessory } from './Accessories';
import { Arms, LEG } from './Body';
import { Bottom, Legs, Top } from './Clothes';
import { Shoes } from './Shoes';

/** The game character below the neck. The upper body stands on longer legs than in the other looks. */
export function GameBody({ c, g }: { c: AvatarFullConfig; g: BodyGeometry }) {
  return (
    <>
      <Legs c={c} g={g} />
      <Bottom c={c} g={g} />
      <Shoes c={c} g={g} />
      <group position={[0, LEG, 0]}>
        <Top c={c} g={g} />
        <BodyAccessory c={c} g={g} />
        <Arms c={c} g={g} />
        <HandAccessory c={c} g={g} />
      </group>
    </>
  );
}

let blot: DataTexture | undefined;
/** Black that fades out from the middle. */
function blotTexture(): DataTexture {
  if (!blot) {
    const n = 64;
    const data = new Uint8Array(n * n * 4);
    for (let i = 0; i < n * n; i++) {
      const r = Math.hypot((i % n) - (n - 1) / 2, Math.floor(i / n) - (n - 1) / 2) / (n / 2);
      data[i * 4 + 3] = 255 * Math.max(0, 1 - r) ** 1.6;
    }
    blot = new DataTexture(data, n, n, RGBAFormat);
    blot.magFilter = LinearFilter;
    blot.needsUpdate = true;
  }
  return blot;
}

export function releaseShadow(): void {
  blot?.dispose();
}

/** Shadow on the ground, darkest under the feet. */
export function SoftShadow() {
  return (
    <mesh position={[-3, 0.5, 4]} rotation={[-Math.PI / 2, 0, 0]} scale={[150, 84, 1]}>
      <planeGeometry />
      <meshBasicMaterial map={blotTexture()} transparent opacity={0.5} depthWrite={false} />
    </mesh>
  );
}
