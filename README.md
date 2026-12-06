# react-agent-avatar

[![npm version](https://img.shields.io/npm/v/react-agent-avatar.svg)](https://www.npmjs.com/package/react-agent-avatar)
[![CI](https://github.com/arabi-dev/react-agent-avatar/actions/workflows/ci.yml/badge.svg)](https://github.com/arabi-dev/react-agent-avatar/actions/workflows/ci.yml)
[![license](https://img.shields.io/github/license/arabi-dev/react-agent-avatar.svg)](./LICENSE)

Full-body SVG avatars for React. Face, hair, hats, clothes, shoes, poses and
accessories are all props, so you can build a character by hand or generate one
from a seed such as a user name or email.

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
