// Veil Tower Play Tour — 12-act eye-level walkthrough script adapted from
// Golden Cantilever 480s blueprint. Pure deterministic: pose=f(t) only.
// NOTE: single-viewpoint splat => orbit-pose proxy within locked clamps
// (yaw±15 pitch±6 r[1.8,4.79] pivotY[-.45,.55]); NOT true interior walk.
export const DUR=480, FPS=30, FRAMES=14400;
export const CLAMPS={yaw:15,pitch:6,rMin:1.8,rMax:4.79,pyMin:-0.45,pyMax:0.55};
const ss=u=>u*u*(3-2*u); // smoothstep, peak/mean=1.5, zero vel ends
// [dur,from,to,eye_m,lens,light,title,caption] pose=[yaw,pitch,r,pivotY]
export const ACTS=[
[30,[0,0,3.9908,0],[-4,0.5,3.7,0.02],1.70,24,'L0','ARRIVAL — THE VEILED MONOLITH','Eye-level arrival. Silver-blue membrane rises over dusk asphalt.'],
[45,[-4,0.5,3.7,0.02],[8,1.5,3.3,0.10],1.70,24,'L0>L1','THE PROMENADE','Forward glide along the veil; folds separate in true parallax.'],
[35,[8,1.5,3.3,0.10],[13.5,2.5,3.15,0.18],1.70,35,'L1','GOLDEN HOUR FOLDS','Translucent folds sweep past at walking pace.'],
[40,[13.5,2.5,3.15,0.18],[7.5,3.8,2.45,0.28],1.70,35,'L1','APPROACH TO THE CORE','Recessed glazing and amber core draw near.'],
[25,[7.5,3.8,2.45,0.28],[2,2,2.2,0.15],1.70,35,'L1>L2','CROSSING THE THRESHOLD','Stepping toward the warm-lit interior threshold.'],
[35,[2,2,2.2,0.15],[-6,0,2.4,0.05],1.70,35,'L2','THE VEIL INTERIOR','Curved membrane wraps the horizon; no people, no clutter.'],
[30,[-6,0,2.4,0.05],[-3.5,5.5,2.6,0.55],1.30,85,'L2>L3','CRAFTSMANSHIP INSPECTION','Leaning in: fibrous ribs, mullions, pointed crown above.'],
[40,[-3.5,5.5,2.6,0.55],[-13.5,0.5,2.85,-0.05],1.55,50,'L3','NOCTURNE GLASS','Night glazing glows 2700K behind the veil.'],
[35,[-13.5,0.5,2.85,-0.05],[4,-3.8,1.95,-0.32],1.70,24,'L3','EXIT TO THE PODIUM','Descending to the fibrous podium and wet asphalt mirror.'],
[30,[4,-3.8,1.95,-0.32],[-12.5,-5.5,3.4,-0.42],1.70,24,'L3>L4a','FIRST LIGHT','Pre-dawn outlines crown, cascade and city mirror.'],
[45,[-12.5,-5.5,3.4,-0.42],[10,-1.5,4.65,-0.10],1.70,24,'L4b','MORNING PROMENADE','Full silhouette panorama, crown to wet street.'],
[90,[10,-1.5,4.65,-0.10],[0,0,3.9908,0],1.70,24,'L4b','SIGNATURE HERO LOCK','Return to exact hero lock. Final 10s held.']];
export const STARTS=ACTS.reduce((a,x,i)=>(a.push((a[i-1]||0)+(i?ACTS[i-1][0]:0)),a),[]);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const clampPose=p=>[clamp(p[0],-15,15),clamp(p[1],-6,6),clamp(p[2],1.8,4.79),clamp(p[3],-0.45,0.55)];
export function actIndexAt(t){t=clamp(t,0,DUR);let i=ACTS.findIndex((a,j)=>t<STARTS[j]+a[0]);return i<0?11:i;}
export function poseAt(t){t=clamp(Number.isFinite(t)?t:0,0,DUR);const i=actIndexAt(t),[d,from,to]=ACTS[i];
 let u=(t-STARTS[i])/d; if(i===0)u=clamp((t-2)/(d-2),0,1); // HB-1 2s hold
 if(i===11)u=clamp((t-STARTS[11])/(d-10),0,1); // HB-2 final 10s hold
 const e=ss(clamp(u,0,1));const pose=from.map((v,k)=>v+(to[k]-v)*e);
 return{act:i,u:clamp(u,0,1),pose:clampPose(t===0||t===DUR?[0,0,3.9908,0]:pose)};}
export function captionAt(t){const i=actIndexAt(t);return{act:i,title:ACTS[i][6],caption:ACTS[i][7],light:ACTS[i][5],eye:ACTS[i][3],lens:ACTS[i][4]};}
export const frameAt=n=>poseAt(clamp(n,0,FRAMES-1)/FPS); // pure-t scrub
