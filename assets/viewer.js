import * as pc from './playcanvas.min.mjs';

// Veil Tower 3DGS viewer — Phase F (Neon master prompt, Gate 06 local build).
// Hero lock: 1143x2055, fl=2000px, VFOV 54.3837deg, HFOV 31.8946deg,
// camera at OpenGL origin looking -Z, orbit pivot (0,0,-3.9908).
const HERO = { vfov: 54.3837, hfov: 31.8946, aspect: 0.556204, pivot: new pc.Vec3(0, 0, -3.9908), radius: 3.9908 };
const CLAMPS = {
  yawCore: 12, yawHard: 15, pitch: 6,
  radiusMin: 1.8, radiusMax: 4.79,
  flyBounds: { x: 3.0, yMin: -3.0, yMax: 3.0, zMin: -6.5, zMax: 0.8, clearance: 1.2 }
};
const SH_DEGREE = window.__VEIL_SH__ ?? 3;

const canvas = document.getElementById('app');
const app = new pc.Application(canvas, {
  mouse: new pc.Mouse(canvas),
  touch: new pc.TouchDevice(canvas),
  keyboard: new pc.Keyboard(window)
});
app.graphicsDevice.maxPixelRatio = Math.min(window.devicePixelRatio || 1, 2);
app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);
app.setCanvasResolution(pc.RESOLUTION_AUTO);

const camera = new pc.Entity('camera');
camera.addComponent('camera', {
  clearColor: new pc.Color(0.043, 0.055, 0.078),
  fov: HERO.vfov,
  nearClip: 0.05,
  farClip: 100,
  toneMapping: pc.TONEMAP_NEUTRAL,
  gammaCorrection: pc.GAMMA_SRGB
});
app.root.addChild(camera);

let lastAspect = 0;
function applyFov() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  if (Math.abs(aspect - lastAspect) < 0.001) return;
  lastAspect = aspect;
  if (aspect >= HERO.aspect) {
    camera.camera.fov = HERO.vfov;
  } else {
    // narrower than hero portrait: lock horizontal FOV so the tower width still fits
    const vfov = 2 * Math.atan(Math.tan(HERO.hfov * Math.PI / 360) / aspect) * 180 / Math.PI;
    camera.camera.fov = vfov;
  }
}
window.addEventListener('resize', applyFov);

// --- state ---
let mode = 'hero';
let yaw = 0, pitch = 0, radius = HERO.radius, pivotY = 0;
const flyPos = new pc.Vec3(0, 0, 0);
let flyYaw = 0, flyPitch = 0;
const keys = {};

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function placeCamera() {
  if (mode === 'fly') {
    camera.setPosition(flyPos);
    camera.setEulerAngles(flyPitch, flyYaw, 0);
  } else {
    const yr = yaw * Math.PI / 180, pr = pitch * Math.PI / 180;
    const pivot = new pc.Vec3(HERO.pivot.x, pivotY, HERO.pivot.z);
    const pos = new pc.Vec3(
      pivot.x + radius * Math.sin(yr) * Math.cos(pr),
      pivot.y + radius * Math.sin(pr),
      pivot.z + radius * Math.cos(yr) * Math.cos(pr)
    );
    camera.setPosition(pos);
    camera.lookAt(pivot);
  }
  document.getElementById('angles').textContent =
    mode === 'orbit' ? `yaw ${yaw.toFixed(1)}° · pitch ${pitch.toFixed(1)}° · r ${radius.toFixed(2)}` :
    mode === 'fly' ? `fly ${flyPos.x.toFixed(2)}, ${flyPos.y.toFixed(2)}, ${flyPos.z.toFixed(2)}` : 'V00 hero lock';
}

function resetCamera() {
  yaw = 0; pitch = 0; radius = HERO.radius; pivotY = 0;
  flyPos.set(0, 0, 0); flyYaw = 0; flyPitch = 0;
  placeCamera();
}

