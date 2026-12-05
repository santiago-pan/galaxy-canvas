# galaxy-canvas

The source of my homepage, [home.pancarneiro.com](https://home.pancarneiro.com): a 3D starfield you can fly through, with a short profile card on top.

![The homepage: the profile card over the starfield, with a nebula and the speed panel](./demo.png)

## Flying

| Key | Action |
| --- | --- |
| <kbd>←</kbd> <kbd>→</kbd> | Turn left / right |
| <kbd>↑</kbd> <kbd>↓</kbd> | Pitch up / down |
| <kbd>A</kbd> <kbd>D</kbd> | Roll left / right |
| <kbd>W</kbd> <kbd>S</kbd> | Faster / slower |

The profile card folds down once you start flying; "More about me" opens it again. On touch screens the starfield just drifts and the key help is hidden. With "reduce motion" turned on in the system settings, the ship starts at a standstill.

## How it works

Everything is drawn by hand on a 2D `<canvas>`, with no 3D or animation library.

- **Stars:** 6,000 points live in a cube around the camera. Moving forward shifts them towards you, and a star that leaves the cube wraps round to the far side, so the field never runs out. Stars fade with distance, so the wrap is invisible.
- **Camera:** three unit vectors (forward, right, up) that the arrow keys and A/D rotate. They are re-orthonormalised every frame, so rounding errors never skew the view.
- **Projection:** a plain perspective divide with a 70° field of view, scaled for high-DPI screens.
- **Speed:** the throttle eases towards its target and maps to speed on a curve, so the low end is fine-grained. At speed, stars stretch into streaks.
- **Sky:** nebula photos sit on a distant sphere as feathered billboards, blended additively. The brightest 250 stars get glow sprites.

The main code is in [`src/FlightGalaxy.tsx`](src/FlightGalaxy.tsx) for the starfield and [`src/ProfileCard.tsx`](src/ProfileCard.tsx) for the card.

## Running it

It is a Create React App project with TypeScript. You need Node and Yarn.

```bash
yarn install
yarn start      # dev server at http://localhost:3000
yarn test       # tests
yarn build      # production build in build/
```

`npm run deploy` builds the site, syncs it to the S3 bucket behind the domain and invalidates the CloudFront cache. It needs the matching AWS credentials, so it only works for me.
