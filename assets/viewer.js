import * as pc from './playcanvas.min.mjs';

// Veil Tower 3DGS viewer — Neon x2 rebuild.
// Hero lock: 1143x2055, VFOV 54.3837deg, HFOV 31.8946deg,
// camera at OpenGL origin looking -Z, orbit pivot (0,0,-3.9908).
// Rendering is ON DEMAND: app.autoRender=false; every state change calls
// requestRender(). Capture fence: wait gsplat sorter -> renderNextFrame ->
// postrender -> gl.finish(), with preserveDrawingBuffer for canvas capture.
const HERO = { vfov: 54.3837, hfov: 31.8946, aspect: 0.556204, pivot: new pc.Vec3(0, 0, -3.9908), radius: 3.9908 };
const CLAMPS = {
  yawCore: 12, yawHard: 15, pitch: 6,
  radiusMin: 1.8, radiusMax: 4.79, pivotYMin: -0.45, pivotYMax: 0.55,
  flyBounds: { x: 3.0, yMin: -3.0, yMax: 3.0, zMin: -6.5, zMax: 0.8, clearance: 1.2 }
};
const SH_DEGREE = window.__VEIL_SH__ ?? 3;
const CAPTURE = new URLSearchParams(location.search).has('capture');
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('app');
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function showFallback(msg) {
  window.__veilError = String(msg);
  const fb = document.getElementById('fallback');
  if (fb) {
    fb.hidden = false;
    fb.querySelector('.fb-msg').textContent =
      'WebGL rendering is unavailable or the graphics context was lost. ' + msg;
  }
  const loading = document.getElementById('loading');
  if (loading) loading.style.display = 'none';
}
document.getElementById('fallback-retry')?.addEventListener('click', () => location.reload());

// WebGL2 preflight (PlayCanvas gsplat needs it); honest fallback + retry.
let glProbe = null;
try { glProbe = document.createElement('canvas').getContext('webgl2'); } catch (e) { /* handled below */ }
if (!glProbe) showFallback('This browser could not create a WebGL2 context.');
else glProbe.getExtension('WEBGL_lose_context')?.loseContext();

let app = null;
try {
  app = new pc.Application(canvas, {
    mouse: new pc.Mouse(canvas),
    touch: new pc.TouchDevice(canvas),
    keyboard: new pc.Keyboard(window),
    graphicsDeviceOptions: { preserveDrawingBuffer: true, antialias: !CAPTURE, alpha: false, powerPreference: 'high-performance' }
  });
} catch (e) { showFallback(e.message || e); throw e; }

app.autoRender = false; // on-demand rendering only
app.graphicsDevice.maxPixelRatio = CAPTURE ? 1 : Math.min(window.devicePixelRatio || 1, 2);
app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
app.setCanvasResolution(pc.RESOLUTION_AUTO);

canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); showFallback('Graphics context lost.'); });
canvas.addEventListener('webglcontextrestored', () => location.reload());

const camera = new pc.Entity('camera');
camera.addComponent('camera', {
  clearColor: new pc.Color(0.043, 0.055, 0.078),
  fov: HERO.vfov, nearClip: 0.05, farClip: 100,
  toneMapping: pc.TONEMAP_NEUTRAL, gammaCorrection: pc.GAMMA_SRGB
});
app.root.addChild(camera);

// --- render fence -------------------------------------------------------
let renderGen = 0, sortedGen = 0, postrenderWaiters = [], sortedWaiters = [];
function requestRender() { app.renderNextFrame = true; }
app.scene.on('gsplat:sorted', () => {
  sortedGen++; if(window.__veilDebug)window.__veilDebug.sorted++;
  requestRender(); // apply the new order in a fresh frame
  sortedWaiters.splice(0).forEach(r => r(sortedGen));
});
window.__veilDebug={postrender:0,sorted:0,updates:0};
app.on('postrender', () => { window.__veilDebug.postrender++; postrenderWaiters.splice(0).forEach(r => r()); });

function waitSorted(timeoutMs = 2500) {
  // Sorter is async (worker). If no sort was queued (static pose) the event
  // may never fire, so resolve on timeout and let postrender be the fence.
  return new Promise(resolve => {
    const t = setTimeout(() => resolve(false), timeoutMs);
    sortedWaiters.push(() => { clearTimeout(t); resolve(true); });
  });
}
async function renderComplete() {
  const gen = ++renderGen;
  // Drive a frame explicitly: headless Chromium may stop rAF after load,
  // so the fence cannot rely on the compositor. app.tick() is synchronous:
  // update -> render (queues gsplat sort) -> postrender.
  requestRender();
  app.tick(performance.now());
  await waitSorted(); // sorter worker applies new order, or timeout = no sort queued
  const done = new Promise(r => postrenderWaiters.push(r));
  requestRender();
  app.tick(performance.now());
  await done;
  const gl = app.graphicsDevice.gl;
  if (gl && gl.finish) gl.finish(); // fence: GPU work actually complete
  return { gen, sortedGen };
}

