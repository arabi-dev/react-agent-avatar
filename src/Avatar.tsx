import { useMemo, useRef, type CSSProperties } from 'react';
import { downloadAvatarSvg } from './download';
import { genConfig } from './genConfig';
import { getGeometry, holdingSide, VIEW_H, VIEW_W } from './geometry';
import { BackAccessory, ChestAccessory, HANDHELD, HandAccessory, HeadAccessory } from './parts/Accessory';
import { Arms, GroundShadow, Legs, Neck, TorsoSkin } from './parts/Body';
import { Bottom, coversBottom, Shoes, Top } from './parts/Clothes';
import { coversHead, HairBack, HairFront, Hat, HatDrape } from './parts/Hair';
import { Earrings, Ears, EyeBrows, Eyes, Face, FacialHair, Glasses, Mouth, Nose, SkinDetail } from './parts/Head';
import type { AvatarConfig, Shape } from './types';

/** Seed used for props you leave out when no `seed` is given, so renders are stable. */
export const DEFAULT_SEED = 'react-agent-avatar';

export interface AvatarProps extends AvatarConfig {
  id?: string;
  className?: string;
  /** Style of the wrapping element; set `width` (height follows a 3:5 ratio) or both. */
  style?: CSSProperties;
  /** Background shape. `none` draws no background. Default `rounded`. */
  shape?: Shape;
  /** Draw a soft shadow under the feet. Default `true`. */
  shadow?: boolean;
  /** Seed for every prop you leave out. Default {@link DEFAULT_SEED}. */
  seed?: string;
  /** Accessible label. */
  title?: string;
  /** Show a button that downloads the avatar as an `.svg` file. Default `false`. */
  downloadable?: boolean;
  /** File name of the download. Default `avatar.svg`. */
  downloadFileName?: string;
}

const DOWNLOAD_BUTTON_STYLE: CSSProperties = {
  position: 'absolute',
  top: 8,
  right: 8,
  width: 32,
  height: 32,
  padding: 0,
  display: 'grid',
  placeItems: 'center',
  border: 'none',
  borderRadius: '50%',
  background: 'rgba(255, 255, 255, 0.85)',
  color: '#1F2937',
  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.2)',
  cursor: 'pointer',
};

function DownloadIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </svg>
  );
}

const RADIUS: Record<Shape, string | number> = { rounded: 16, square: 0, circle: '50%', none: 0 };

export function Avatar(props: AvatarProps) {
  const {
    id,
    className,
    style,
    shape = 'rounded',
    shadow = true,
    seed = DEFAULT_SEED,
    title,
    downloadable = false,
    downloadFileName = 'avatar.svg',
    ...overrides
  } = props;
  const svgRef = useRef<SVGSVGElement>(null);
  const key = JSON.stringify(overrides);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `overrides` is a new object on every render, so compare it by value through `key`.
  const c = useMemo(() => genConfig({ ...overrides, seed }), [key, seed]);
  const holding = HANDHELD.includes(c.accessoryStyle) ? holdingSide(c.pose) : undefined;
  const g = getGeometry(c.sex, c.bodyType, c.pose, holding);
  const headCovered = coversHead(c.hatStyle);

  return (
    <div
      id={id}
      className={className}
      style={{
        position: 'relative',
        width: 180,
        aspectRatio: `${VIEW_W} / ${VIEW_H}`,
        overflow: 'hidden',
        background: shape === 'none' ? 'transparent' : c.bgColor,
        borderRadius: RADIUS[shape],
        display: 'inline-block',
        ...style,
      }}
    >
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid meet"
        xmlns="http://www.w3.org/2000/svg"
        style={{ display: 'block' }}
        ref={svgRef}
        role="img"
        aria-label={title ?? 'avatar'}
      >
        {title && <title>{title}</title>}
        {shadow && <GroundShadow />}
        <HairBack c={c} />
        <BackAccessory c={c} g={g} />
        <Legs c={c} g={g} />
        {!coversBottom(c) && <Bottom c={c} g={g} />}
        <Shoes c={c} g={g} />
        <TorsoSkin c={c} g={g} />
        <Neck c={c} />
        <Top c={c} g={g} />
        <HatDrape c={c} g={g} />
        <ChestAccessory c={c} g={g} />
        <Arms c={c} g={g} />
        <HandAccessory c={c} g={g} />
        {!headCovered && <Ears c={c} />}
        <Face c={c} />
        <SkinDetail c={c} />
        <FacialHair c={c} />
        <Mouth c={c} />
        <Nose c={c} />
        <Eyes c={c} />
        <EyeBrows c={c} />
        <Glasses c={c} />
        <HairFront c={c} />
        {!headCovered && <Earrings c={c} />}
        <Hat c={c} />
        <HeadAccessory c={c} />
      </svg>
      {downloadable && (
        <button
          type="button"
          title="Download SVG"
          aria-label="Download avatar as SVG"
          style={DOWNLOAD_BUTTON_STYLE}
          onClick={() => {
            if (svgRef.current) {
              downloadAvatarSvg(svgRef.current, downloadFileName, {
                background: c.bgColor,
                shape,
              });
            }
          }}
        >
          <DownloadIcon />
        </button>
      )}
    </div>
  );
}

export default Avatar;
