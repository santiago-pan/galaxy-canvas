import { useEffect, useRef } from "react";
import "./FlightGalaxy.css";

// Free-flight version of the galaxy: the camera sits at the origin and the
// stars move around it. Arrows steer (yaw and pitch in the camera's own
// frame, so you can loop freely), A and D roll, W and S change the throttle.

type Vec3 = [number, number, number];

type SkyObject = {
  dir: Vec3; // unit vector pointing at the object (it is infinitely far away)
  up: Vec3; // unit vector perpendicular to dir: where the image's top points
  size: number; // width at unit distance, in the same units as the projection
  alpha: number;
  additive: boolean;
  texture: CanvasImageSource;
  aspect: number; // height / width
};

const STAR_SPRITES = [
  "star1.png",
  "star2.png",
  "star3.png",
  "star4.png",
  "star5.png",
  "star6.png",
];

const STAR_COUNT = 6000;
const BRIGHT_STARS = 250; // this many stars also get a glow sprite
const MAX_GLOW = 120; // largest glow sprite, in pixels
const FIELD = 2000; // stars live in a cube of side 2 * FIELD around the camera
const NEAR = 0.5;
const MAX_SPEED = 2400; // world units per second at full throttle
const START_THROTTLE = 0.22;
const THROTTLE_RATE = 0.35; // throttle change per second while W or S is held
const SPEED_RESPONSE = 2.5; // how quickly the speed follows the throttle
const TURN_RATE = 1.0; // radians per second at full input
const ROLL_RATE = 1.4; // radians per second while A or D is held
const TURN_RESPONSE = 5; // how quickly turning follows the arrow keys
const STREAK_TIME = 0.05; // seconds of motion each star streak shows
const MAX_STAR_RADIUS = 3.5;
const FOV = (70 * Math.PI) / 180;

const COLOURS = [
  "#ffffe0",
  "#e0ffff",
  "#f8f8ff",
  "#ffffff",
  "#ffd700",
  "#ffff00",
  "#cfe3ff",
  "#ffd2b0",
];

const STEER_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "KeyW",
  "KeyS",
  "KeyA",
  "KeyD",
]);

function imageUrl(name: string) {
  return `${process.env.PUBLIC_URL}/images/${name}`;
}

function speedFor(throttle: number) {
  return MAX_SPEED * throttle ** 2.5;
}

function dot(a: Vec3, b: Vec3) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function normalize(a: Vec3): Vec3 {
  const len = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / len, a[1] / len, a[2] / len];
}

// Rotates a towards b, in place, inside the plane they span.
function turn(a: Vec3, b: Vec3, angle: number) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  for (let k = 0; k < 3; k++) {
    const ak = a[k];
    const bk = b[k];
    a[k] = ak * c + bk * s;
    b[k] = bk * c - ak * s;
  }
}

function randomDir(): Vec3 {
  const z = Math.random() * 2 - 1;
  const t = Math.random() * 2 * Math.PI;
  const r = Math.sqrt(1 - z * z);
  return [r * Math.cos(t), r * Math.sin(t), z];
}