// --- camera state -------------------------------------------------------
let mode = 'hero';
let yaw = 0, pitch = 0, radius = HERO.radius, pivotY = 0;
const flyPos = new pc.Vec3(0, 0, 0);
let flyYaw = 0, flyPitch = 0;
const keys = {};
let lastAspect = 0;

function applyFov() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  if (Math.abs(aspect - lastAspect) < 0.001) return;
  lastAspect = aspect;
  camera.camera.fov = aspect >= HERO.aspect ? HERO.vfov
    : 2 * Math.atan(Math.tan(HERO.hfov * Math.PI / 360) / aspect) * 180 / Math.PI;
  requestRender();
}
window.addEventListener('resize', () => { applyFov(); requestRender(); });

function placeCamera() {
  if (mode === 'fly') {
    camera.setPosition(flyPos);
    camera.setEulerAngles(flyPitch, flyYaw, 0);
  } else {
    const yr = yaw * Math.PI / 180, pr = pitch * Math.PI / 180;
    const pivot = new pc.Vec3(HERO.pivot.x, pivotY, HERO.pivot.z);
    camera.setPosition(new pc.Vec3(
      pivot.x + radius * Math.sin(yr) * Math.cos(pr),
      pivot.y + radius * Math.sin(pr),
      pivot.z + radius * Math.cos(yr) * Math.cos(pr)));
    camera.lookAt(pivot);
  }
  const el = document.getElementById('angles');
  if (el) el.textContent =
    mode === 'orbit' ? `yaw ${yaw.toFixed(1)}° · pitch ${pitch.toFixed(1)}° · r ${radius.toFixed(2)}` :
    mode === 'fly' ? `fly ${flyPos.x.toFixed(2)}, ${flyPos.y.toFixed(2)}, ${flyPos.z.toFixed(2)}` : 'V00 hero lock';
  requestRender();
}
function resetCamera() {
  yaw = 0; pitch = 0; radius = HERO.radius; pivotY = 0;
  flyPos.set(0, 0, 0); flyYaw = 0; flyPitch = 0;
  placeCamera();
}
function setMode(m) {
  mode = m;
  document.querySelectorAll('#modes button').forEach(b => {
    b.classList.toggle('active', b.dataset.mode === m);
    b.setAttribute('aria-pressed', String(b.dataset.mode === m));
  });
  if (m === 'hero') { yaw = 0; pitch = 0; radius = HERO.radius; pivotY = 0; }
  if (m === 'fly') { flyPos.copy(camera.getPosition()); flyYaw = yaw; flyPitch = -pitch; }
  placeCamera();
}
document.querySelectorAll('#modes button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
document.getElementById('reset').addEventListener('click', resetCamera);
document.getElementById('fullscreen').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen().catch(() => {});
});

// --- input: orbit soft-clamp (delta attenuation), pinch, fly-look -------
const pointers = new Map();
let pinchDist = 0;
function softYawDelta(current, delta) {
  // Attenuate the *delta* as |yaw| passes the ±12° core, hard stop ±15°.
  const over = Math.max(0, Math.abs(current) - CLAMPS.yawCore);
  const atten = 1 / (1 + over * 0.9); // 1 at core -> ~0.27 at hard edge
  return clamp(current + delta * atten, -CLAMPS.yawHard, CLAMPS.yawHard);
}
canvas.addEventListener('pointerdown', e => {
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
  }
});
function endPointer(e) { pointers.delete(e.pointerId); if (pointers.size < 2) pinchDist = 0; }
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('pointermove', e => {
  const p = pointers.get(e.pointerId);
  if (!p || mode === 'hero') return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (pointers.size === 2 && mode === 'orbit') {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinchDist > 0 && d > 0) radius = clamp(radius * (pinchDist / d), CLAMPS.radiusMin, CLAMPS.radiusMax);
    pinchDist = d;
    placeCamera();
    return;
  }
  if (mode === 'orbit') {
    yaw = softYawDelta(yaw, -dx * 0.08);
    pitch = clamp(pitch + dy * 0.05, -CLAMPS.pitch, CLAMPS.pitch);
  } else if (mode === 'fly') {
    flyYaw = clamp(flyYaw - dx * 0.12, -60, 60);
    flyPitch = clamp(flyPitch - dy * 0.12, -45, 45);
  }
  placeCamera();
});
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  if (mode !== 'orbit') return;
  radius = clamp(radius * (1 + Math.sign(e.deltaY) * 0.06), CLAMPS.radiusMin, CLAMPS.radiusMax);
  placeCamera();
}, { passive: false });

