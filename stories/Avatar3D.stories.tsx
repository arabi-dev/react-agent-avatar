import type { Meta, StoryObj } from '@storybook/react-vite';
import { AVATAR_OPTIONS, type AvatarFullConfig, genConfig } from '../src';
import { Avatar3D, type Avatar3DProps } from '../src/3d';

const select = (options: readonly string[], category: string) => ({
  control: { type: 'select' as const },
  options,
  table: { category },
});
const color = (category: string) => ({ control: { type: 'color' as const }, table: { category } });

const O = AVATAR_OPTIONS;
const LOOKS = ['classic', 'comic', 'game'] as const;
const VIEWS = ['full', 'head'] as const;

const meta = {
  title: 'Avatar3D',
  component: Avatar3D,
  argTypes: {
    look: select(LOOKS, '3D'),
    view: select(VIEWS, '3D'),
    animated: { control: { type: 'select' }, options: ['hover', true, false], table: { category: '3D' } },
    turn: { control: { type: 'range', min: -60, max: 60, step: 1 }, table: { category: '3D' } },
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
    seed: { control: 'text', table: { category: 'Frame' } },
    style: { control: 'object', table: { category: 'Frame' } },
    id: { table: { disable: true } },
    className: { table: { disable: true } },
    title: { table: { disable: true } },
  },
} satisfies Meta<typeof Avatar3D>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every prop as a control. Move the pointer around the avatar: it follows it. */
export const Playground: Story = {
  args: {
    ...genConfig('playground'),
    look: 'classic',
    view: 'full',
    animated: true,
    turn: 0,
    shape: 'rounded',
    shadow: true,
    style: { width: 240 },
  },
};

/** The comic look: flat colours, two-tone shading, wobbly ink outlines and a bigger head. */
export const Comic: Story = {
  args: { seed: 'alice@example.com', look: 'comic', animated: true, style: { width: 240 } },
};

/** The game look: a sculpted character with folded cloth, locks of hair, soft skin and cast shadows. */
export const Game: Story = {
  args: { seed: 'alice@example.com', look: 'game', animated: true, style: { width: 320 } },
};

/** Only the head, for small profile pictures. */
export const HeadOnly: Story = {
  args: { seed: 'alice@example.com', view: 'head', animated: true, style: { width: 160 } },
};

/**
 * Many avatars on one page, three to a row. Each is a still picture until the pointer is over
 * it, so the page is not limited by the number of WebGL contexts a browser allows.
 */
export const Gallery: StoryObj<{ count: number; prefix: string } & Pick<Avatar3DProps, 'look' | 'view'>> = {
  args: {
    count: 37,
    prefix: 'agent',
    look: 'comic',
    view: 'head',
  },
  argTypes: {
    count: { control: { type: 'range', min: 1, max: 60, step: 1 } },
    prefix: { control: 'text' },
    look: { control: { type: 'select' }, options: LOOKS },
    view: { control: { type: 'select' }, options: VIEWS },
  },
  parameters: { layout: 'padded' },
  render: ({ count, prefix, look, view }) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 16 }}>
      {Array.from({ length: count }, (_, i) => (
        <Avatar3D key={i} seed={`${prefix}-${i}`} look={look} view={view} style={{ width: '100%' }} />
      ))}
    </div>
  ),
};

const FIELDS = Object.keys(AVATAR_OPTIONS).filter((k) => k !== 'shape') as (keyof AvatarFullConfig)[];

/** Pick one option and see every value of it on the same base avatar. */
export const AllVariants: StoryObj<{ option: keyof AvatarFullConfig; base: string } & Pick<Avatar3DProps, 'look' | 'view'>> = {
  args: {
    option: 'hatStyle',
    base: 'variants',
    look: 'classic',
    view: 'full',
  },
  argTypes: {
    option: { control: { type: 'select' }, options: FIELDS },
    base: { control: 'text', description: 'Seed of the base avatar' },
    look: { control: { type: 'select' }, options: LOOKS },
    view: { control: { type: 'select' }, options: VIEWS },
  },
  parameters: { layout: 'padded' },
  render: ({ option, base, look, view }) => {
    const values = AVATAR_OPTIONS[option as keyof typeof AVATAR_OPTIONS] as readonly string[];
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontFamily: 'system-ui, sans-serif' }}>
        {values.map((v) => (
          <figure key={v} style={{ margin: 0, textAlign: 'center' }}>
            <Avatar3D seed={base} {...{ [option]: v }} look={look} view={view} style={{ width: 140 }} />
            <figcaption style={{ fontSize: 12, marginTop: 4 }}>{v}</figcaption>
          </figure>
        ))}
      </div>
    );
  },
};