// A random unit vector perpendicular to n.
function randomUp(n: Vec3): Vec3 {
  const helper: Vec3 = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const d = dot(helper, n);
  const t = normalize([
    helper[0] - d * n[0],
    helper[1] - d * n[1],
    helper[2] - d * n[2],
  ]);
  const b = cross(n, t);
  const phi = (Math.random() - 0.5) * Math.PI;
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  return [t[0] * c + b[0] * s, t[1] * c + b[1] * s, t[2] * c + b[2] * s];
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

// Fades a rectangular photo out towards its edges so it blends into space.
function feather(image: HTMLImageElement, maxWidth = 1024) {
  const scale = Math.min(1, maxWidth / image.width);
  const w = Math.round(image.width * scale);
  const h = Math.round(image.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d");
  if (!g) {
    return canvas;
  }
  g.drawImage(image, 0, 0, w, h);
  g.globalCompositeOperation = "destination-in";
  g.translate(w / 2, h / 2);
  g.scale(w / 2, h / 2);
  const gradient = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, "rgba(0,0,0,1)");
  gradient.addColorStop(0.5, "rgba(0,0,0,0.75)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gradient;
  g.fillRect(-1, -1, 2, 2);
  return canvas;
}

async function loadSky(): Promise<SkyObject[]> {
  const [n1, n3, n4, n5, sun] = await Promise.all(
    [
      "nebula.jpeg",
      "nebula3.jpeg",
      "nebula4.jpeg",
      "nebula5.jpeg",
      "sun2.png",
    ].map((name) => loadImage(imageUrl(name)))
  );

  const sky: SkyObject[] = [];
  const nebulas = [n5, n1, n4, n3];
  nebulas.forEach((image, i) => {
    if (!image) {
      return;
    }
    // Put the first nebula just off the starting view so there is
    // something to fly towards; scatter the rest.
    const dir = i === 0 ? normalize([0.3, 0.12, 1]) : randomDir();
    sky.push({
      dir,
      up: i === 0 ? [0, 1, 0] : randomUp(dir),
      size: 1.4 + Math.random() * 0.8,
      alpha: 0.6,
      additive: true,
      texture: feather(image),
      aspect: image.height / image.width,
    });
  });
  if (sun) {
    sky.push({
      dir: normalize([-0.7, 0.25, 0.8]),
      up: [0, 1, 0],
      size: 0.12,
      alpha: 1,
      additive: true,
      texture: sun,
      aspect: sun.height / sun.width,
    });
  }
  return sky;
}

async function loadStarSprites(): Promise<HTMLImageElement[]> {
  const images = await Promise.all(
    STAR_SPRITES.map((name) => loadImage(imageUrl(name)))
  );
  return images.filter((image): image is HTMLImageElement => image !== null);
}

export default function FlightGalaxy() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const speedFillRef = useRef<HTMLDivElement | null>(null);
  const speedTextRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      return;
    }

    // Stars, in camera-centred world coordinates.
    const pos = new Float32Array(STAR_COUNT * 3);
    const sizes = new Float32Array(STAR_COUNT);
    const brightness = new Float32Array(STAR_COUNT);
    const colours: string[] = [];
    for (let i = 0; i < STAR_COUNT; i++) {
      pos[i * 3] = (Math.random() * 2 - 1) * FIELD;
      pos[i * 3 + 1] = (Math.random() * 2 - 1) * FIELD;
      pos[i * 3 + 2] = (Math.random() * 2 - 1) * FIELD;
      sizes[i] = 0.8 + Math.random() * 1.4;
      brightness[i] = 0.55 + Math.random() * 0.45;
      colours.push(COLOURS[Math.floor(Math.random() * COLOURS.length)]);
    }

    // Camera frame: forward, right, up.
    let f: Vec3 = [0, 0, 1];
    let r: Vec3 = [1, 0, 0];
    let u: Vec3 = [0, 1, 0];

    let throttle = START_THROTTLE;
    let speed = speedFor(throttle);
    let yawVel = 0;
    let pitchVel = 0;
    let rollVel = 0;

    let sky: SkyObject[] = [];
    let sprites: HTMLImageElement[] = [];
    let cancelled = false;
    loadSky().then((loaded) => {
      if (!cancelled) sky = loaded;
    });
    loadStarSprites().then((loaded) => {
      if (!cancelled) sprites = loaded;
    });
    const spriteOf = Array.from({ length: BRIGHT_STARS }, () =>
      Math.floor(Math.random() * STAR_SPRITES.length)
    );

    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (STEER_KEYS.has(e.code)) {
        keys.add(e.code);
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };
    const onBlur = () => keys.clear();

    let width = 0;
    let height = 0;
    let focal = 1;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      focal = (0.5 * Math.min(width, height)) / Math.tan(FOV / 2);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    window.addEventListener("resize", resize);
    resize();

    let lastShownThrottle = -1;
    const updateHud = () => {
      if (Math.abs(throttle - lastShownThrottle) < 0.002) {
        return;
      }
      lastShownThrottle = throttle;
      if (speedFillRef.current) {
        speedFillRef.current.style.width = `${(throttle * 100).toFixed(1)}%`;
      }
      if (speedTextRef.current) {
        speedTextRef.current.textContent = `${Math.round(throttle * 100)}%`;
      }
    };

    const step = (dt: number) => {
      // Throttle and speed.
      if (keys.has("KeyW")) throttle += THROTTLE_RATE * dt;
      if (keys.has("KeyS")) throttle -= THROTTLE_RATE * dt;
      throttle = Math.min(1, Math.max(0, throttle));
      speed += (speedFor(throttle) - speed) * Math.min(1, SPEED_RESPONSE * dt);

      // Steering, eased so turns start and stop smoothly.
      const yawIn =
        (keys.has("ArrowRight") ? 1 : 0) - (keys.has("ArrowLeft") ? 1 : 0);
      const pitchIn =
        (keys.has("ArrowUp") ? 1 : 0) - (keys.has("ArrowDown") ? 1 : 0);
      const rollIn = (keys.has("KeyD") ? 1 : 0) - (keys.has("KeyA") ? 1 : 0);
      const ease = Math.min(1, TURN_RESPONSE * dt);
      yawVel += (yawIn * TURN_RATE - yawVel) * ease;
      pitchVel += (pitchIn * TURN_RATE - pitchVel) * ease;
      rollVel += (rollIn * ROLL_RATE - rollVel) * ease;
      turn(f, r, yawVel * dt);
      turn(f, u, pitchVel * dt);
      // Rolling right tips the up vector towards the right.
      turn(u, r, rollVel * dt);

      // Keep the frame orthonormal despite rounding drift.
      f = normalize(f);
      const rf = dot(r, f);
      r = normalize([r[0] - rf * f[0], r[1] - rf * f[1], r[2] - rf * f[2]]);
      u = cross(f, r);

      // Move the stars past the camera, wrapping them round the cube.
      const move = speed * dt;
      const mx = f[0] * move;
      const my = f[1] * move;
      const mz = f[2] * move;
      const span = 2 * FIELD;
      for (let j = 0; j < pos.length; j += 3) {
        let x = pos[j] - mx;
        let y = pos[j + 1] - my;
        let z = pos[j + 2] - mz;
        if (x > FIELD) x -= span;
        else if (x < -FIELD) x += span;
        if (y > FIELD) y -= span;
        else if (y < -FIELD) y += span;
        if (z > FIELD) z -= span;
        else if (z < -FIELD) z += span;
        pos[j] = x;
        pos[j + 1] = y;
        pos[j + 2] = z;
      }
    };

    const drawSky = (cx: number, cy: number) => {
      for (const o of sky) {
        const z = dot(o.dir, f);
        if (z < 0.1) {
          continue;
        }
        const k = focal / z;
        const sx = cx + dot(o.dir, r) * k;
        const sy = cy - dot(o.dir, u) * k;
        const w = o.size * k;
        const h = w * o.aspect;
        const reach = Math.hypot(w, h) / 2;
        if (
          sx + reach < 0 ||
          sx - reach > width ||
          sy + reach < 0 ||
          sy - reach > height
        ) {
          continue;
        }
        // Fade objects out as they swing towards the edge of the view,
        // where the projection stretches them.
        const edgeFade = Math.min(1, (z - 0.1) / 0.3);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(Math.atan2(dot(o.up, r), dot(o.up, u)));
        ctx.globalAlpha = o.alpha * edgeFade;
        ctx.globalCompositeOperation = o.additive ? "lighter" : "source-over";
        ctx.drawImage(o.texture, -w / 2, -h / 2, w, h);
        ctx.restore();
      }
    };

    const drawStars = (cx: number, cy: number) => {
      const [f0, f1, f2] = f;
      const [r0, r1, r2] = r;
      const [u0, u1, u2] = u;
      const streak = speed * STREAK_TIME;
      const fieldSq = FIELD * FIELD;
      const glows: { x: number; y: number; size: number; alpha: number; sprite: number }[] = [];
      ctx.lineCap = "round";
      for (let i = 0; i < STAR_COUNT; i++) {
        const j = i * 3;
        const x = pos[j];
        const y = pos[j + 1];
        const z = pos[j + 2];
        const depth = x * f0 + y * f1 + z * f2;
        if (depth < NEAR) {
          continue;
        }
        const distSq = x * x + y * y + z * z;
        if (distSq >= fieldSq) {
          continue;
        }
        const camX = x * r0 + y * r1 + z * r2;
        const camY = x * u0 + y * u1 + z * u2;
        const k = focal / depth;
        const sx = cx + camX * k;
        const sy = cy - camY * k;
        if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) {
          continue;
        }
        // Fade with distance so stars wrapping round the cube never pop.
        const fade = 1 - Math.sqrt(distSq) / FIELD;
        const radius = Math.min(MAX_STAR_RADIUS, Math.max(0.4, sizes[i] * k));
        ctx.globalAlpha = fade * fade * brightness[i];

        // Where the star was a moment ago, for a motion streak.
        const kTail = focal / Math.max(NEAR, depth + streak);
        const tx = cx + camX * kTail;
        const ty = cy - camY * kTail;
        if (Math.abs(sx - tx) + Math.abs(sy - ty) > 1.5) {
          ctx.strokeStyle = colours[i];
          ctx.lineWidth = radius * 1.4;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(sx, sy);
          ctx.stroke();
        } else {
          ctx.fillStyle = colours[i];
          if (radius < 1.2) {
            ctx.fillRect(sx - radius, sy - radius, radius * 2, radius * 2);
          } else {
            ctx.beginPath();
            ctx.arc(sx, sy, radius, 0, 2 * Math.PI);
            ctx.fill();
          }
        }

        if (i < BRIGHT_STARS && sprites.length > 0) {
          glows.push({
            x: sx,
            y: sy,
            size: Math.min(MAX_GLOW, Math.max(16, sizes[i] * k * 40)),
            alpha: Math.min(1, fade * 1.4),
            sprite: spriteOf[i] % sprites.length,
          });
        }
      }

      // Glow sprites for the bright stars, added on top as light.
      ctx.globalCompositeOperation = "lighter";
      for (const g of glows) {
        ctx.globalAlpha = g.alpha;
        ctx.drawImage(
          sprites[g.sprite],
          g.x - g.size / 2,
          g.y - g.size / 2,
          g.size,
          g.size
        );
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
    };

    let frameId = 0;
    let last = performance.now();
    const frame = (now: number) => {
      // Clamp dt so a backgrounded tab doesn't jump on return.
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      step(dt);

      const cx = width / 2;
      const cy = height / 2;
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#02030a";
      ctx.fillRect(0, 0, width, height);
      drawSky(cx, cy);
      ctx.globalCompositeOperation = "source-over";
      drawStars(cx, cy);
      updateHud();

      frameId = requestAnimationFrame(frame);
    };
    frameId = requestAnimationFrame(frame);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className="flight">
      <canvas ref={canvasRef} />
      <div className="flight-reticle" aria-hidden="true" />
      <div className="flight-card">
        <h1>Santiago Pan Carneiro</h1>
        <p>A randomly generated galaxy, rendered on canvas.</p>
        <div className="flight-links">
          <a
            href="https://www.linkedin.com/in/santiagopancarneiro"
            rel="noreferrer"
            target="_blank"
          >
            LinkedIn
          </a>
          <a
            href="https://github.com/santiago-pan"
            rel="noreferrer"
            target="_blank"
          >
            GitHub
          </a>
        </div>
      </div>
      <div className="flight-hud">
        <div className="flight-speed">
          <span>Speed</span>
          <span ref={speedTextRef} />
        </div>
        <div className="flight-speed-track">
          <div className="flight-speed-fill" ref={speedFillRef} />
        </div>
        <p className="flight-help">
          <kbd>←</kbd>
          <kbd>↑</kbd>
          <kbd>↓</kbd>
          <kbd>→</kbd> steer
          <br />
          <kbd>A</kbd>
          <kbd>D</kbd> spin
          <br />
          <kbd>W</kbd> faster · <kbd>S</kbd> slower
        </p>
      </div>
    </div>
  );
}
