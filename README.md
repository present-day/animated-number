# AnimatedNumber

**A React number that animates only the digits that change: fade, roll, or a split-flap flip. CSS only, no animation library.**

[![npm version](https://img.shields.io/npm/v/@present-day/animated-number?color=cb3837&logo=npm)](https://www.npmjs.com/package/@present-day/animated-number)
[![CI](https://github.com/present-day/animated-number/actions/workflows/ci.yml/badge.svg)](https://github.com/present-day/animated-number/actions/workflows/ci.yml)
[![bundle size](https://img.shields.io/bundlephobia/minzip/@present-day/animated-number?label=gzip)](https://bundlephobia.com/package/@present-day/animated-number)
[![types](https://img.shields.io/npm/types/@present-day/animated-number)](https://www.npmjs.com/package/@present-day/animated-number)
[![license](https://img.shields.io/npm/l/@present-day/animated-number)](./LICENSE)

Scores, counters and totals that move the way a real board does. Each digit that changes animates up or down with the value, digits arrive and leave smoothly (9 → 10, 10 → 9), and the number takes its font, size and color from where you put it.

**[▶ Try it in Storybook](https://present-day.github.io/animated-number/)**

<picture>
  <source srcset="https://raw.githubusercontent.com/present-day/animated-number/main/docs/images/hero.webp" type="image/webp" />
  <img src="https://raw.githubusercontent.com/present-day/animated-number/main/docs/images/hero.gif" width="948" alt="Two split-flap numbers, white on a dark tile and black on a light one, counting 8, 9, 10, 11 and back to 8. On each change the top half of the changing digit folds down to show the next one, and the tens digit grows in from nothing at 10." />
</picture>

## Why AnimatedNumber?

- 🎞️ **Three looks**: `fade`, `roll` and a split-flap `flip`, all plain CSS animations.
- 🔢 **Only what changed moves**: 10 → 11 animates the ones digit alone, and a change that lands mid-animation never restarts a digit that is still moving.
- ↕️ **Direction aware**: rising values roll and flip up, falling ones down.
- 📏 **No layout jumps**: tabular digits, and an arriving or leaving digit grows or shrinks its width, so the digits beside it glide.
- 📦 **`fit`**: shrinks the number to its container with a container query, no resize observer.
- ♿ **Accessible**: screen readers get the plain value once; the animated pieces are `aria-hidden`. Under `prefers-reduced-motion` digits swap in place.
- 🪶 **Tiny, zero runtime dependencies**: `react` and `react-dom` as peers, ESM + CJS + types, server-renders without a hydration mismatch, and never animates on first render.

## Install

```bash
bun add @present-day/animated-number
# or
npm i @present-day/animated-number
```

Peer dependencies: `react`, `react-dom` (v18 or v19).

## Quick start

```tsx
import { AnimatedNumber } from '@present-day/animated-number'

<span style={{ font: '700 64px system-ui' }}>
  <AnimatedNumber value={score} variant="flip" />
</span>
```

The stylesheet loads with the component: the package's JS imports `./styles.css` itself, so Next.js (App Router included) and Vite apps need nothing else, and no Tailwind or CSS-in-JS. The component is marked `'use client'`, so you can render it straight from a Server Component.

If your setup doesn't process CSS imported from `node_modules`, or you want to control where it lands in the cascade, import the stylesheet yourself:

```ts
import '@present-day/animated-number/styles.css'
```

Class names are stable and prefixed (`an-root`, `an-flip`, …), never hashed.

## Variants

<p>
<picture>
  <source srcset="https://raw.githubusercontent.com/present-day/animated-number/main/docs/images/variant-fade.webp" type="image/webp" />
  <img src="https://raw.githubusercontent.com/present-day/animated-number/main/docs/images/variant-fade.gif" width="296" alt="fade: the number counts 9, 10, 11, 10, 9; each changing digit cross-fades into the next while the tens digit grows in and shrinks away" />
</picture>
<picture>
  <source srcset="https://raw.githubusercontent.com/present-day/animated-number/main/docs/images/variant-roll.webp" type="image/webp" />
  <img src="https://raw.githubusercontent.com/present-day/animated-number/main/docs/images/variant-roll.gif" width="296" alt="roll: the number counts 9, 10, 11, 10, 9; changing digits slide up out of view as the new ones roll in from below, and slide down on the way back" />
</picture>
<picture>
  <source srcset="https://raw.githubusercontent.com/present-day/animated-number/main/docs/images/variant-flip.webp" type="image/webp" />
  <img src="https://raw.githubusercontent.com/present-day/animated-number/main/docs/images/variant-flip.gif" width="296" alt="flip: the number counts 9, 10, 11, 10, 9 on split-flap tiles; the top half of each changing tile folds down to reveal the next digit, and a new tile opens up for the tens" />
</picture>
</p>

| `variant` | What moves |
| --- | --- |
| `fade` | The old digit holds while the new one fades up quickly, so it never dims to two half-faded digits. |
| `roll` | Digits roll through a soft-edged window, up when the value rises and down when it falls, with a slight overshoot. |
| `flip` | Each digit is a split-flap tile: the top half folds down toward you, then the bottom half settles. Tiles are opaque, so set `--an-flip-surface` on a parent with its own background (see [Theming](#theming)). |

## Fit to the container

`fit` sizes the number to the inline size of its nearest ancestor with `container-type: inline-size`, never larger than the inherited font size. More digits step the size down smoothly, and a leaving digit keeps its room until it has gone.

```tsx
<div style={{ containerType: 'inline-size', font: '700 96px system-ui' }}>
  <AnimatedNumber value={points} variant="flip" fit />
</div>
```

<picture>
  <source srcset="https://raw.githubusercontent.com/present-day/animated-number/main/docs/images/fit.webp" type="image/webp" />
  <img src="https://raw.githubusercontent.com/present-day/animated-number/main/docs/images/fit.gif" width="392" alt="A dashed box narrows from wide to narrow and back; the flip number 123456 inside it shrinks to stay within the box as it narrows and grows back as it widens" />
</picture>

Without such an ancestor, `fit` sizes against the viewport.

## Props

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `value` | `number` | | The integer to show. Negative values and 0 work. |
| `variant` | `"fade" \| "roll" \| "flip"` | | How a changing digit animates |
| `durationMs` | `number` | `--an-duration`, else `450` | How long one change takes, in milliseconds |
| `fit` | `boolean` | `false` | Shrink to the container (see above) |
| `className` | `string` | | Added to the root `span` |

The number inherits `font`, `color` and `letter-spacing` from its parent; style that parent rather than the component.

## Theming

Set these on any ancestor, or on the number through `className`:

| Token | Default | Effect |
| --- | --- | --- |
| `--an-duration` | `450ms` | Length of one change. The `durationMs` prop wins when set. |
| `--an-flip-surface` | `Canvas` | The color behind a `flip` number. Tiles are mixed from it and the text color. |
| `--an-flip-tile` | `color-mix(in srgb, currentColor 12%, var(--an-flip-surface))` | The tile color itself, if you'd rather set it outright |
| `--an-flip-hinge` | `max(1px, 0.014em)` | The gap between a tile's two halves |
| `--an-flip-radius` | `0.08em` | Tile corner radius |

`Canvas` follows the inherited `color-scheme`, so on a plain page in light or dark mode the tiles look right with no setup. When the number sits on a card or tile with its own background, tell it what that background is:

```css
.score-card {
  background: #1d4ed8;
  color: white;
  --an-flip-surface: #1d4ed8;
}
```

Tokens starting with `--_an-` are private and may change.

## In the wild: Cue Quest's scoreboard

<picture>
  <source srcset="https://raw.githubusercontent.com/present-day/animated-number/main/docs/images/in-the-wild.webp" type="image/webp" />
  <img src="https://raw.githubusercontent.com/present-day/animated-number/main/docs/images/in-the-wild.gif" width="720" alt="Cue Quest's match scoreboard in light and dark mode side by side: a green score card's flip number counts up 8, 9, 10, 11 as the plus button is tapped, while the other player's card holds at 4" />
</picture>

## Accessibility

- **One readable value**: the root holds a visually hidden copy of the plain value; every animated piece is `aria-hidden`, so screen readers never read "1 0 9" mid-change.
- **Reduced motion**: under `prefers-reduced-motion: reduce` digits swap in place with no animation, including `fit`'s resize.
- **No surprise motion**: the first render never animates, so a page that loads with a score of 42 shows 42.

## Server rendering

The first render is the same on the server and the client, so it hydrates without a mismatch, and reduced motion is read only after hydration.

## Development

```bash
bun run storybook   # http://localhost:6006 (toolbar: Theme)
bun run test
bun run build
bunx playwright install --with-deps   # once, for the e2e browsers
bun run test:e2e    # Chromium, Firefox and WebKit, against the build
bun run test:size   # gzipped size against the budget in scripts/size.mjs
```

The README animations are frame-by-frame captures of the Storybook stories, at 2x.

## Publishing (maintainers)

Commits on `main` that start with `fix:` or `feat:` keep a release pull request open, with the next version and `CHANGELOG.md`. Merging it tags the release and publishes it from the same `publish-npm.yml` run, through npm trusted publishing (OIDC, no token). The release pull request is opened by GitHub Actions, so CI does not run on it; `main` has already passed. A `vX.Y.Z` tag pushed by hand still publishes.

## License

[MIT](./LICENSE) © [Present Day](https://presentday.io)
