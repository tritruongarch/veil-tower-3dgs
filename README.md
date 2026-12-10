# Veil Tower — 3D Gaussian Splatting Viewer

**▶ Live viewer + Play Tour:** https://tritruongarch.github.io/veil-tower-3dgs/

Hyper-realistic 3DGS viewer built from a single architectural image, rendered in the browser with the open-source PlayCanvas engine and a SuperSplat SOG payload.

- **Gaussians:** 1,243,057 (SH3, zero pruning)
- **SOG payload:** 15,743,226 bytes (19.58× compression from the 308,279,730-byte archival PLY)
- **Total runtime payload:** 18,649,350 bytes (17.785 MiB), within the 25,000,000-byte budget
- **Hero camera:** locked to the original 1143×2055 composition (V00, VFOV 54.38°)
- **Modes:** Hero (locked) · Orbit (clamped ±12° core / ±15° max horizontal, ±6° vertical) · Fly (WASD + mouse, bounded)
- **▶ Play Tour (new):** 12 acts · 480 seconds · 14,400 frames at 30 fps — deterministic pose = f(t), scrub bar, act captions, hero-lock opening and closing holds. Press **▶ Play Tour** in the live viewer.
- **Cost:** 100% free, open-source toolchain

Full measured QA record: [reports/VEIL_TOWER_MASTER_QA_REPORT.md](reports/VEIL_TOWER_MASTER_QA_REPORT.md)

Note: Gate 04 (Hero Lock) and Gate 06 (local viewer verification) are CONDITIONAL — see the QA report for the exact measured deltas and the owner-waiver basis.

Honest limit: the splat is single-viewpoint, so Play Tour is an orbit-pose proxy within the locked camera clamps — not a true interior eye-level walkthrough, and lighting acts are captions only (no relighting inside the splat).
