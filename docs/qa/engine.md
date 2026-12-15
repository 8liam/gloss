# Engine look pass

Before and after shots of the dev sandbox on the engine showcase page (`showcase.html`), checked against `docs/style-guide.md`. Each pair uses the same camera.

| Shot | URL | Before | After |
|---|---|---|---|
| Plaza | `showcase.html?preset=high&pose=-2,2.2,6,12,3` | ![](engine/high-plaza.png) | ![](engine/high-plaza-v2.png) |
| Lagoon | `showcase.html?preset=high&pose=-30,1.6,-24,10,-14` | ![](engine/high-lagoon.png) | ![](engine/high-lagoon-v2.png) |
| Flat district | `showcase.html?preset=potato&nopaint&pose=20,60,25,0,-89` | ![](engine/potato-flat-district.png) | ![](engine/potato-flat-district-v2.png) |

Shots are 1280x720 from headless Chromium on WebGPU (Metal).

## What was wrong

- Sky and horizon washed out. Fog did it. The noon fog was near-white `#BFE8FF` at density 0.0012, so everything past about a kilometre faded to white. The open sea reflected that same colour as its horizon. The physical sky model cannot reach the guide's saturated blues on its own.
- Clouds were smears. The march had no length cap, so low rays took 100 m+ steps and banded. Fractal noise with a soft threshold gave fog banks, not puffs.
- The glass stripes were not glass at all. The billboard and the orbs use the `screen` material. Its scanlines ran at 40 bands per metre and aliased into moire at any distance. The dense strip on the tower is the ladder, which is real geometry. The glass itself had no highlight, so panes read as flat tinted slabs.
- The boardwalk grain was a sine wave running across the walk, offset by a little noise, which from standing height reads exactly like wind ripples in sand.
- Water mixed toward `#3FF0E6` and `#0A8FC8` and reflected a white sky, so the lagoon looked grey-blue.

## What changed

- Sky: every preset now blends an art-directed gradient over the physical sky (`skyZenith`, `skyHorizon`, `skyGradientMix`, `skyGradientGain` in `sky.config.ts`). Noon uses the guide's `#0082C3` zenith and `#2B9DD4` horizon. The environment map uses the same sky, so glass and chrome reflect blue.
- Fog: noon fog is now `#5AB4E2` at 0.0004. That is a third of the old density.
- Grade: noon exposure 0.8 to 0.92. Post saturation 1.45 to 1.5, contrast 1.12 to 1.18.
- Clouds: 2.5D cumulus. A 2D noise map sets how tall each puff grows above a flat base, so they read as domes with crisp edges. One 3D octave roughens the surface. Bases shade toward the guide's cloud shadow `#A3C5DC`. The march is capped at 900 m with a per-pixel jittered start, and it exits early once a ray is opaque.
- Glass: a new `glass` pattern adds an Aero gloss sweep. It is a wide soft diagonal band plus a thin sharp one, and part of it follows the view so it slides as you move.
- Screen: 1.5 scan bands per metre instead of 40, with lower scan contrast.
- Wood: planks 0.22 m wide and 2.4 m long. Each plank has staggered end joints, a dark seam, its own tone and grain along its length.
- Water: shallows `#36C0BB`, deep `#0082C3`. The planar reflection is tinted toward `#73DED7`, so the lagoon stays turquoise under a blue sky.

## Performance

The target is `high` at 60 fps at 1920x1080 on an M1 MacBook Air. No preset now renders above device pixel ratio 1 (see `quality.config.ts`).

Measured with `showcase.html?bench=10`: 10 s camera orbit, 30 warmup frames dropped. Headless Chromium with vsync and the frame-rate limit off. Viewport 1920x1080.

| Build | Preset | Backend | Avg ms | p95 ms |
|---|---|---|---|---|
| Before look pass | high | webgpu | 12.02 | 13.3 |
| First cumulus try (3D Worley) | high | webgpu | 22.2 | 27.5 |
| Two-octave puff map | high | webgpu | 9.14 | 10.9 |
| After (one-octave map) | high | webgpu | 10.04 | 11.8 |
| After (one-octave map) | high | webgl2 | 12.07 | 14.7 |
| After (one-octave map) | medium | webgpu | 8.9 | 10.6 |

The two-octave map looked slightly better, but its third noise call per step crashed swiftshader's WebGL2 in the e2e run. Folding it into one fractal call fixed the crash and cost 3 ms, so the map is one octave.

Caveat: this machine is an Apple M6, not an M1 Air. The M1 Air GPU is several times slower, so these numbers do not prove the target. They show the look pass made high cheaper than before. With clouds off, high runs at 7.7 ms here, so the clouds cost about 2.3 ms at 1080p and the rest of the frame is the scene, shadows, the water reflector pass and post. The clouds keep 20 steps on high because the bench holds on this machine. If the Air misses 16.7 ms, drop `cloudSteps` on high to 12 first.
