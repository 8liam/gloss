# UI visual QA

Screens from `ui-lab.html` at 1280x720 in Chromium (new headless mode), checked against the UI kit in `docs/style-guide.md`. Final captures are in `docs/qa/ui/`.

To repeat: serve the repo with Vite, open `ui-lab.html?screen=<name>` (`boot`, `title`, `settings`, `pause`, `hud`, `photo`, `credits`, `credits-flat`). Add `&fast` for a short boot and `&nolab` to hide the lab panel.

## Pass 1

- `theme.css` loaded after the component stylesheets, so the kit's `.glass` fill (55% white) beat every component fill. The boot prompt body turned grey and Pip's bubble went see-through. Fix: import the theme first in `ui-root`.
- `?nolab` did not hide the lab panel: `.lab { display: flex }` overrode `[hidden]`.
- The HUD sat on flat navy, which hid how glass reads over a bright scene. The lab body now paints a sky and lagoon stand-in for the game canvas.
- The meter's "G" orb cap read as a dark disc. It now uses an aqua-to-blue orb gradient.
- Aurora light streaks looked like rain. Lower opacity, more blur, masked to the centre.

## Pass 2

- Pip's bubble and dolphin stacked the wrong way round. The bubble now sits above the dolphin with its tail pointing down.
- The meter cap's `z-index` leaked above the pause overlay's blur. Every layer now isolates its stacking context.
- Credits focused the scrolling viewport on open, which paused the roll. Focus now starts on Close.
- Flat credits drifted to the centre and showed the rounded Aero focus glow. They now align left under the heading with a hard 2 px outline focus.
- Pip and the dialogue box stayed on screen in photo mode with "Hide HUD" on. They now hide too.
- The wallpaper gadget fell below the fold at 720 px. Gadgets are more compact.

## Pass 3

- `flat-dim` text on `flat-sky` measured 4.34:1, below AA. Flat secondary text now uses `flat-outline`; a unit test checks every text pair.
- Ad-hoc greys (`#33507a`, `#23406b`) became one `--ink-soft` token (ink at 85%).
- Boot progress ran on `requestAnimationFrame`, which stalls in background tabs and some headless runs. It now ticks on a timer.

## Pass 4

- HUD with dialogue, flat toasts, a strike and a carried orb: the dialogue box overlapped the speed cluster. It now fits between Pip and the cluster.
- Strike 2 with colourblind mode and photosensitive mode: striped meter fill, flat grey edges, no checkpoint flash.

## Not covered

- Real game canvas behind the HUD. The lab uses a CSS stand-in.
- Screen readers. Roles and labels are set, but no screen reader was run.
- Viewports other than 1280x720.
