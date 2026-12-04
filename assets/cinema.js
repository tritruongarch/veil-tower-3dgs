// Veil Tower — 300s cinematic reel script (Neon master prompt, 9 acts).
// Boots on exact V00 hero, playing=false. Tour starts only on Play Tour / Space.
// Every scripted pose passes the viewer clamps (yaw ±15, pitch ±6, r 1.8–4.79, pivotY −0.45..0.55).
const V = window.__veil;
const DUR = 300;
const cubic = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const quint = t => t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
// [t0, t1, holdStart, holdEnd, ease, from[yaw,pitch,r,pivotY], to, title, caption]
const ACTS = [
  [0, 25, 5, 0, cubic, [0, 0, 3.9908, 0], [-5, 0.8, 3.55, 0.05], 'THE DUSK MONOLITH', '1.24 million Gaussians. Sculpted silver-blue membrane rising over rain-slicked dusk asphalt.'],
  [25, 60, 0, 0, quint, [-5, 0.8, 3.55, 0.05], [13.5, 2.5, 3.15, 0.18], 'PARALLAX & TRANSLUCENT FOLDS', 'True 3D parallax — overlapping silver-blue veil surfaces separate cleanly across depth.'],
  [60, 95, 0, 0, cubic, [13.5, 2.5, 3.15, 0.18], [7.5, 3.8, 2.45, 0.28], 'RECESSED GLAZING & AMBER CORE', 'Warm-lit interior floors and dark mullions sit genuinely recessed behind the outer shroud.'],
  [95, 130, 0, 0, cubic, [7.5, 3.8, 2.45, 0.28], [-3.5, 5.5, 2.60, 0.55], 'THE POINTED CROWN', 'Razor-sharp asymmetrical apex against native 42.1 dB 3DGS dusk sky — zero skybox substitution.'],
  [130, 165, 0, 0, cubic, [-3.5, 5.5, 2.60, 0.55], [-13.5, 0.5, 2.85, -0.05], 'SCULPTURAL CASCADE', 'Descending the interlocking mid-tier setbacks where flowing membrane meets structural glass.'],
  [165, 205, 0, 0, quint, [-13.5, 0.5, 2.85, -0.05], [4, -3.8, 1.95, -0.32], 'THE FIBROUS PODIUM', 'Zero small-Gaussian pruning — branching translucent ribs and warm lobby light preserved intact.'],
  [205, 240, 0, 0, cubic, [4, -3.8, 1.95, -0.32], [-12.5, -5.5, 3.40, -0.42], 'WET ASPHALT & CITY MIRROR', 'Full SH3 view-dependent speculars — wet-road reflections shift naturally with every camera angle.'],
  [240, 270, 0, 0, cubic, [-12.5, -5.5, 3.40, -0.42], [10, -1.5, 4.65, -0.10], 'FULL SILHOUETTE PANORAMA', 'Stepping back to the outer orbit envelope — crown to wet street framed in one continuous volume.'],
  [270, 300, 0, 5, quint, [10, -1.5, 4.65, -0.10], [0, 0, 3.9908, 0], 'RETURN TO HERO LOCK', 'Hero Lock restored — exact 1143×2055 architectural design authority.']
];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];

