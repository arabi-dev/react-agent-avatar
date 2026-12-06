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
- **No runtime dependencies.** The README promises nothing to install besides React. `react` is the only peer dependency and stays `external` in `tsup.config.ts`.
- **Never write `"use client"` in source.** tsup adds it as a banner to the built files.
- **No CSS in the library.** Everything is inline SVG and inline style objects. Only `demo/` has a stylesheet.
- **Public API goes through `src/index.ts`.** `geometry.ts`, `color.ts` and `random.ts` are internal; do not export them.
- The component must keep rendering on the server (`renderToStaticMarkup`), so no DOM access during render.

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
