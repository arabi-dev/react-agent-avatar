import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Avatar, AVATAR_OPTIONS, AVATAR_PALETTES, genConfig, type AvatarFullConfig, type AvatarProps } from '../src';

const select = (options: readonly string[], category: string) => ({
  control: { type: 'select' as const },
  options,
  table: { category },
});
const color = (category: string) => ({ control: { type: 'color' as const }, table: { category } });

const O = AVATAR_OPTIONS;

const meta = {
  title: 'Avatar',
  component: Avatar,
  argTypes: {
    sex: select(O.sex, 'Body'),
    bodyType: select(O.bodyType, 'Body'),
    pose: select(O.pose, 'Body'),
    faceColor: color('Body'),
    faceShape: select(O.faceShape, 'Head'),
    earSize: select(O.earSize, 'Head'),
    earringStyle: select(O.earringStyle, 'Head'),
    hairStyle: select(O.hairStyle, 'Head'),
    hairColor: color('Head'),
    hatStyle: select(O.hatStyle, 'Head'),
    hatColor: color('Head'),
    eyeStyle: select(O.eyeStyle, 'Face'),
    eyeColor: color('Face'),
    eyeBrowStyle: select(O.eyeBrowStyle, 'Face'),
    glassesStyle: select(O.glassesStyle, 'Face'),
    noseStyle: select(O.noseStyle, 'Face'),
    mouthStyle: select(O.mouthStyle, 'Face'),
    facialHairStyle: select(O.facialHairStyle, 'Face'),
    skinDetail: select(O.skinDetail, 'Face'),
    topStyle: select(O.topStyle, 'Clothes'),
    topColor: color('Clothes'),
    topAccentColor: color('Clothes'),
    bottomStyle: select(O.bottomStyle, 'Clothes'),
    bottomColor: color('Clothes'),
    shoeStyle: select(O.shoeStyle, 'Clothes'),
    shoeColor: color('Clothes'),
    accessoryStyle: select(O.accessoryStyle, 'Accessory'),
    accessoryColor: color('Accessory'),
    bgColor: color('Frame'),
    shape: select(O.shape, 'Frame'),
    shadow: { control: 'boolean', table: { category: 'Frame' } },
    downloadable: { control: 'boolean', table: { category: 'Frame' } },
    downloadFileName: { control: 'text', table: { category: 'Frame' } },
    seed: { control: 'text', table: { category: 'Frame' } },
    style: { control: 'object', table: { category: 'Frame' } },
    id: { table: { disable: true } },
    className: { table: { disable: true } },
    title: { table: { disable: true } },
  },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every prop set explicitly: change any control and see the result. */
export const Playground: Story = {
  args: {
    ...genConfig('playground'),
    sex: 'man',
    bodyType: 'regular',
    faceColor: '#F1C27D',
    hairStyle: 'thick',
    hairColor: '#2C1B18',
    hatStyle: 'none',
    eyeStyle: 'circle',
    eyeBrowStyle: 'natural',
    glassesStyle: 'round',
    mouthStyle: 'smile',
    facialHairStyle: 'stubble',
    topStyle: 'hoodie',
    topColor: '#506AF4',
    topAccentColor: '#FFFFFF',
    bottomStyle: 'jeans',
    bottomColor: '#2B4C7E',
    shoeStyle: 'sneakers',
    shoeColor: '#DC2626',
    accessoryStyle: 'badge',
    accessoryColor: '#F59E0B',
    bgColor: '#D2EFF3',
    shape: 'rounded',
    shadow: true,
    style: { width: 240 },
    downloadable: true,
    downloadFileName: 'my-avatar.svg',
  },
};

type OptionKey = keyof typeof AVATAR_OPTIONS;
type PaletteKey = keyof typeof AVATAR_PALETTES;

const label = (key: string) => key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase());

const fieldStyle = { display: 'grid', gap: 4, fontSize: 12, color: '#374151' } as const;
const selectStyle = { padding: '6px 8px', borderRadius: 6, border: '1px solid #D1D5DB', fontSize: 13, background: '#FFFFFF' } as const;