const css = document.createElement('style');
css.textContent = `
#cinema{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom));z-index:15;width:min(920px,94vw);background:rgba(10,14,20,.58);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(140,184,216,.35);border-radius:14px;padding:10px 14px 12px;box-sizing:border-box;color:#e8ecf4}
#cinema .row{display:flex;align-items:center;gap:8px}
#cinema button{background:rgba(140,184,216,.12);border:1px solid rgba(140,184,216,.4);color:#e8ecf4;border-radius:8px;padding:8px 12px;font-size:13px;cursor:pointer;min-height:36px;white-space:nowrap}
#cinema button:hover{border-color:#8cb8d8}
#cinema button.on{background:#8cb8d8;color:#0a0e14;font-weight:600}
#cinema-play{min-width:104px;font-weight:600}
#cinema-time{font-size:12px;font-variant-numeric:tabular-nums;color:#c6cede;white-space:nowrap}
#cinema-scrub{position:relative;flex:1;height:28px;cursor:pointer;touch-action:none}
#cinema-track{position:absolute;left:0;right:0;top:12px;height:4px;border-radius:2px;background:rgba(140,184,216,.25)}
#cinema-fill{position:absolute;left:0;top:12px;width:100%;height:4px;border-radius:2px;background:#8cb8d8;transform-origin:0 50%;transform:scaleX(0)}
#cinema-scrub .tick{position:absolute;top:9px;width:2px;height:10px;background:rgba(232,236,244,.65);border-radius:1px;transform:translateX(-1px)}
#cinema-head{position:absolute;top:8px;left:0;width:12px;height:12px;border-radius:50%;background:#e8ecf4;border:2px solid #8cb8d8;transform:translateX(-50%);box-sizing:border-box}
#cinema-caption{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(96px + env(safe-area-inset-bottom));z-index:14;width:min(760px,92vw);text-align:center;pointer-events:none;transition:opacity .45s ease}
#cinema-caption .act{font-size:12px;letter-spacing:.32em;color:#8cb8d8;font-weight:600;text-shadow:0 1px 8px rgba(0,0,0,.8)}
#cinema-caption .title{font-size:clamp(17px,3.4vw,26px);letter-spacing:.14em;font-weight:700;margin:3px 0 5px;text-shadow:0 2px 14px rgba(0,0,0,.85)}
#cinema-caption .cap{font-size:14px;line-height:1.45;color:#dbe6f2;text-shadow:0 1px 10px rgba(0,0,0,.9)}
body.cinema-hidden #cinema,body.cinema-hidden #cinema-caption,body.cinema-hidden #ui,body.cinema-hidden #info,body.cinema-hidden #angles{opacity:0;pointer-events:none}
#cinema,#cinema-caption,#ui,#info,#angles{transition:opacity .3s ease}
#cinema-show{position:fixed;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:16;display:none;width:44px;height:44px;border-radius:50%;background:rgba(10,14,20,.58);border:1px solid rgba(140,184,216,.5);color:#8cb8d8;font-size:16px;cursor:pointer;backdrop-filter:blur(12px)}
body.cinema-hidden #cinema-show{display:block}
@media (max-width:600px){
 #cinema{bottom:calc(8px + env(safe-area-inset-bottom));padding:8px 10px 10px}
 #cinema .row{flex-wrap:wrap}
 #cinema-scrub{order:10;flex:1 1 100%;height:32px}
 #cinema button{min-height:44px;padding:8px 9px;font-size:12px}
 #cinema-play{min-width:88px}
 #cinema-caption{bottom:calc(212px + env(safe-area-inset-bottom))}
 #cinema-caption .cap{font-size:12.5px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
 #info{display:none}
}`;
document.head.appendChild(css);

const bar = document.createElement('div');
bar.id = 'cinema';
bar.innerHTML = `<div class="row">
<button id="cinema-play">▶ Play Tour</button>
<button id="cinema-restart" title="Restart">↺</button>
<div id="cinema-scrub"><div id="cinema-track"></div><div id="cinema-fill"></div><div id="cinema-head"></div></div>
<span id="cinema-time">00:00 / 05:00</span>
<button id="cinema-loop" title="Loop">Loop</button>
<button id="cinema-caps" class="on" title="Captions">CC</button>
<button id="cinema-hide" title="Hide UI (H)">Hide</button>
</div>`;
document.body.appendChild(bar);
const capEl = document.createElement('div');
capEl.id = 'cinema-caption';
capEl.innerHTML = '<div class="act"></div><div class="title"></div><div class="cap"></div>';
document.body.appendChild(capEl);
const showBtn = document.createElement('button');
showBtn.id = 'cinema-show';
showBtn.textContent = '▶';
showBtn.title = 'Show UI (H)';
document.body.appendChild(showBtn);

const $ = id => document.getElementById(id);
const playBtn = $('cinema-play'), fill = $('cinema-fill'), head = $('cinema-head'),
  timeEl = $('cinema-time'), scrub = $('cinema-scrub');
for (const a of ACTS.slice(1)) {
  const tick = document.createElement('div');
  tick.className = 'tick';
  tick.style.left = (a[0] / DUR * 100) + '%';
  scrub.appendChild(tick);
}

