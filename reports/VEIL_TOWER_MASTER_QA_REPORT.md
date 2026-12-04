# VEIL TOWER 3DGS — MASTER QA REPORT

All values below are exact measured values. No threshold was revised after the fact and no PASS was fabricated.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Gate 01 Source Integrity (1143×2055) | FULL PASS | — |
| Gate 02 16-View Dataset | FULL PASS | — |
| Gate 03 Training (20,000 iter, step-000019999) | FULL PASS | 1,243,057 Gaussians; whole-image PSNR 33.773 dB; SSIM 0.9692; LPIPS 0.0321; sky PSNR 42.074 dB (hybrid skybox NOT triggered) |
| Gate 04 Hero Lock | **CONDITIONAL** | See deltas below |
| Gate 05 Multi-Angle Probes + Void Audit | FULL PASS | 13/13 probes PASS; max unexplained voids 0 px; deviation register 0 deviations |
| Phase E SOG Compression | FULL PASS | See below |
| Gate 06 Local Viewer Verification | **CONDITIONAL** | Owner waiver (see below) |
| Phase G Publish | Executed under owner auto-execute order | This repository |

## Gate 04 CONDITIONAL — exact deltas

- Tower Silhouette IoU (GrabCut): **0.97543** vs ≥ 0.98 required (delta −0.00457)
- Major Edge Preservation (F01–F06, Canny): **91.125%** vs ≥ 95.0% required (delta −3.875 points)
- `hero_camera.json` saved: PASS
- Other hero metrics cleared: whole-image PSNR 33.773 dB; SSIM 0.9692 (≥ 0.90); LPIPS 0.0321; tower PSNR 31.242 dB (≥ 30.0); veil 32.384 / 32.040 dB (≥ 28.0); glass 31.304 dB (≥ 28.0); podium 30.587 dB (≥ 28.0); fibrous 28.405 dB (≥ 28.0)
- Ruling: CONDITIONAL (accepted to proceed), logged permanently with these deltas. Retraining was ruled counterproductive.

## Gate 05 — measured probe PSNR (known region)

Hero V00 33.773 dB; range 32.137 dB (V04 +12°) to 34.38 dB (V07 pitch −8°). V01 −12° 32.191; V02 −6° 32.836; V03 +6° 33.626; V05 −20° 32.534; V06 +20° 32.653; V08 +8° 33.931; V09 33.031; V10 32.24; V11 33.203; V12 33.301. UNKNOWN% grows with angle (12.4% at 6° → 40.2% at −20°); unk_haze max 2.267% at V05, 1.055% at V06. ±20° shows expected single-image edge streaks, hence the viewer orbit clamps.

## Phase E — SOG compression

- Archival PLY: 308,279,730 bytes, SHA-256 `d2ac10b2ec394cd766b9522bceda687e3a2bde4f2b2111311449315dc85f2c57`, unchanged before/after (never modified; not published in this repo).
- `splats/veil_tower.sog`: 15,743,226 bytes (19.58×), @playcanvas/splat-transform v3.13.1, SH3, 1,243,057 Gaussians intact, zero pruning, no SH-band fallback needed.
- Total runtime payload: 18,649,350 bytes (17.785 MiB) vs 25,000,000-byte budget: PASS, 6,350,650 bytes (25.40%) headroom.
  - veil_tower.sog 15,743,226 + playcanvas.min.mjs 2,895,086 + viewer.js 7,281 + viewer.css 1,556 + index.html 1,017 + camera_clamps.json 617 + hero_camera.json 567 = 18,649,350.
- Visual QA (headless Chromium SwiftShader, eye-checked): F01 crown sharp, no floaters — PASS. F06 fibrous podium crisp at hero and closeup, no holes — PASS. F15 wet-road reflections intact, no banding — PASS. Hero vs hero render center-crop 23.29 dB at half resolution (includes tonemap difference; indicative only).

## Gate 06 CONDITIONAL — local viewer verification + owner waiver

Headless checks passed: hero boot exact V00 (yaw 0 / pitch 0 / r 3.9908), no auto-orbit, crown/podium unclipped; clamps enforced (20°/10°/r99 request clamped to 15°/6°/4.79); ±12° orbit silhouette holds, no voids; fly bounds enforced; reset exact; mobile 390×844 DPR2 full tower; console errors 0; failed requests 0.

