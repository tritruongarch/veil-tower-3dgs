// Veil Tower cinema — 150s x2 tour UI. Caption/progress/pose are pure
// functions of t (motion.js): no setTimeout caption races, seek is exact.
import { DUR, ACTS, poseAt, captionAt, progressAt } from './motion.js';
const V = window.__veil;
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
const SPEEDS = [0.5, 1, 2];
const CAPTURE = V.capture;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const css = document.createElement('style');
css.textContent = `
#cinema{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(52px + env(safe-area-inset-bottom));z-index:15;width:min(920px,94vw);background:rgba(10,14,20,.58);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(140,184,216,.35);border-radius:14px;padding:10px 14px 12px;box-sizing:border-box;color:#e8ecf4}
#cinema .row{display:flex;align-items:center;gap:8px}
#cinema button{background:rgba(140,184,216,.12);border:1px solid rgba(140,184,216,.4);color:#e8ecf4;border-radius:8px;padding:8px 12px;font-size:13px;cursor:pointer;min-height:36px;white-space:nowrap}
#cinema button:hover{border-color:#8cb8d8}
#cinema button.on{background:#8cb8d8;color:#0a0e14;font-weight:600}
#cinema button:focus-visible,#cinema-scrub:focus-visible{outline:2px solid #d8a24a;outline-offset:2px}
#cinema-play{min-width:104px;font-weight:600}
#cinema-fps,#cinema-time{font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap}
#cinema-fps{color:#8cb8d8}#cinema-time{color:#c6cede}
#cinema-scrub{position:relative;flex:1;height:28px;cursor:pointer;touch-action:none;border-radius:6px}
#cinema-track{position:absolute;left:0;right:0;top:12px;height:4px;border-radius:2px;background:rgba(140,184,216,.25)}
#cinema-fill{position:absolute;left:0;top:12px;width:100%;height:4px;border-radius:2px;background:#8cb8d8;transform-origin:0 50%;transform:scaleX(0)}
#cinema-scrub .tick{position:absolute;top:9px;width:2px;height:10px;background:rgba(232,236,244,.65);border-radius:1px;transform:translateX(-1px)}
#cinema-head{position:absolute;top:8px;left:0;width:12px;height:12px;border-radius:50%;background:#e8ecf4;border:2px solid #8cb8d8;transform:translateX(-50%);box-sizing:border-box}
#cinema-caption{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(132px + env(safe-area-inset-bottom));z-index:14;width:min(760px,92vw);text-align:center;pointer-events:none}
#cinema-caption .act{font-size:12px;letter-spacing:.32em;color:#8cb8d8;font-weight:600;text-shadow:0 1px 8px rgba(0,0,0,.8)}
#cinema-caption .title{font-size:clamp(17px,3.4vw,26px);letter-spacing:.14em;font-weight:700;margin:3px 0 5px;text-shadow:0 2px 14px rgba(0,0,0,.85)}
#cinema-caption .cap{font-size:14px;line-height:1.45;color:#dbe6f2;text-shadow:0 1px 10px rgba(0,0,0,.9)}
#hud{transition:opacity .3s ease}
body.cinema-hidden #hud{opacity:0;pointer-events:none}
#cinema-show{position:fixed;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:16;display:none;width:44px;height:44px;border-radius:50%;background:rgba(10,14,20,.58);border:1px solid rgba(140,184,216,.5);color:#8cb8d8;font-size:16px;cursor:pointer;backdrop-filter:blur(12px)}
body.cinema-hidden #cinema-show{display:block}
@media (max-width:600px){
 #cinema{bottom:calc(8px + env(safe-area-inset-bottom));padding:8px 10px 10px}
 #cinema .row{flex-wrap:wrap}
 #cinema-scrub{order:10;flex:1 1 100%;height:32px}
 #cinema button{min-height:44px;padding:8px 9px;font-size:12px}
 #cinema-play{min-width:88px}
 #cinema-caption{bottom:calc(168px + env(safe-area-inset-bottom))}
 #cinema-caption .cap{font-size:12.5px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
}
@media (prefers-reduced-motion:reduce){#hud{transition:none}}`;
document.head.appendChild(css);