let time = 0, playing = false, loop = false, caps = true, actIdx = -1, lastSec = -1, raf = 0, lastTs = 0;

function poseAt(t) {
  let i = ACTS.findIndex(a => t < a[1]);
  if (i < 0) i = ACTS.length - 1;
  const [t0, t1, hs, he, ease, from, to] = ACTS[i];
  const mt0 = t0 + hs, mt1 = t1 - he;
  const u = t <= mt0 ? 0 : t >= mt1 ? 1 : ease((t - mt0) / (mt1 - mt0));
  return { i, pose: [0, 1, 2, 3].map(k => from[k] + (to[k] - from[k]) * u) };
}
function fmt(s) { s = Math.floor(s); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }

function render() {
  const { i, pose } = poseAt(time);
  V.setPose(pose[0], pose[1], pose[2], pose[3]);
  document.querySelectorAll('#modes button').forEach(b => b.classList.toggle('active', b.dataset.mode === 'orbit'));
  const f = time / DUR;
  fill.style.transform = `scaleX(${f})`;
  head.style.left = (f * 100) + '%';
  const sec = Math.floor(time);
  if (sec !== lastSec) { lastSec = sec; timeEl.textContent = `${fmt(time)} / 05:00`; }
  if (i !== actIdx) {
    const first = actIdx === -1;
    actIdx = i;
    capEl.style.opacity = '0';
    setTimeout(() => {
      capEl.querySelector('.act').textContent = 'ACT ' + ROMAN[i] + ' / IX';
      capEl.querySelector('.title').textContent = ACTS[i][7];
      capEl.querySelector('.cap').textContent = caps ? ACTS[i][8] : '';
      capEl.style.opacity = '1';
    }, first ? 0 : 225);
  }
}
function frame(ts) {
  if (!playing) return;
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0);
  lastTs = ts;
  time += dt;
  if (time >= DUR) {
    if (loop) { time = time % DUR; }
    else { time = DUR; render(); pause(); return; }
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
function seek(t) {
  time = Math.max(0, Math.min(DUR, t));
  render();
}

playBtn.addEventListener('click', () => playing ? pause() : play());
$('cinema-restart').addEventListener('click', () => { seek(0); play(); });
$('cinema-loop').addEventListener('click', e => { loop = !loop; e.currentTarget.classList.toggle('on', loop); });
$('cinema-caps').addEventListener('click', e => {
  caps = !caps;
  e.currentTarget.classList.toggle('on', caps);
  capEl.querySelector('.cap').textContent = caps && actIdx >= 0 ? ACTS[actIdx][8] : '';
});
function toggleUI() { document.body.classList.toggle('cinema-hidden'); }
$('cinema-hide').addEventListener('click', toggleUI);
showBtn.addEventListener('click', toggleUI);

let scrubbing = false;
function scrubTo(e) {
  const r = scrub.getBoundingClientRect();
  seek((e.clientX - r.left) / r.width * DUR);
}
scrub.addEventListener('pointerdown', e => { scrubbing = true; scrub.setPointerCapture(e.pointerId); scrubTo(e); });
scrub.addEventListener('pointermove', e => { if (scrubbing) scrubTo(e); });
scrub.addEventListener('pointerup', () => { scrubbing = false; });

// user takeover: drag / wheel / touch on canvas, or mode/reset buttons pause instantly, no snap
const canvas = document.getElementById('app');
canvas.addEventListener('pointerdown', () => { if (playing) pause(); }, true);
canvas.addEventListener('wheel', () => { if (playing) pause(); }, { capture: true, passive: true });
document.querySelectorAll('#modes button, #reset').forEach(b =>
  b.addEventListener('click', () => { if (playing) pause(); }, true));

window.addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); playing ? pause() : play(); }
  else if (e.code === 'KeyH') toggleUI();
});

// boot: exact V00 hero, not playing (viewer already reset; render t=0 pose = V00)
actIdx = -1;
render();
V.setMode('hero');
pause();

window.__cinema = {
  play, pause, seek,
  getState: () => ({ time, playing, loop, caps, act: actIdx, ...V.getState() })
};
