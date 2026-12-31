import { lazy, Suspense, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import {
  Avatar,
  AVATAR_OPTIONS,
  AVATAR_PALETTES,
  downloadAvatarSvg,
  genConfig,
  type AvatarFullConfig,
  type Shape,
} from '../src';
import type { AvatarLook, AvatarView } from '../src/3d';

// three.js is loaded only when a 3D look is chosen.
const Avatar3D = lazy(() => import('../src/3d').then((m) => ({ default: m.Avatar3D })));

const REPO_URL = 'https://github.com/arabi-dev/react-agent-avatar';
const NPM_URL = 'https://www.npmjs.com/package/react-agent-avatar';

type StyleKey = Exclude<keyof typeof AVATAR_OPTIONS, 'shape'>;
type ColorKey = keyof typeof AVATAR_PALETTES;

/** A point of the 240×400 figure to centre a preview on, and how much to zoom. */
interface Focus {
  x: number;
  y: number;
  scale: number;
}

interface Section {
  label: string;
  style?: StyleKey;
  color?: ColorKey;
  focus: Focus;
}

const HEAD: Focus = { x: 120, y: 74, scale: 0.3 };

const SECTIONS: Section[] = [
  { label: 'Sex', style: 'sex', focus: HEAD },
  { label: 'Body', style: 'bodyType', focus: { x: 120, y: 200, scale: 0.12 } },
  { label: 'Pose', style: 'pose', focus: { x: 120, y: 160, scale: 0.12 } },
  { label: 'Skin', color: 'faceColor', focus: { x: 120, y: 84, scale: 0.42 } },
  { label: 'Face shape', style: 'faceShape', focus: { x: 120, y: 84, scale: 0.32 } },
  { label: 'Hair', style: 'hairStyle', color: 'hairColor', focus: { x: 120, y: 66, scale: 0.26 } },
  { label: 'Hat', style: 'hatStyle', color: 'hatColor', focus: { x: 120, y: 50, scale: 0.26 } },
  { label: 'Eyes', style: 'eyeStyle', color: 'eyeColor', focus: { x: 120, y: 80, scale: 0.7 } },
  { label: 'Eyebrows', style: 'eyeBrowStyle', focus: { x: 120, y: 70, scale: 0.7 } },
  { label: 'Glasses', style: 'glassesStyle', focus: { x: 120, y: 80, scale: 0.5 } },
  { label: 'Ears', style: 'earSize', focus: { x: 155, y: 82, scale: 0.8 } },
  { label: 'Earrings', style: 'earringStyle', focus: { x: 156, y: 92, scale: 0.8 } },
  { label: 'Nose', style: 'noseStyle', focus: { x: 120, y: 92, scale: 0.9 } },
  { label: 'Mouth', style: 'mouthStyle', focus: { x: 120, y: 106, scale: 0.8 } },
  { label: 'Facial hair', style: 'facialHairStyle', focus: { x: 120, y: 106, scale: 0.42 } },
  { label: 'Skin detail', style: 'skinDetail', focus: { x: 128, y: 92, scale: 0.6 } },
  { label: 'Top', style: 'topStyle', color: 'topColor', focus: { x: 120, y: 180, scale: 0.2 } },
  { label: 'Bottom', style: 'bottomStyle', color: 'bottomColor', focus: { x: 120, y: 290, scale: 0.16 } },
  { label: 'Shoes', style: 'shoeStyle', color: 'shoeColor', focus: { x: 120, y: 356, scale: 0.36 } },
  { label: 'Accessory', style: 'accessoryStyle', color: 'accessoryColor', focus: { x: 120, y: 190, scale: 0.13 } },
];

const SHAPES: Shape[] = ['rounded', 'circle', 'square'];

/** How the big avatar is drawn: the SVG, or one of the 3D looks. */
type Mode = '2d' | AvatarLook;
const MODES: { id: Mode; label: string }[] = [
  { id: '2d', label: 'SVG' },
  { id: 'classic', label: '3D classic' },
  { id: 'comic', label: '3D comic' },
  { id: 'game', label: '3D game' },
];
const VIEWS: { id: AvatarView; label: string }[] = [
  { id: 'full', label: 'Full body' },
  { id: 'head', label: 'Head' },
];

const next = <T,>(list: readonly T[], value: T) => list[(list.indexOf(value) + 1) % list.length];

/** Part of an avatar, zoomed on `focus`, inside a round window. */
function Crop({ config, size, focus, background }: { config: AvatarFullConfig; size: number; focus: Focus; background?: string }) {
  return (
    <div className="crop" style={{ width: size, height: size, background }}>
      <Avatar
        {...config}
        shape="none"
        shadow={false}
        style={{
          position: 'absolute',
          width: 240 * focus.scale,
          left: size / 2 - focus.x * focus.scale,
          top: size / 2 - focus.y * focus.scale,
        }}
      />
    </div>
  );
}

function newBatch() {
  return Array.from({ length: 10 }, () => genConfig({ isGradient: Math.random() > 0.5 }));
}

export function App() {
  const [config, setConfig] = useState<AvatarFullConfig>(() => genConfig());
  const [shape, setShape] = useState<Shape>('rounded');
  const [mode, setMode] = useState<Mode>('2d');
  const [view, setView] = useState<AvatarView>('full');
  const [name, setName] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [batch, setBatch] = useState(newBatch);
  const avatarRef = useRef<HTMLDivElement>(null);
  const codeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showCode) return;
    const close = (e: globalThis.MouseEvent) => {
      if (codeRef.current && !codeRef.current.contains(e.target as Node)) setShowCode(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [showCode]);

  const update = (patch: Partial<AvatarFullConfig>) => setConfig((c) => ({ ...c, ...patch }));

  const onSection = (section: Section, e: MouseEvent, useColor: boolean) => {
    e.preventDefault();
    if (useColor && section.color) {
      update({ [section.color]: next(AVATAR_PALETTES[section.color], config[section.color]) });
    } else if (section.style) {
      const values = AVATAR_OPTIONS[section.style] as readonly string[];
      update({ [section.style]: next(values, config[section.style] as string) } as Partial<AvatarFullConfig>);
    } else if (section.color) {
      update({ [section.color]: next(AVATAR_PALETTES[section.color], config[section.color]) });
    }
  };

  const download = () => {
    const svg = avatarRef.current?.querySelector('svg[role="img"]');
    if (svg) downloadAvatarSvg(svg as SVGSVGElement, `${name.trim() || 'avatar'}.svg`, { background: config.bgColor, shape });
  };

  const code = useMemo(() => {
    const json = `const config = ${JSON.stringify(config, null, 2)}`;
    if (mode === '2d') return `${json}\n<Avatar style={{ width: '10rem' }} {...config} />`;
    return `import { Avatar3D } from 'react-agent-avatar/3d';\n\n${json}\n<Avatar3D look="${mode}" view="${view}" style={{ width: '10rem' }} {...config} />`;
  }, [config, mode, view]);

  return (
    <div className="page">
      <main className="main">
        <div className="modes">
          <fieldset className="switch" aria-label="Drawing style">
            {MODES.map((m) => (
              <button key={m.id} type="button" className={mode === m.id ? 'active' : ''} aria-pressed={mode === m.id} onClick={() => setMode(m.id)}>
                {m.label}
              </button>
            ))}
          </fieldset>
          {mode !== '2d' && (
            <fieldset className="switch" aria-label="View">
              {VIEWS.map((v) => (
                <button key={v.id} type="button" className={view === v.id ? 'active' : ''} aria-pressed={view === v.id} onClick={() => setView(v.id)}>
                  {v.label}
                </button>
              ))}
            </fieldset>
          )}
        </div>

        <div ref={avatarRef} className="hero">
          {mode === '2d' ? (
            <Avatar {...config} shape={shape} style={{ width: 216 }} title="Your avatar" />
          ) : (
            <Suspense fallback={null}>
              <Avatar3D {...config} look={mode} view={view} shape={shape} animated style={{ width: 216 }} title="Your avatar" />
            </Suspense>
          )}
        </div>

        <div className="editor-wrap" ref={codeRef}>
          {showCode && <pre className="code">{code}</pre>}
          <div className="editor" role="toolbar" aria-label="Avatar editor">
            {SECTIONS.map((section) => (
              <button
                key={section.label}
                type="button"
                className="section"
                data-tip={section.color && section.style ? `${section.label} · right-click: colour` : section.label}
                aria-label={section.label}
                onClick={(e) => onSection(section, e, false)}
                onContextMenu={(e) => onSection(section, e, true)}
              >
                <Crop config={config} size={32} focus={section.focus} />
              </button>
            ))}
            <button
              type="button"
              className="section"
              data-tip="Background"
              aria-label="Background"
              onClick={() => update({ bgColor: next(AVATAR_PALETTES.bgColor, config.bgColor) })}
            >
              <span className="dot" style={{ background: config.bgColor }} />
            </button>
            <button type="button" className="section" data-tip="Shape" aria-label="Shape" onClick={() => setShape(next(SHAPES, shape))}>
              <span className={`shape-icon shape-${shape}`} />
            </button>
            <span className="divider" />
            <div className="code-anchor">
              <button type="button" className="icon-button" data-tip="Code" aria-label="Show code" onClick={() => setShowCode((v) => !v)}>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />
                </svg>
              </button>
            </div>
            {mode === '2d' && (
              <>
                <span className="divider" />
                <button type="button" className="icon-button" data-tip="Download" aria-label="Download SVG" onClick={download}>
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 4v11M7 10l5 5 5-5M4 20h16" />
                  </svg>
                </button>
              </>
            )}
          </div>
        </div>

        <input
          className="name-input"
          placeholder="input name or email ..."
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (e.target.value.trim()) setConfig(genConfig(e.target.value.trim()));
          }}
          aria-label="Name or email"
        />
      </main>

      <footer className="footer">
        <div className="gallery">
          {batch.map((c, i) => (
            <button
              key={i}
              type="button"
              className="thumb"
              aria-label={`Use avatar ${i + 1}`}
              onClick={() => {
                setConfig(c);
                setName('');
              }}
            >
              {mode === '2d' ? (
                <Crop config={c} size={40} focus={{ x: 120, y: 92, scale: 0.42 }} background={c.bgColor} />
              ) : (
                <Suspense fallback={null}>
                  <Avatar3D {...c} look={mode} view="head" style={{ width: 40, pointerEvents: 'none' }} animated={false} />
                </Suspense>
              )}
            </button>
          ))}
          <button type="button" className="more" aria-label="More avatars" onClick={() => setBatch(newBatch())}>
            <svg viewBox="0 0 10 16" width="10" height="16" aria-hidden="true">
              <path d="M1 1l8 7-8 7z" fill="currentColor" />
            </svg>
          </button>
        </div>
        <nav className="links">
          <a href={REPO_URL} target="_blank" rel="noreferrer">
            Github
          </a>
          <span>·</span>
          <a href={NPM_URL} target="_blank" rel="noreferrer">
            npm
          </a>
          <span>·</span>
          <a href={`${REPO_URL}#readme`} target="_blank" rel="noreferrer">
            Docs
          </a>
        </nav>
      </footer>
    </div>
  );
}
