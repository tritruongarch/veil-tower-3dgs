// Play Tour button + deterministic scrub. Inject: <script type="module" src="assets/play-tour.js"></script>
// Uses existing window.__veil.setPose(yaw,pitch,radius,pivotY). No timers accumulate pose: pose=poseAt(t).
import{DUR,poseAt,captionAt,STARTS,ACTS}from'./motion12.js';
const bar=document.createElement('div');bar.id='play-tour';
bar.innerHTML=`<button id="pt-play">▶ Play Tour</button><button id="pt-restart">↺</button>
<input id="pt-scrub" type="range" min="0" max="${DUR}" step="0.033333" value="0" aria-label="Tour scrub">
<span id="pt-time">0:00 / 8:00</span><div id="pt-cap"></div>`;
bar.style.cssText='position:fixed;left:14px;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:20;display:flex;gap:8px;align-items:center;background:rgba(10,14,20,.62);color:#e8ecf4;padding:10px 12px;border-radius:12px;backdrop-filter:blur(12px);font:14px system-ui';
document.body.appendChild(bar);
let t=0,playing=false,last=null,raf=null;
const $=id=>document.getElementById(id);
function render(){const{pose}=poseAt(t),c=captionAt(t);
 window.__veil?.setPose(...pose);window.__veil?.requestRender?.();
 $('pt-scrub').value=t;$('pt-time').textContent=`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')} / 8:00`;
 $('pt-cap').textContent=`Act ${c.act+1}/12 · ${c.title} — ${c.caption}`;}
function frame(now){if(!playing)return;if(last!=null)t=Math.min(DUR,t+(now-last)/1000);last=now;render();
 if(t>=DUR){playing=false;$('pt-play').textContent='▶ Play Tour';return;}raf=requestAnimationFrame(frame);}
$('pt-play').onclick=()=>{playing=!playing;last=null;$('pt-play').textContent=playing?'⏸ Pause':'▶ Play Tour';if(playing)raf=requestAnimationFrame(frame);};
$('pt-restart').onclick=()=>{t=0;render();};
$('pt-scrub').oninput=e=>{t=+e.target.value;render();}; // deterministic scrub
window.__veilTour={seek:s=>{t=Math.max(0,Math.min(DUR,s));render();},poseAt,captionAt,STARTS,ACTS,DUR};
render();
