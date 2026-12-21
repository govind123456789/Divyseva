// Mandana Smriti: deterministic generative mandala geometry.
// Plain JS (no imports) so the same code runs in the Next.js app (SVG) and in the
// p5.js viewer (docs/art/mandana-viewer.html is built from this file).
// Output: { size, lines: [{ pts: [[x,y],...], closed, w, o }], dots: [{ x, y, r, o }] }

export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Periodic 1D value noise on the circle: smooth, seeded, wraps at 2π. */
function makeRingNoise(rand, cells) {
  const v = Array.from({ length: cells }, () => rand() * 2 - 1);
  return function (theta) {
    const x = (((theta / (Math.PI * 2)) % 1) + 1) % 1 * cells;
    const i = Math.floor(x);
    const f = x - i;
    const s = f * f * (3 - 2 * f);
    return v[i % cells] * (1 - s) + v[(i + 1) % cells] * s;
  };
}

const MOTIFS = ["petals", "scallops", "lattice", "leaves", "dots"];

/**
 * @param {number} seed
 * @param {{ size?: number, breath?: number, density?: number, rings?: number }} [opts]
 */
export function mandana(seed, opts = {}) {
  const size = opts.size ?? 600;
  const breath = opts.breath ?? 1; // hand wobble, 0 = printed, 2 = loose
  const density = opts.density ?? 1; // motif repetitions per ring
  const rand = mulberry32(seed);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];

  const c = size / 2;
  const R = size * 0.46;
  const k = pick([8, 8, 12, 12, 16]);
  const ringCount = opts.rings ?? 4 + Math.floor(rand() * 3); // 4–6 motif rings
  const lines = [];
  const dots = [];

  // Ring radii: start outside the central lotus, grow by a ratio drifting around φ^(1/2).
  const inner = R * 0.14;
  const ratios = Array.from({ length: ringCount }, () => 1.27 + (rand() - 0.5) * 0.12);
  const total = ratios.reduce((a, r) => a * r, 1);
  const scale = Math.pow((R * 0.9) / inner / total, 1 / ringCount);
  const radii = [inner];
  for (const r of ratios) radii.push(radii[radii.length - 1] * r * scale);

  // Hand noise, one field per ring so neighbouring rings breathe differently.
  const wobble = (ring, theta, r) => {
    const n = ring.noise(theta);
    return r + n * breath * size * 0.0045;
  };
  const polar = (r, t) => [c + r * Math.cos(t), c + r * Math.sin(t)];
  const weight = (i) => (size / 600) * (2.2 - (i / ringCount) * 1.3);

  /** A guide circle, sampled finely so the wobble shows. */
  function circle(ring, r, w, o) {
    const pts = [];
    const n = 180;
    for (let j = 0; j < n; j++) {
      const t = (j / n) * Math.PI * 2;
      pts.push(polar(wobble(ring, t, r), t));
    }
    lines.push({ pts, closed: true, w, o });
  }

  /** Cubic Bézier sampled into points, in polar coordinates (r, t) per control point. */
  function curve(ring, p0, p1, p2, p3, samples, w, o) {
    const pts = [];
    for (let j = 0; j <= samples; j++) {
      const u = j / samples;
      const a = (1 - u) ** 3, b = 3 * u * (1 - u) ** 2, cc = 3 * u * u * (1 - u), d = u ** 3;
      const r = a * p0[0] + b * p1[0] + cc * p2[0] + d * p3[0];
      const t = a * p0[1] + b * p1[1] + cc * p2[1] + d * p3[1];
      pts.push(polar(wobble(ring, t, r), t));
    }
    lines.push({ pts, closed: false, w, o });
  }

  // Centre: bindu and a small lotus.
  const lotusRing = { noise: makeRingNoise(rand, 7) };
  dots.push({ x: c, y: c, r: size * 0.012, o: 0.95 });
  const lotusN = 8;
  for (let p = 0; p < lotusN; p++) {
    const t0 = (p / lotusN) * Math.PI * 2;
    const half = Math.PI / lotusN;
    curve(lotusRing, [inner * 0.25, t0 - half * 0.9], [inner * 0.95, t0 - half * 0.6], [inner * 0.95, t0 + half * 0.6], [inner * 0.25, t0 + half * 0.9], 24, weight(0), 0.85);
  }
  circle(lotusRing, inner, weight(0) * 0.8, 0.7);

  let last = "";
  for (let i = 0; i < ringCount; i++) {
    const r0 = radii[i];
    const r1 = radii[i + 1];
    const band = r1 - r0;
    const ring = { noise: makeRingNoise(rand, 5 + Math.floor(rand() * 6)) };
    let motif = pick(MOTIFS);
    if (motif === last) motif = MOTIFS[(MOTIFS.indexOf(motif) + 1) % MOTIFS.length];
    last = motif;
    const reps = k * Math.max(1, Math.round((1 + Math.floor(i / 2)) * density));
    const step = (Math.PI * 2) / reps;
    const offset = i % 2 ? step / 2 : 0;
    const w = weight(i);

    for (let m = 0; m < reps; m++) {
      const t = offset + m * step;
      if (motif === "petals") {
        curve(ring, [r0, t - step * 0.48], [r0 + band * 1.0, t - step * 0.5], [r0 + band * 1.0, t + step * 0.5], [r0, t + step * 0.48], 28, w, 0.9);
        if (band > size * 0.035) curve(ring, [r0 + band * 0.15, t - step * 0.2], [r0 + band * 0.7, t - step * 0.22], [r0 + band * 0.7, t + step * 0.22], [r0 + band * 0.15, t + step * 0.2], 18, w * 0.6, 0.6);
      } else if (motif === "scallops") {
        curve(ring, [r1, t - step / 2], [r0 + band * 0.1, t - step * 0.32], [r0 + band * 0.1, t + step * 0.32], [r1, t + step / 2], 24, w, 0.85);
        dots.push({ ...pointObj(polar(r0 + band * 0.55, t)), r: w * 1.1, o: 0.75 });
      } else if (motif === "lattice") {
        curve(ring, [r0, t], [r0 + band * 0.33, t + step * 0.17], [r0 + band * 0.66, t + step * 0.33], [r1, t + step * 0.5], 10, w * 0.8, 0.7);
        curve(ring, [r1, t + step * 0.5], [r0 + band * 0.66, t + step * 0.67], [r0 + band * 0.33, t + step * 0.83], [r0, t + step], 10, w * 0.8, 0.7);
      } else if (motif === "leaves") {
        const mid = t;
        curve(ring, [r0 + band * 0.1, mid], [r0 + band * 0.5, mid - step * 0.42], [r0 + band * 0.8, mid - step * 0.18], [r1 - band * 0.05, mid], 20, w, 0.85);
        curve(ring, [r0 + band * 0.1, mid], [r0 + band * 0.5, mid + step * 0.42], [r0 + band * 0.8, mid + step * 0.18], [r1 - band * 0.05, mid], 20, w, 0.85);
        curve(ring, [r0 + band * 0.18, mid], [r0 + band * 0.4, mid], [r0 + band * 0.6, mid], [r1 - band * 0.2, mid], 6, w * 0.5, 0.55);
      } else {
        // Wide bands get more rows and a denser rosary so they never read as empty.
        const rows = band > size * 0.07 ? 3 : band > size * 0.04 ? 2 : 1;
        const sub = band > size * 0.07 ? 2 : 1;
        for (let s2 = 0; s2 < sub; s2++) {
          for (let rr = 0; rr < rows; rr++) {
            const rad = r0 + band * ((rr + 0.5) / rows);
            const tt = t + (s2 * step) / sub + (rr % 2 ? step / (2 * sub) : 0);
            dots.push({ ...pointObj(polar(wobble(ring, tt, rad), tt)), r: w * (1.5 - Math.abs(rr - (rows - 1) / 2) * 0.45), o: 0.85 });
          }
        }
      }
    }
    circle(ring, r1, w * 0.7, 0.55);
  }

  // Boundary: a rosary of 108 dots.
  const edge = { noise: makeRingNoise(rand, 9) };
  const rEdge = radii[radii.length - 1] + R * 0.05;
  for (let m = 0; m < 108; m++) {
    const t = (m / 108) * Math.PI * 2;
    dots.push({ ...pointObj(polar(wobble(edge, t, rEdge), t)), r: (size / 600) * (m % 27 === 0 ? 2.6 : 1.5), o: 0.8 });
  }

  return { size, k, ringCount, lines, dots };
}

function pointObj(p) {
  return { x: p[0], y: p[1] };
}