const isFormTarget = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') || e.target?.isContentEditable;
window.addEventListener('keydown', e => { if (!isFormTarget(e)) keys[e.code] = true; });
window.addEventListener('keyup', e => { keys[e.code] = false; });
window.addEventListener('blur', () => { // never leave stuck keys/pointers
  for (const k in keys) keys[k] = false;
  pointers.clear(); pinchDist = 0;
});

app.on('update', dtRaw => { window.__veilDebug.updates++;
  applyFov();
  if (mode !== 'fly') return; // Fly guard: WASD only moves in fly mode
  const dt = clamp(Number.isFinite(dtRaw) ? dtRaw : 0, 0, 0.05);
  const speed = 1.6 * dt;
  const move = new pc.Vec3();
  if (keys.KeyW || keys.ArrowUp) move.add(camera.forward);
  if (keys.KeyS || keys.ArrowDown) move.sub(camera.forward);
  if (keys.KeyD || keys.ArrowRight) move.add(camera.right);
  if (keys.KeyA || keys.ArrowLeft) move.sub(camera.right);
  if (keys.KeyE) move.y += 1;
  if (keys.KeyQ) move.y -= 1;
  if (move.lengthSq() === 0) return;
  move.normalize().mulScalar(speed);
  flyPos.add(move);
  const b = CLAMPS.flyBounds;
  flyPos.x = clamp(flyPos.x, -b.x, b.x);
  flyPos.y = clamp(flyPos.y, b.yMin, b.yMax);
  flyPos.z = clamp(flyPos.z, b.zMin, b.zMax);
  const d = flyPos.clone().sub(HERO.pivot);
  if (d.length() < b.clearance) flyPos.copy(HERO.pivot).add(d.normalize().mulScalar(b.clearance));
  placeCamera();
});

// --- load splat ---------------------------------------------------------
const loadingEl = document.getElementById('loading');
const barEl = document.getElementById('loading-bar');
const textEl = document.getElementById('loading-text');
document.getElementById('info-sh').textContent = String(SH_DEGREE);
let loadRetries = 0;
function loadSplat() {
  const asset = new pc.Asset('veil_tower', 'gsplat', { url: 'splats/veil_tower.sog' });
  asset.on('progress', (received, length) => {
    const pct = length ? Math.round(received / length * 100) : 0;
    barEl.style.width = pct + '%';
    textEl.textContent = `Loading Veil Tower… ${pct}%`;
  });
  asset.on('load', () => {
    const entity = new pc.Entity('veil_tower');
    entity.addComponent('gsplat', { asset });
    app.root.addChild(entity);
    loadingEl.style.display = 'none';
    window.__veilLoaded = true;
    applyFov(); resetCamera(); requestRender();
  });
  asset.on('error', err => {
    if (loadRetries++ < 2) { textEl.textContent = 'Retrying load…'; setTimeout(loadSplat, 800 * loadRetries); }
    else showFallback('Splat load failed: ' + err);
  });
  app.assets.add(asset);
  app.assets.load(asset);
}
loadSplat();
applyFov(); resetCamera();
app.start();
requestRender();

window.__veilApp = app;
window.__veil = {
  setMode, resetCamera, placeCamera, requestRender, renderComplete,
  clamps: CLAMPS, hero: { radius: HERO.radius, vfov: HERO.vfov },
  reducedMotion: REDUCED, capture: CAPTURE,
  getState: () => ({ mode, yaw, pitch, radius, pivotY, flyPos: [flyPos.x, flyPos.y, flyPos.z], autoRender: app.autoRender }),
  setOrbit: (y, p, r) => { mode = 'orbit'; yaw = clamp(y, -CLAMPS.yawHard, CLAMPS.yawHard); pitch = clamp(p, -CLAMPS.pitch, CLAMPS.pitch); if (r) radius = clamp(r, CLAMPS.radiusMin, CLAMPS.radiusMax); placeCamera(); },
  setPose: (y, p, r, py) => { mode = 'orbit'; yaw = clamp(y, -CLAMPS.yawHard, CLAMPS.yawHard); pitch = clamp(p, -CLAMPS.pitch, CLAMPS.pitch); radius = clamp(r, CLAMPS.radiusMin, CLAMPS.radiusMax); pivotY = clamp(py, CLAMPS.pivotYMin, CLAMPS.pivotYMax); placeCamera(); }
};
