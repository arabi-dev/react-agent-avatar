# react-agent-avatar

[![npm version](https://img.shields.io/npm/v/react-agent-avatar.svg)](https://www.npmjs.com/package/react-agent-avatar)
[![CI](https://github.com/arabi-dev/react-agent-avatar/actions/workflows/ci.yml/badge.svg)](https://github.com/arabi-dev/react-agent-avatar/actions/workflows/ci.yml)
[![license](https://img.shields.io/github/license/arabi-dev/react-agent-avatar.svg)](./LICENSE)

Full-body SVG avatars for React. Face, hair, hats, clothes, shoes, poses and
accessories are all props, so you can build a character by hand or generate one
from a seed such as a user name or email. The same avatars also come
[in 3D](#3d-avatars), in three drawing styles, as a full figure or as a head.

**[Live demo →](https://arabi-dev.github.io/react-agent-avatar/)**

![A row of generated avatars](./docs/preview.png)

## Features

- **Full body, head to shoes**: 19 style options with 165 values, plus 10 colour settings.
- **Seeded**: the same string always gives the same avatar, ideal for user profiles and AI agents.
- **Partial overrides**: set only the props you care about and let the seed fill the rest.
- **Pure SVG, no assets**: scales to any size, works with server rendering, no network requests.
- **SVG download** built in, with backgrounds and gradients included in the file.
- **Typed**: written in TypeScript, every option is a string-literal union.
- **No dependencies**: nothing to install besides React.
- **3D when you want it**: `react-agent-avatar/3d` draws the same avatar from the same seed with
  [react-three-fiber](https://github.com/pmndrs/react-three-fiber), in a classic, a comic or a video game look. It is a separate import, so the SVG avatar never loads three.js.

## Install

```bash
npm install react-agent-avatar
```

Requires React 18 or newer.

## Quick start

```tsx
import Avatar, { genConfig } from 'react-agent-avatar';

export function Profile({ email }: { email: string }) {
  // Same email, same avatar, on every render and every machine.
  const config = genConfig(email);
  return <Avatar style={{ width: 120 }} {...config} />;
}
```

Set only what you need; everything else comes from the seed:

```tsx
<Avatar seed="alice" sex="woman" topStyle="blazer" topColor="#1F2937" shoeStyle="boots" />
```

Or describe the avatar completely:

```tsx
<Avatar
  sex="man"
  bodyType="athletic"
  pose="wave"
  faceColor="#C68642"
  hairStyle="afro"
  hairColor="#2C1B18"
  glassesStyle="round"
  topStyle="hoodie"
  topColor="#506AF4"
  bottomStyle="jeans"
  shoeStyle="highTops"
  accessoryStyle="laptop"
  bgColor="linear-gradient(135deg, #9287FF 0%, #6BD9E9 100%)"
  style={{ width: 200 }}
/>
```

## `genConfig`

```ts
genConfig(): AvatarFullConfig                       // random
genConfig('agent-007'): AvatarFullConfig            // seeded, always the same
genConfig({ seed, isGradient, ...props }): AvatarFullConfig
```

- Props you pass are kept as they are; the rest are generated.
- With a `seed`, generation is deterministic. Without one, it is random.
- `isGradient: true` gives a gradient background when `bgColor` is not set.
- Picks depend on `sex` where it makes sense (for example facial hair only for `man`),
  but every value can be set explicitly on any avatar.

The returned object is plain JSON, so you can store it and render the exact same avatar later.

## `<Avatar />` props

Every config prop is optional. When `seed` is not given, missing props are filled from a
fixed default seed, so the avatar does not change between renders.

| Prop | Values |
| --- | --- |
| `sex` | `man` `woman` |
| `bodyType` | `slim` `regular` `athletic` `broad` `plus` |
| `pose` | `standing` `wave` `hips` `pockets` `raised` `crossed` |
| `faceColor` | skin colour (any CSS colour) |
| `faceShape` | `oval` `round` `long` `square` `heart` |
| `earSize` | `small` `big` |
| `earringStyle` | `none` `studs` `hoops` `drops` (uses `accessoryColor`) |
| `hairStyle` | `normal` `thick` `mohawk` `curly` `bun` `ponytail` `womanShort` `womanLong` `bald` `buzz` `sidePart` `spiky` `slickBack` `afro` `pixie` `wavy` `braids` `pigtails` `dreadlocks` `topKnot` |
| `hairColor` | colour (also used for eyebrows and facial hair) |
| `hatStyle` / `hatColor` | `none` `beanie` `cap` `turban` `egal` `hijab` `fedora` `beret` `bucket` `headband` `hardHat` `cowboy` `graduation` `crown` (`egal` and `hijab` cover hair and ears) |
| `eyeStyle` / `eyeColor` | `circle` `oval` `smile` `wide` `lashes` `wink` `sleepy` `happy` `closed` `side` |
| `eyeBrowStyle` | `none` `natural` `raised` `angry` `thick` `thin` `sad` `unibrow` |
| `glassesStyle` | `none` `round` `square` `sunglasses` `cat` `aviator` `halfRim` `monocle` |
| `noseStyle` | `short` `long` `round` `pointed` `wide` `button` |
| `mouthStyle` | `smile` `laugh` `peace` `grin` `open` `tongue` `smirk` `frown` `neutral` `surprised` `lipstick` |
| `facialHairStyle` | `none` `stubble` `beard` `mustache` `goatee` `handlebar` `longBeard` `chinstrap` `soulPatch` |
| `skinDetail` | `none` `blush` `freckles` `mole` `wrinkles` |
| `topStyle` / `topColor` / `topAccentColor` | `tshirt` `vneck` `polo` `tank` `striped` `graphic` `jersey` `shirt` `turtleneck` `sweater` `hoodie` `cardigan` `jacket` `blazer` `suit` `labCoat` `dress` `overalls` |
| `bottomStyle` / `bottomColor` | `pants` `jeans` `ripped` `cargo` `joggers` `leggings` `shorts` `skirt` `longSkirt` (hidden under `overalls`, and under `dress` unless `leggings`) |
| `shoeStyle` / `shoeColor` | `sneakers` `highTops` `boots` `formal` `loafers` `heels` `flats` `sandals` `barefoot` |
| `accessoryStyle` / `accessoryColor` | `none` `watch` `necklace` `badge` `bag` `backpack` `headset` `tie` `bowtie` `scarf` `laptop` `coffee` `phone` `clipboard` |
| `bgColor` | any CSS background, gradients included |
| `shape` | `rounded` (default) `square` `circle` `none` (no background) |
| `shadow` | ground shadow under the feet, default `true` |
| `seed` | seed for every prop you leave out |
| `downloadable` | show a button that downloads the avatar as an `.svg` file, default `false` |
| `downloadFileName` | name of the downloaded file, default `avatar.svg` |
| `title` | accessible label of the image, default `avatar` |
| `style`, `className`, `id` | applied to the wrapper element |

The figure keeps a 3:5 aspect ratio: set `style.width` and the height follows.

## 3D avatars

The `react-agent-avatar/3d` entry draws the same avatars in 3D. It needs two more
packages, and React 19 (react-three-fiber 9 requires it):

```bash
npm install three @react-three/fiber
```

```tsx
import { Avatar3D } from 'react-agent-avatar/3d';

<Avatar3D seed="alice@example.com" />                        // full body, classic look
<Avatar3D seed="alice@example.com" look="comic" />           // comic look
<Avatar3D seed="alice@example.com" look="game" />            // sculpted game character
<Avatar3D seed="alice@example.com" view="head" />            // head only, in a circle
<Avatar3D seed="alice" hatStyle="cowboy" style={{ width: 96 }} />
```

A seed gives the same character in 2D and in 3D, and every option and colour
of `<Avatar />` works here too. `<Avatar3D />` adds these props:

| Prop | Values |
| --- | --- |
| `look` | `classic` (default): soft matte colours, close to the SVG avatar. `comic`: flat colours, two-tone shading, wobbly ink outlines, a bigger head and ink-dot eyes. `game`: a sculpted video game character with folded cloth, locks of hair, real eyes, soft skin and cast shadows. |
| `view` | `full` (default): the whole figure, 3:5. `head`: only the head, 1:1. |
| `animated` | `'hover'` (default): a still picture that comes alive under the pointer. `true`: always moving while on screen. `false`: never. A moving avatar breathes, blinks, waves in the `wave` pose and turns its head towards the pointer. |
| `turn` | how far the avatar is turned at rest, in degrees, default `0` |
| `shape` | as for `<Avatar />`; the head view defaults to `circle` |

`downloadable` and `downloadFileName` are SVG-only and are not available in 3D.

### Many avatars on one page

Browsers allow only about 16 WebGL canvases per page. `<Avatar3D />` stays under
that for you: a still avatar is drawn once and shown as a picture, so a list can
hold hundreds. All pictures are drawn by one hidden canvas, one after the other, and
only an avatar that is moving holds a canvas of its own. With the default
`animated="hover"` that is one at a time. Use `animated={true}` for a few avatars
at most.

### In your own scene

`AvatarModel` is the avatar as a three.js group, for use inside your own
`<Canvas>`. One unit is one pixel of the SVG avatar: the feet stand on `y = 0`
and the figure is about 370 units tall. In the `head` view the centre of the head
is at the origin.

```tsx
import { Canvas } from '@react-three/fiber';
import { AvatarLights, AvatarModel } from 'react-agent-avatar/3d';

<Canvas flat camera={{ position: [0, 172, 1030], fov: 22, near: 50, far: 4000 }}>
  <AvatarLights />
  <AvatarModel seed="alice" look="comic" animated />
  <group position={[160, 0, 0]}>
    <AvatarModel seed="bob" />
  </group>
</Canvas>
```

`flat` turns off tone mapping, so the colours match the palette. `AvatarLights`
are the lights the `classic` and `comic` looks are tuned for. The `game` look has its own
set, with a shadow and a studio to reflect. Add it with `look`, and turn shadows on:

```tsx
<Canvas flat shadows="percentage" camera={{ position: [0, 186, 1116], fov: 22, near: 50, far: 4000 }}>
  <AvatarLights look="game" />
  <AvatarModel seed="alice" look="game" animated />
</Canvas>
```

A game character has longer legs, so it is about 400 units tall.

### How 3D differs from the SVG

Every option value is drawn in 3D, but in the `classic` and `comic` looks some details are simplified: face
details (eyes, brows, mouths) are flat shapes laid on the head, clothes details
(collars, pockets, buttons) are laid on the body, and a few small touches of the
SVG are left out, such as the seams of jeans, the shine on a bald head and the
fringe of a scarf. A hand holding an item is held forward instead of hanging at the side.

## Download as SVG

```tsx
<Avatar seed="alice" downloadable downloadFileName="alice.svg" />
```

The file is a standalone 240×400 SVG with the background and frame shape drawn in,
`linear-gradient(...)` backgrounds included. To use your own button:

```ts
import { downloadAvatarSvg, serializeAvatarSvg } from 'react-agent-avatar';

const svg = container.querySelector('svg[role="img"]') as SVGSVGElement;
downloadAvatarSvg(svg, 'alice.svg', { background: config.bgColor, shape: 'rounded' });
const text = serializeAvatarSvg(svg, { background: config.bgColor }); // SVG as a string
```

## Building a picker

`AVATAR_OPTIONS` lists every allowed value of every style option, and `AVATAR_PALETTES`
the colours `genConfig` picks from:

```tsx
import { AVATAR_OPTIONS } from 'react-agent-avatar';

<select value={hairStyle} onChange={(e) => setHairStyle(e.target.value as HairStyle)}>
  {AVATAR_OPTIONS.hairStyle.map((v) => <option key={v}>{v}</option>)}
</select>
```

All option types (`HairStyle`, `TopStyle`, `AvatarFullConfig`, `AvatarProps`, ...) are exported.

## Server rendering

Avatars render to plain SVG markup, so they work with `renderToString` and static site
generation. The package is marked `"use client"`, so in the Next.js App Router you can
render `<Avatar />` straight from a server component. Pass a `seed` (or a full config) to
get the same markup on the server and the client.

`<Avatar3D />` needs WebGL, so on the server it renders only its box with the background
colour; the avatar is drawn once the page is running in the browser.

## Development

```bash
npm install
npm run storybook        # component explorer, http://localhost:6006
npm run demo             # demo page, http://localhost:5173
npm test                 # unit tests
npm run typecheck
npm run build            # library: dist/ (ESM + CJS + types)
npm run build:demo       # demo page: demo-dist/
```

Storybook includes a **Playground** with every prop as a control, an **Options Playground**
with a dropdown per option, a **Randomizer**, a **Gallery** and **All Variants**, which
renders every value of one option side by side.

The source of each part lives in `src/parts/`: `Head.tsx` (face features), `Hair.tsx`
(hair and hats), `Body.tsx` (skin and arms), `Clothes.tsx` (tops, bottoms, shoes) and
`Accessory.tsx`. Poses and body proportions are in `src/geometry.ts`.

The 3D avatar lives in `src/3d/` and reuses the config, seeds and poses of the 2D one.
Its parts are in `src/3d/parts/`, with one file per 2D part plus `Hats3D.tsx`. The
`classic` and `comic` looks are materials and outlines in `src/3d/look.tsx`, so they share
each part. The `game` look has sculpted parts of its own in `src/3d/game/`.

### Demo page

The demo in `demo/` is deployed to GitHub Pages by `.github/workflows/pages.yml` on every
push to `main`. In the repository settings, set **Pages → Source** to **GitHub Actions**.

### Releasing

1. Bump `version` in `package.json` (for example `npm version minor`) and push it to `main`.
2. Create a GitHub release whose tag matches the version, such as `v0.2.0`.
3. `.github/workflows/publish.yml` builds and stages the package on npm with provenance,
   using npm trusted publishing (no npm token is stored in the repository).
4. Approve the staged version on npmjs.com, or run `npx npm@latest stage list` and
   `npx npm@latest stage approve <stage-id>`.

## Contributing

Issues and pull requests are welcome. Please run `npm run typecheck && npm run lint && npm test`
before opening a pull request, and add new style values to `src/types.ts`, `src/options.ts` and
the part that draws them.

## License

[MIT](./LICENSE) © Ahmed Arabi