Not exercised headless: real-GPU FPS/look, WASD key-simulated fly, fullscreen toggle (API present). Gate 06 is therefore CONDITIONAL. The owner waived the personal real-GPU check and ordered auto-execution with Neon; Phase G was unlocked on that basis. Real-GPU verification on the owner's device remains NOT TESTED at publish time.

## Viewer locks

- Hero camera V00: 1143×2055, aspect 0.556204, fl 2000.0, cx 571.5, cy 1027.5, VFOV 54.3837°, pivot [0, 0, −3.990806].
- Orbit clamps: yaw ±12° core / ±15° hard max; pitch ±6°; radius 1.8–4.79; ≥2% frame-edge margin at max zoom-out.
- Fly bounds: |x| ≤ 3.0, y −3.0…3.0, z −6.5…0.8, min tower clearance from pivot 1.2.
- No hybrid skybox (sky PSNR 42.074 dB); full 3DGS sky rendered natively.
- 100% free open-source toolchain; zero paid services, zero cloud GPU credits for Phase E/F/G.

## Gate 07 — live verification (GitHub Pages, 4 Dec 2026)

Live: https://tritruongarch.github.io/veil-tower-3dgs/ (repo tritruongarch/veil-tower-3dgs, Pages main/root, HTTPS enforced). Measured headless Chromium (SwiftShader software rendering) via CDP + curl; real-GPU FPS/look still NOT TESTED.

- G7-1 Live URL: HTTP 200 — PASS.
- G7-2 Downloaded bytes: `splats/veil_tower.sog` decoded 15,743,226 bytes, SHA-256 `bb52ff2a66d43f455eccc894fdc7599824c0efb9a2211480f038973b791038d8`, byte-identical to local SOG. GitHub Pages serves gzip: SOG wire 15,731,522 bytes (curl Content-Length) / 15,740,516 CDP encodedDataLength incl. headers. Total runtime decoded 18,649,350 bytes vs 25,000,000 budget — PASS. Live wire total measured in browser: 16,506,567 bytes (5 resources fetched: index, viewer.css, viewer.js, playcanvas.min.mjs, veil_tower.sog; config JSONs are published but not fetched by the page at runtime).
- G7-3 Failed requests: 0 (no 404/403/500). MIME: index text/html; viewer.css text/css; viewer.js application/javascript; playcanvas.min.mjs text/javascript; veil_tower.sog application/octet-stream; hero_camera.json + camera_clamps.json application/json (curl-verified 200). All gzip-encoded — PASS.
- G7-4 Console errors: 0; uncaught exceptions: 0 — PASS.
- G7-5 Hero boot: exact V00 (mode hero, yaw 0, pitch 0, radius 3.9908), state unchanged after screenshot wait (no auto-orbit); eye-checked live screenshot: crown F01 unclipped, fibrous podium F06 crisp, wet-road reflections F15 intact — PASS.
- G7-6 Clamps enforced live: request yaw 20/pitch 10/r 99 → 15/6/4.79; request −20/−10/0.1 → −15/−6/1.8. Orbit +12° silhouette holds, no voids, expected single-image edge streaks at frame edges. Fly mode enters with bounded position; Reset restores exact hero state (yaw 0/pitch 0/r 3.9908). Fullscreen button present, document.fullscreenEnabled true, requestFullscreen wired (not exercised headless) — PASS (fullscreen toggle itself NOT TESTED headless).
- G7-7 Mobile 390×844 DPR2: full tower crown-to-podium visible, no clipping, UI buttons no overlap; composition sits right-of-center with thin streak bands at extreme top/bottom from widened VFOV (same note as Gate 06) — PASS with note.
- G7-8 Screenshots saved locally: web/screenshots/gate07_live_desktop_hero.png, gate07_live_orbit.png, gate07_live_mobile.png.

Gate 07 verdict: PASS (headless). NOT TESTED: real-GPU FPS/look on owner's device, WASD key-simulated fly, fullscreen toggle exercised. This Gate 07 section was appended to the local report copy only; committing it to the repo awaits a browser upload if owner/Neon want it published.
