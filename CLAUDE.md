# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- Before a pull request: `npm run typecheck && npm run lint && npm test`. CI also runs `npm run build`, `npm run build:demo` and `npm run build-storybook`, so run those after touching `demo/`, `stories/` or build config.
- One test: `npx vitest run src/index.test.tsx` or `npx vitest run -t "<name>"`.
- `npm run typecheck` covers `src`, `demo`, `stories` and `.storybook`, not just the library.
- `npm run build` is `tsup` (JS into `dist/`) followed by `tsc -p tsconfig.build.json` (types into `dist/types/`). `npm run dev` rebuilds JS only, not types.
- The demo (`npm run demo`) and Storybook import from `../src`, so they need no build.

## Rules that are easy to break

- **Seeds must stay stable.** Users store seeds and expect the same avatar from them. In `src/genConfig.ts` every field makes the same number of random draws whatever the sex or overrides, so do not add, remove or reorder `pick`/`pickWeighted` calls. Changing the length, order or weights of a list a field picks from (in `src/options.ts` or inline in `genConfig.ts`) changes what existing seeds give for that field. Say so plainly when a change does this.
- **Adding a style value** means changing `src/types.ts`, `src/options.ts` and the part in `src/parts/` that draws it. Many fields pick from weighted lists written inline in `genConfig.ts`; a new value is never generated from a seed until it is added there too.
- **No runtime dependencies.** The README promises nothing to install besides React. `react` is the only required peer dependency and stays `external` in `tsup.config.ts`. `three` and `@react-three/fiber` are optional peers used only by `src/3d/`.
- **The main entry must never load three.js.** Nothing reachable from `src/index.ts` may import from `src/3d/`, `three` or `@react-three/fiber`. The 3D avatar is the separate `react-agent-avatar/3d` entry (`src/3d/index.ts`). After changing imports or `tsup.config.ts`, run `npm run build` and check that `dist/index.js` and `dist/index.cjs` do not mention `three`.
- **Never write `"use client"` in source.** tsup adds it as a banner to the built files.
- **No CSS in the library.** Everything is inline SVG and inline style objects. Only `demo/` has a stylesheet.
- **Public API goes through `src/index.ts`**, and `src/3d/index.ts` for 3D. `geometry.ts`, `color.ts` and `random.ts` are internal; do not export them.
- The components must keep rendering on the server (`renderToStaticMarkup`), so no DOM access during render. `Avatar3D` renders only its box there and mounts its canvas in an effect.

## 3D avatar (`src/3d/`)

- **It draws the same config as the 2D avatar.** `look` and `view` are props of the 3D components, not config fields: never add them to `genConfig`, which would break seeds.
- **A new style value needs 3D parts too**, one in `src/3d/parts/` and one in `src/3d/game/`. The test in `src/3d/index.test.tsx` builds every value of every option, but only a look at the demo tells whether it looks right.
- **`classic` and `comic` share their parts.** They differ only in `look.tsx` (materials, ink outline) and a few `useLook()` checks. Draw with the helpers in `prims.tsx` (`Ball`, `Limb`, `Stroke`, `Patch`...) so both looks and the outlines work.
- **`game` has its own sculpted parts** in `src/3d/game/`, and reuses only poses, `armPoints3`, hand-held items, glasses and earrings. Forms that melt together (head, hands, shoes, trousers) are distance functions meshed by `meshSdf` in `sdf.ts`; cloth is a `shell` and limbs, hair and straps are a `sweep`, both in `form.ts`. Lay details on `skullOf(c).surface` or `outerSurface(c, g)`, not on `headSurface` or `torsoShape`. Everything is made in code: no model or texture files.
- **Units are pixels of the 2D drawing**, y up, feet on `y = 0`; `H(y)` in `parts/Body3D.tsx` converts a 2D height. Head parts are relative to the head centre.
- **Geometries and materials are shared and cached** in `geo.ts` and `look.tsx`, and every mesh has `dispose={null}`. Do not dispose them from a component.
- **`Avatar3D` shows a still avatar as a picture** and mounts a WebGL canvas only while it moves, because browsers allow about 16 canvases per page. Keep that when changing it.
- **One hidden canvas draws all still pictures**, in `photo.tsx`. It swaps the props of one mounted `AvatarModel`, because unmounting it throws away the compiled shaders. So a part must look the same after another avatar as on its own: do not keep state in a still part.

## Tests

Vitest runs in the `node` environment by default. A test file that needs the DOM starts with `// @vitest-environment happy-dom`, as `src/download.test.tsx` does.

## Style

Biome lints only (`npm run lint`). Its formatter is disabled in `biome.json`, because it would reflow the compact drawing code in `src/parts/` into many more lines. Match the surrounding code by hand: single quotes, semicolons, 2-space indent, trailing commas. Comments and docs use British spelling ("colour").

## Git and releases

- Commit messages are imperative, sentence case, with no prefix and no trailing period, such as "Point links to the arabi-dev organization". A version bump is committed as `Release X.Y.Z`.
- CI runs on `develop` and `main`. GitHub Pages deploys the demo from `main` only.
- `develop` reaches `main` by fast-forward at release time: no merge commits, and never a force-push.
- Publishing is triggered by a GitHub release whose tag (`vX.Y.Z`) must equal the `package.json` version, or the job fails. The steps are under "Releasing" in `README.md`; use `/release` to run them.
- Do not rename `.github/workflows/publish.yml`. The npm trusted publisher points at that file name.