const hud = document.getElementById('hud');
const bar = document.createElement('div');
bar.id = 'cinema';
bar.setAttribute('role', 'toolbar');
bar.setAttribute('aria-label', 'Cinema tour controls');
bar.innerHTML = `<div class="row">
<button id="cinema-play" aria-label="Play or pause tour">▶ Play Tour</button>
<button id="cinema-restart" aria-label="Restart tour" title="Restart">↺</button>
<div id="cinema-scrub" role="slider" tabindex="0" aria-label="Tour progress" aria-valuemin="0" aria-valuemax="${DUR}" aria-valuenow="0" aria-valuetext="0 seconds"><div id="cinema-track"></div><div id="cinema-fill"></div><div id="cinema-head"></div></div>
<span id="cinema-time">00:00 / 02:30</span>
<span id="cinema-fps" title="Frames per second">-- FPS</span>
<button id="cinema-speed" aria-label="Playback speed">1×</button>
<button id="cinema-loop" aria-pressed="false" title="Loop">Loop</button>
<button id="cinema-caps" class="on" aria-pressed="true" title="Captions">CC</button>
<button id="cinema-hide" aria-label="Hide interface" title="Hide UI (H)">Hide</button>
</div>`;
hud.appendChild(bar);
const capEl = document.createElement('div');
capEl.id = 'cinema-caption';
capEl.setAttribute('aria-live', 'polite');
capEl.innerHTML = '<div class="act"></div><div class="title"></div><div class="cap"></div>';
hud.appendChild(capEl);
const showBtn = document.createElement('button');
showBtn.id = 'cinema-show';
showBtn.textContent = '▶';
showBtn.title = 'Show UI (H)';
showBtn.setAttribute('aria-label', 'Show interface');
document.body.appendChild(showBtn);

const $ = id => document.getElementById(id);
const playBtn = $('cinema-play'), fill = $('cinema-fill'), head = $('cinema-head'),
  timeEl = $('cinema-time'), scrub = $('cinema-scrub'), fpsEl = $('cinema-fps'), speedBtn = $('cinema-speed');
for (const a of ACTS.slice(1)) {
  const tick = document.createElement('div');
  tick.className = 'tick';
  tick.style.left = (a[0] / DUR * 100) + '%';
  scrub.appendChild(tick);
}

