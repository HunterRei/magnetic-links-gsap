# magnetic-links-gsap

[![npm version](https://img.shields.io/npm/v/magnetic-links-gsap.svg)](https://www.npmjs.com/package/magnetic-links-gsap)
[![license](https://img.shields.io/npm/l/magnetic-links-gsap.svg)](./LICENSE)

A configurable magnetic-pull hover effect for links, buttons, and nav items — built on [GSAP](https://gsap.com).

Two layers move independently: the element itself pulls toward the cursor, and the content inside it pulls *slightly more*, creating the parallax feel used on a lot of high-end agency sites.

<!-- Add a demo GIF here — drag the file into a GitHub issue comment, copy the generated URL, and drop it in below.
![magnetic-links-gsap demo](URL_HERE)
-->

## Install

```bash
npm install magnetic-links-gsap gsap
```

`gsap` is a peer dependency — you bring your own version, so the package stays tiny and never conflicts with a GSAP install you already have (including GSAP plugins/ScrollTrigger elsewhere in your project).

## Usage

```js
import { createMagneticLinks } from 'magnetic-links-gsap';

createMagneticLinks('.magnetic-link', {
  strength: 0.4,       // how far the element itself moves, 0–1
  innerStrength: 0.65, // how far the inner text/icon moves — keep higher than `strength`
  tilt: 8,             // subtle rotation in degrees as it moves horizontally
});
```

Works with a selector string, a single element, or a list of elements:

```js
createMagneticLinks(document.querySelector('#cta'), {
  strength: 0.5,
  radius: 100,       // activates within 100px of the element, not just on direct hover
  hoverScale: 1.06,  // gentle scale bump while active
});
```

### Cleanup (SPAs / React / Vue)

```js
const instance = createMagneticLinks('.magnetic-link');
// later, e.g. on unmount:
instance.destroy();
```

### Options

| Option | Default | Description |
|---|---|---|
| `strength` | `0.4` | How far the element moves toward the cursor (0–1) |
| `innerStrength` | `0.65` | How far the inner content moves — the parallax layer |
| `radius` | `undefined` | Activation radius in px from center. Omit to require direct hover |
| `duration` | `0.5` | Follow tween duration (seconds) |
| `ease` | `'power3.out'` | Ease while following the cursor |
| `releaseDuration` | `0.9` | Snap-back tween duration on mouse leave |
| `releaseEase` | `'elastic.out(1, 0.4)'` | Snap-back ease — this is what gives the "magnetic" feel |
| `hoverScale` | `1` | Optional scale-up while active |
| `tilt` | `0` | Optional subtle rotation (degrees) based on horizontal pull |
| `innerSelector` | `undefined` | Custom selector for the inner moving layer (auto-wraps content if omitted) |

## Demo

```bash
npm install
npm run build
```

Then open `demo/index.html` — one example uses direct-hover activation, the other uses radius-based activation with a scale bump.

## Development

```bash
npm install
npm run build   # builds ESM + CJS bundles with type declarations via tsup
```

Written in TypeScript. CI builds the package on every push and pull request to `main`, so a broken build is caught before release. Publishing is automated — pushing a version tag builds and publishes to npm via GitHub Actions.

## License

MIT