function setMode(m) {
  mode = m;
  document.querySelectorAll('#modes button').forEach(b => b.classList.toggle('active', b.dataset.mode === m));
  if (m === 'hero') { yaw = 0; pitch = 0; radius = HERO.radius; pivotY = 0; }
  if (m === 'fly') { flyPos.copy(camera.getPosition()); flyYaw = yaw; flyPitch = -pitch; }
  placeCamera();
}
document.querySelectorAll('#modes button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
document.getElementById('reset').addEventListener('click', resetCamera);
document.getElementById('fullscreen').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen();
});

// --- input: drag orbit / fly-look, wheel zoom ---
let dragging = false, lastX = 0, lastY = 0;
canvas.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointerup', () => { dragging = false; });
canvas.addEventListener('pointermove', e => {
  if (!dragging || mode === 'hero') return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  lastX = e.clientX; lastY = e.clientY;
  if (mode === 'orbit') {
    // soft core clamp ±12deg: beyond it, drag resistance increases up to hard ±15deg
    let ny = yaw - dx * 0.08;
    if (Math.abs(ny) > CLAMPS.yawCore) ny = Math.sign(ny) * (CLAMPS.yawCore + (Math.abs(ny) - CLAMPS.yawCore) * 0.35);
    yaw = clamp(ny, -CLAMPS.yawHard, CLAMPS.yawHard);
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
window.addEventListener('keydown', e => { keys[e.code] = true; });
window.addEventListener('keyup', e => { keys[e.code] = false; });

app.on('update', dt => {
  applyFov();
  if (mode !== 'fly') return;
  const speed = 1.6 * dt;
  const fwd = camera.forward, right = camera.right;
  const move = new pc.Vec3();
  if (keys.KeyW || keys.ArrowUp) move.add(fwd);
  if (keys.KeyS || keys.ArrowDown) move.sub(fwd);
  if (keys.KeyD || keys.ArrowRight) move.add(right);
  if (keys.KeyA || keys.ArrowLeft) move.sub(right);
  if (keys.KeyE) move.y += 1;
  if (keys.KeyQ) move.y -= 1;
  if (move.lengthSq() === 0) return;
  move.normalize().mulScalar(speed);
  flyPos.add(move);
  const b = CLAMPS.flyBounds;
  flyPos.x = clamp(flyPos.x, -b.x, b.x);
  flyPos.y = clamp(flyPos.y, b.yMin, b.yMax);
  flyPos.z = clamp(flyPos.z, b.zMin, b.zMax);
  // minimum tower clearance around the pivot
  const d = flyPos.clone().sub(HERO.pivot);
  if (d.length() < b.clearance) flyPos.copy(HERO.pivot).add(d.normalize().mulScalar(b.clearance));
  placeCamera();
});

// --- load splat ---
const loadingEl = document.getElementById('loading');
const barEl = document.getElementById('loading-bar');
const textEl = document.getElementById('loading-text');
document.getElementById('info-sh').textContent = String(SH_DEGREE);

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
  applyFov();
  resetCamera();
});
asset.on('error', err => { textEl.textContent = 'Load error: ' + err; window.__veilError = String(err); });
app.assets.add(asset);
app.assets.load(asset);

applyFov();
resetCamera();
app.start();

// test hooks for Gate 06 verification
window.__veil = { setMode, resetCamera, placeCamera, getState: () => ({ mode, yaw, pitch, radius, pivotY, flyPos: [flyPos.x, flyPos.y, flyPos.z] }), setOrbit: (y, p, r) => { mode = 'orbit'; yaw = clamp(y, -CLAMPS.yawHard, CLAMPS.yawHard); pitch = clamp(p, -CLAMPS.pitch, CLAMPS.pitch); if (r) radius = clamp(r, CLAMPS.radiusMin, CLAMPS.radiusMax); placeCamera(); }, setPose: (y, p, r, py) => { mode = 'orbit'; yaw = clamp(y, -CLAMPS.yawHard, CLAMPS.yawHard); pitch = clamp(p, -CLAMPS.pitch, CLAMPS.pitch); radius = clamp(r, CLAMPS.radiusMin, CLAMPS.radiusMax); pivotY = clamp(py, -0.45, 0.55); placeCamera(); } };
