// Veil Tower cinema motion — pure, deterministic, node-testable.
// 150s x2 tour, 9 acts. Endpoints are the locked Neon poses; between them a
// Catmull-Rom spline through neighbouring endpoints enriches the path while
// passing exactly through every endpoint. Micro-breathing is a seeded
// deterministic sum of sines with envelope 0 at t=0, t=DUR and every act
// boundary, so hero lock frames are exact. All output clamped.
export const DUR = 150;
export const CLAMPS = { yaw: 15, pitch: 6, rMin: 1.8, rMax: 4.79, pyMin: -0.45, pyMax: 0.55 };
const cubic = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const quint = t => t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
// [t0,t1,holdStart,holdEnd,ease,from,to,title,caption]
export const ACTS = [
  [0, 12.5, 2.5, 0, cubic, [0, 0, 3.9908, 0], [-5, 0.8, 3.55, 0.05], 'THE DUSK MONOLITH', '1.24 million Gaussians. Sculpted silver-blue membrane rising over rain-slicked dusk asphalt.'],
  [12.5, 30, 0, 0, quint, [-5, 0.8, 3.55, 0.05], [13.5, 2.5, 3.15, 0.18], 'PARALLAX & TRANSLUCENT FOLDS', 'True 3D parallax — overlapping silver-blue veil surfaces separate cleanly across depth.'],
  [30, 47.5, 0, 0, cubic, [13.5, 2.5, 3.15, 0.18], [7.5, 3.8, 2.45, 0.28], 'RECESSED GLAZING & AMBER CORE', 'Warm-lit interior floors and dark mullions sit genuinely recessed behind the outer shroud.'],
  [47.5, 65, 0, 0, cubic, [7.5, 3.8, 2.45, 0.28], [-3.5, 5.5, 2.60, 0.55], 'THE POINTED CROWN', 'Razor-sharp asymmetrical apex against native 42.1 dB 3DGS dusk sky — zero skybox substitution.'],
  [65, 82.5, 0, 0, cubic, [-3.5, 5.5, 2.60, 0.55], [-13.5, 0.5, 2.85, -0.05], 'SCULPTURAL CASCADE', 'Descending the interlocking mid-tier setbacks where flowing membrane meets structural glass.'],
  [82.5, 102.5, 0, 0, quint, [-13.5, 0.5, 2.85, -0.05], [4, -3.8, 1.95, -0.32], 'THE FIBROUS PODIUM', 'Zero small-Gaussian pruning — branching translucent ribs and warm lobby light preserved intact.'],
  [102.5, 120, 0, 0, cubic, [4, -3.8, 1.95, -0.32], [-12.5, -5.5, 3.40, -0.42], 'WET ASPHALT & CITY MIRROR', 'Full SH3 view-dependent speculars — wet-road reflections shift naturally with every camera angle.'],
  [120, 135, 0, 0, cubic, [-12.5, -5.5, 3.40, -0.42], [10, -1.5, 4.65, -0.10], 'FULL SILHOUETTE PANORAMA', 'Stepping back to the outer orbit envelope — crown to wet street framed in one continuous volume.'],
  [135, 150, 0, 2.5, quint, [10, -1.5, 4.65, -0.10], [0, 0, 3.9908, 0], 'RETURN TO HERO LOCK', 'Hero Lock restored — exact 1143×2055 architectural design authority.']
];
export const HERO_POSE = [0, 0, 3.9908, 0];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const clampPose = p => [
  clamp(p[0], -CLAMPS.yaw, CLAMPS.yaw), clamp(p[1], -CLAMPS.pitch, CLAMPS.pitch),
  clamp(p[2], CLAMPS.rMin, CLAMPS.rMax), clamp(p[3], CLAMPS.pyMin, CLAMPS.pyMax)];

// Catmull-Rom (centripetal-free, tension 0.5) through p1->p2 with neighbours.
function spline(p0, p1, p2, p3, u) {
  const u2 = u * u, u3 = u2 * u;
  return [0, 1, 2, 3].map(k => 0.5 * (
    2 * p1[k] + (-p0[k] + p2[k]) * u +
    (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 +
    (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3));
}
// Seeded deterministic breathing: fixed phases from seed 20261208.
const PHASES = [0.731, 2.114, 4.002, 5.517];
const BREATH_AMP = [0.12, 0.05, 0.008, 0.004]; // yaw deg, pitch deg, r, pivotY
export function breathing(t, envelope) {
  if (envelope <= 0) return [0, 0, 0, 0];
  return BREATH_AMP.map((a, k) =>
    a * envelope * (0.65 * Math.sin(0.55 * t + PHASES[k]) + 0.35 * Math.sin(1.31 * t + PHASES[k] * 1.7)));
}

export function actIndexAt(t) {
  t = clamp(t, 0, DUR);
  let i = ACTS.findIndex(a => t < a[1]);
  return i < 0 ? ACTS.length - 1 : i;
}
// Pure caption state from t only — no timers, no races. 0.45s fades.
export const CAPTION_FADE = 0.45;
export function captionAt(t) {
  t = clamp(t, 0, DUR);
  const i = actIndexAt(t);
  const [t0, t1] = ACTS[i];
  const fadeIn = i === 0 ? 1 : clamp((t - t0) / CAPTION_FADE, 0, 1);
  const fadeOut = i === ACTS.length - 1 ? 1 : clamp((t1 - t) / CAPTION_FADE, 0, 1);
  return { act: i, title: ACTS[i][7], caption: ACTS[i][8], opacity: Math.min(fadeIn, fadeOut) };
}
export function poseAt(t, opts = {}) {
  t = clamp(Number.isFinite(t) ? t : 0, 0, DUR);
  const i = actIndexAt(t);
  const [t0, t1, hs, he, ease, from, to] = ACTS[i];
  const mt0 = t0 + hs, mt1 = t1 - he;
  const uRaw = t <= mt0 ? 0 : t >= mt1 ? 1 : (t - mt0) / (mt1 - mt0);
  const u = ease(clamp(uRaw, 0, 1));
  const prev = i > 0 ? ACTS[i - 1][5] : from;
  const next = i < ACTS.length - 1 ? ACTS[i + 1][6] : to;
  let pose = (uRaw === 0) ? [...from] : (uRaw === 1) ? [...to] : spline(prev, from, to, next, u);
  if (!opts.noBreathing) {
    const envelope = Math.sin(Math.PI * t / DUR) * Math.sin(Math.PI * clamp(uRaw, 0, 1));
    const b = breathing(t, envelope);
    pose = pose.map((v, k) => v + b[k]);
  }
  if (t === 0 || t === DUR) pose = [...HERO_POSE];
  return { act: i, u: uRaw, pose: clampPose(pose) };
}
export const progressAt = t => clamp((Number.isFinite(t) ? t : 0) / DUR, 0, 1);