function OptionsPlaygroundView() {
  const [values, setValues] = useState<Record<string, string>>(() => {
    const base = genConfig('options-playground') as unknown as Record<string, string>;
    const initial: Record<string, string> = { shape: 'rounded' };
    for (const key of Object.keys(AVATAR_OPTIONS)) if (key !== 'shape') initial[key] = base[key];
    for (const key of Object.keys(AVATAR_PALETTES)) {
      const palette = AVATAR_PALETTES[key as PaletteKey];
      initial[key] = palette.includes(base[key]) ? base[key] : palette[0];
    }
    return initial;
  });
  const set = (key: string, value: string) => setValues((v) => ({ ...v, [key]: value }));
  const randomize = () => {
    const c = genConfig() as unknown as Record<string, string>;
    setValues((v) => ({ ...c, shape: v.shape }));
  };

  const optionKeys = Object.keys(AVATAR_OPTIONS) as OptionKey[];
  const paletteKeys = Object.keys(AVATAR_PALETTES) as PaletteKey[];

  return (
    <div style={{ display: 'flex', gap: 32, alignItems: 'flex-start', fontFamily: 'system-ui, sans-serif' }}>
      <div style={{ position: 'sticky', top: 16, display: 'grid', gap: 12, justifyItems: 'center' }}>
        <Avatar {...(values as AvatarProps)} style={{ width: 280 }} downloadable downloadFileName="avatar.svg" />
        <button type="button" onClick={randomize} style={{ ...selectStyle, cursor: 'pointer', padding: '8px 16px' }}>
          Randomize
        </button>
      </div>
      <div style={{ display: 'grid', gap: 20, maxWidth: 640 }}>
        <section>
          <h3 style={{ margin: '0 0 10px', fontSize: 14 }}>Styles ({optionKeys.length})</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(160px, 1fr))', gap: 12 }}>
            {optionKeys.map((key) => (
              <label key={key} style={fieldStyle}>
                {label(key)}
                <select value={values[key]} onChange={(e) => set(key, e.target.value)} style={selectStyle}>
                  {AVATAR_OPTIONS[key].map((v) => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </section>
        <section>
          <h3 style={{ margin: '0 0 10px', fontSize: 14 }}>Colors ({paletteKeys.length})</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(160px, 1fr))', gap: 12 }}>
            {paletteKeys.map((key) => (
              <label key={key} style={fieldStyle}>
                {label(key)}
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span style={{ width: 22, height: 22, borderRadius: 4, border: '1px solid #D1D5DB', background: values[key], flex: 'none' }} />
                  <select value={values[key]} onChange={(e) => set(key, e.target.value)} style={{ ...selectStyle, flex: 1 }}>
                    {AVATAR_PALETTES[key].map((v) => (
                      <option key={v} value={v} style={{ background: v }}>{v}</option>
                    ))}
                  </select>
                </div>
              </label>
            ))}
          </div>
        </section>
        <section>
          <h3 style={{ margin: '0 0 10px', fontSize: 14 }}>Code</h3>
          <pre style={{ fontSize: 12, background: '#F3F4F6', padding: 12, borderRadius: 8, margin: 0, overflow: 'auto' }}>
            {`<Avatar\n${Object.entries(values).map(([k, v]) => `  ${k}="${v}"`).join('\n')}\n/>`}
          </pre>
        </section>
      </div>
    </div>
  );
}

/** Every AVATAR_OPTIONS value (and every palette colour) as a dropdown inside the canvas. */
export const OptionsPlayground: StoryObj = {
  name: 'Options Playground',
  parameters: { layout: 'padded', controls: { disable: true } },
  render: () => <OptionsPlaygroundView />,
};

/** Only a seed: the same seed always gives the same avatar. Any prop you set overrides it. */
export const FromSeed: Story = {
  args: { seed: 'alice@example.com', style: { width: 240 } },
};

const FIELDS = Object.keys(AVATAR_OPTIONS).filter((k) => k !== 'shape') as (keyof AvatarFullConfig)[];

/** Generate random avatars, keep the one you like and copy its config. */
export const Randomizer: StoryObj<{ isGradient: boolean }> = {
  args: { isGradient: false },
  argTypes: { isGradient: { control: 'boolean' } },
  render: function Render({ isGradient }) {
    const [config, setConfig] = useState(() => genConfig({ seed: 'randomizer', isGradient }));
    return (
      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ display: 'grid', gap: 12, justifyItems: 'center' }}>
          <Avatar {...config} style={{ width: 240 }} />
          <button type="button" onClick={() => setConfig(genConfig({ isGradient }))} style={{ padding: '8px 16px', cursor: 'pointer' }}>
            Randomize
          </button>
        </div>
        <pre style={{ fontSize: 12, background: '#F3F4F6', padding: 12, borderRadius: 8, margin: 0 }}>
          {JSON.stringify(config, null, 2)}
        </pre>
      </div>
    );
  },
};

/** A grid of avatars from different seeds. */
export const Gallery: StoryObj<{ count: number; isGradient: boolean; prefix: string }> = {
  args: { count: 24, isGradient: true, prefix: 'agent' },
  argTypes: {
    count: { control: { type: 'range', min: 1, max: 60, step: 1 } },
    isGradient: { control: 'boolean' },
    prefix: { control: 'text' },
  },
  parameters: { layout: 'padded' },
  render: ({ count, isGradient, prefix }) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 16 }}>
      {Array.from({ length: count }, (_, i) => (
        <Avatar key={i} {...genConfig({ seed: `${prefix}-${i}`, isGradient })} style={{ width: '100%' }} />
      ))}
    </div>
  ),
};

/** Pick one option and see every value of it on the same base avatar. */
export const AllVariants: StoryObj<{ option: keyof AvatarFullConfig; base: string } & Partial<AvatarProps>> = {
  args: { option: 'topStyle', base: 'variants' },
  argTypes: {
    option: { control: { type: 'select' }, options: FIELDS },
    base: { control: 'text', description: 'Seed of the base avatar' },
  },
  parameters: { layout: 'padded' },
  render: ({ option, base }) => {
    const values = AVATAR_OPTIONS[option as keyof typeof AVATAR_OPTIONS] as readonly string[];
    const config = genConfig(base);
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontFamily: 'system-ui, sans-serif' }}>
        {values.map((v) => (
          <figure key={v} style={{ margin: 0, textAlign: 'center' }}>
            <Avatar {...config} {...{ [option]: v }} style={{ width: 140 }} />
            <figcaption style={{ fontSize: 12, marginTop: 4 }}>{v}</figcaption>
          </figure>
        ))}
      </div>
    );
  },
};
