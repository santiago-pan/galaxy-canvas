# galaxy-canvas

The source of my homepage and portfolio, [pancarneiro.com](https://pancarneiro.com): a 3D starfield you can fly through, behind a page about my work, the products I build and my career.

![The homepage: my name and status card over the starfield](./demo.png)

## Flying

| Key | Action |
| --- | --- |
| <kbd>←</kbd> <kbd>→</kbd> | Turn left / right |
| <kbd>↑</kbd> <kbd>↓</kbd> | Pitch up / down |
| <kbd>A</kbd> <kbd>D</kbd> | Roll left / right |
| <kbd>W</kbd> <kbd>S</kbd> | Faster / slower |

The keys only fly the ship while the top of the page is on screen; further down, the arrow keys scroll the page as usual. The speed bar and key help live in the status card. On touch screens the starfield just drifts and the key help is hidden. With "reduce motion" turned on in the system settings, the ship starts at a standstill.

## How it works

Everything is drawn by hand on a 2D `<canvas>`, with no 3D or animation library.

- **Stars:** 6,000 points live in a cube around the camera. Moving forward shifts them towards you, and a star that leaves the cube wraps round to the far side, so the field never runs out. Stars fade with distance, so the wrap is invisible.
- **Camera:** three unit vectors (forward, right, up) that the arrow keys and A/D rotate. They are re-orthonormalised every frame, so rounding errors never skew the view.
- **Projection:** a plain perspective divide with a 70° field of view, scaled for high-DPI screens.
- **Speed:** the throttle eases towards its target and maps to speed on a curve, so the low end is fine-grained. At speed, stars stretch into streaks.
- **Sky:** nebula photos sit on a distant sphere as feathered billboards, blended additively. The brightest 250 stars get glow sprites.

The main code is in [`src/FlightGalaxy.tsx`](src/FlightGalaxy.tsx) for the starfield and [`src/Page.tsx`](src/Page.tsx) for the page. Project screenshots are in `public/images/work/`.

## Running it

It is a Create React App project with TypeScript. You need Node and Yarn.

```bash
yarn install
yarn start      # dev server at http://localhost:3000
yarn test       # tests
yarn build      # production build in build/
```

`npm run deploy` builds the site, syncs it to the S3 bucket behind the domain and invalidates the CloudFront cache. It needs the matching AWS credentials, so it only works for me.