let time = 0, playing = false, loop = false, caps = true, speedIdx = 1;
let actIdx = -1, lastSec = -1, raf = 0, lastTs = 0, fps = 0;
const fmt = s => { s = Math.floor(clamp(s, 0, DUR)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };

function render() {
  const { act, pose } = poseAt(time, { noBreathing: V.reducedMotion });
  V.setPose(pose[0], pose[1], pose[2], pose[3]);
  document.querySelectorAll('#modes button').forEach(b => {
    b.classList.toggle('active', b.dataset.mode === 'orbit');
    b.setAttribute('aria-pressed', String(b.dataset.mode === 'orbit'));
  });
  const f = progressAt(time);
  fill.style.transform = `scaleX(${f})`;
  head.style.left = (clamp(f, 0, 1) * 100) + '%';
  scrub.setAttribute('aria-valuenow', time.toFixed(1));
  scrub.setAttribute('aria-valuetext', `${Math.round(time)} of ${DUR} seconds`);
  const sec = Math.floor(time);
  if (sec !== lastSec) { lastSec = sec; timeEl.textContent = `${fmt(time)} / ${fmt(DUR)}`; }
  // Caption: pure function of t. Text swaps at the boundary, opacity is
  // computed from t every frame — seek/scrub can never race a timer.
  const c = captionAt(time);
  if (c.act !== actIdx) {
    actIdx = c.act;
    capEl.querySelector('.act').textContent = 'ACT ' + ROMAN[c.act] + ' / IX';
    capEl.querySelector('.title').textContent = c.title;
    capEl.querySelector('.cap').textContent = caps ? c.caption : '';
  }
  capEl.style.opacity = String(caps || true ? c.opacity : 0);
  capEl.style.visibility = c.opacity <= 0.001 ? 'hidden' : 'visible';
}
function frame(ts) {
  if (!playing) return;
  const rawDt = (ts - lastTs) / 1000;
  const dt = clamp(Number.isFinite(rawDt) ? rawDt : 0, 0, 0.05); // never negative/NaN
  lastTs = ts;
  if (rawDt > 0) { fps = fps ? fps * 0.9 + (1 / rawDt) * 0.1 : 1 / rawDt; fpsEl.textContent = Math.round(fps) + ' FPS'; }
  time += dt * SPEEDS[speedIdx];
  if (time >= DUR) {
    if (loop) { time = time % DUR; }
    else { // end: exact hero restore, then stop
      time = DUR; render(); pause(); V.setMode('hero'); return;
    }
  }
  render();
  raf = requestAnimationFrame(frame);
}
function play() {
  if (time >= DUR) time = 0;
  playing = true;
  playBtn.textContent = '❚❚ Pause';
  lastTs = performance.now();
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(frame);
}
function pause() {
  playing = false;
  playBtn.textContent = '▶ Play Tour';
  cancelAnimationFrame(raf);
}
function seek(t) { time = clamp(Number.isFinite(t) ? t : 0, 0, DUR); render(); }
function cinemaState() {
  const { act, pose } = poseAt(time, { noBreathing: V.reducedMotion });
  const c = captionAt(time);
  return { time, duration: DUR, playing, loop, caps, speed: SPEEDS[speedIdx],
    act, actTitle: ACTS[act][7], caption: caps ? c.caption : '',
    captionOpacity: c.opacity, pose, fps, ...V.getState() };
}
async function veilCinemaSeek(t) {
  pause();
  seek(t);
  await V.renderComplete(); // sorter + postrender + gl.finish fence
  const state = cinemaState();
  window.__veilCinemaRenderComplete = Promise.resolve(state);
  return state;
}

playBtn.addEventListener('click', () => playing ? pause() : play());
$('cinema-restart').addEventListener('click', () => { seek(0); play(); });
speedBtn.addEventListener('click', () => {
  speedIdx = (speedIdx + 1) % SPEEDS.length;
  speedBtn.textContent = SPEEDS[speedIdx] + '×';
});
$('cinema-loop').addEventListener('click', e => {
  loop = !loop;
  e.currentTarget.classList.toggle('on', loop);
  e.currentTarget.setAttribute('aria-pressed', String(loop));
});
$('cinema-caps').addEventListener('click', e => {
  caps = !caps;
  e.currentTarget.classList.toggle('on', caps);
  e.currentTarget.setAttribute('aria-pressed', String(caps));
  actIdx = -1; render();
});
function toggleUI() { document.body.classList.toggle('cinema-hidden'); }
$('cinema-hide').addEventListener('click', toggleUI);
showBtn.addEventListener('click', toggleUI);

let scrubbing = false;
function scrubTo(e) {
  const r = scrub.getBoundingClientRect();
  if (r.width > 0) seek(clamp((e.clientX - r.left) / r.width, 0, 1) * DUR);
}
scrub.addEventListener('pointerdown', e => { scrubbing = true; try { scrub.setPointerCapture(e.pointerId); } catch (_) {} scrubTo(e); });
scrub.addEventListener('pointermove', e => { if (scrubbing) scrubTo(e); });
scrub.addEventListener('pointerup', () => { scrubbing = false; });
scrub.addEventListener('pointercancel', () => { scrubbing = false; });
scrub.addEventListener('keydown', e => {
  const step = e.shiftKey ? 10 : 1;
  if (e.code === 'ArrowRight') { seek(time + step); e.preventDefault(); }
  else if (e.code === 'ArrowLeft') { seek(time - step); e.preventDefault(); }
  else if (e.code === 'Home') { seek(0); e.preventDefault(); }
  else if (e.code === 'End') { seek(DUR); e.preventDefault(); }
});

// user takeover pauses instantly, no snap
const canvas = document.getElementById('app');
canvas.addEventListener('pointerdown', () => { if (playing) pause(); }, true);
canvas.addEventListener('wheel', () => { if (playing) pause(); }, { capture: true, passive: true });
document.querySelectorAll('#modes button, #reset').forEach(b =>
  b.addEventListener('click', () => { if (playing) pause(); }, true));

window.addEventListener('keydown', e => {
  const tag = e.target?.tagName;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag || '') || e.target?.isContentEditable) return;
  if (e.code === 'Space' && (e.target === document.body || e.target === canvas)) {
    e.preventDefault(); playing ? pause() : play();
  } else if (e.code === 'KeyH') toggleUI();
});

// boot: exact V00 hero, not playing
actIdx = -1;
render();
V.setMode('hero');
pause();
if (CAPTURE) document.body.classList.add('cinema-hidden');

window.__cinema = { play, pause, seek, getState: cinemaState };
window.__veilCinemaSeek = veilCinemaSeek;
window.__veilCinemaState = cinemaState;
window.__veilCinemaRenderComplete = V.renderComplete().then(cinemaState);
