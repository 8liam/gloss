# GLOSS style guide

Halcyon Bay, 2008. Everything here comes from the refs in `docs/research/moodboard.md` (ids `ref-NN`) and the history in `docs/research/aesthetic.md`. Target engine: three.js 0.187 (the version in `package.json`).

## Palette

### Method

Every hex below was sampled, not picked by eye. Script: `docs/research/tools/sample_palette.py`. Inputs: `docs/research/tools/palette-spec.json`. Raw output: `docs/research/tools/palette-samples.txt`.

Steps per sample:

1. Open the ref, crop to the region given as fractions `[x0, y0, x1, y1]` (whole image when no region).
2. Shrink to at most 200 px on the long side.
3. Optionally drop pixels below an HSV saturation floor (`min_sat`) or value floor (`min_val`), so shadows and grey haze do not swamp the subject.
4. Quantise with Pillow median cut to six colours and report each with its pixel share.

To repeat: fetch the refs, then `python docs/research/tools/sample_palette.py docs/research/refs docs/research/tools/palette-spec.json`.

The one exception is the Clarity sky, `#F2F2F2`, which is fixed by the game brief, not sampled.

### Aero palette

| Token | Hex | Ref and crop | Use |
|---|---|---|---|
| `sky-zenith` | `#0082C3` | ref-41, top 25% | Sky dome top, primary accent |
| `sky-mid` | `#007CB8` | ref-41, top 25% | Sky gradient mid stop |
| `sky-horizon` | `#2B9DD4` | ref-41, bottom 25% | Horizon band, fog base |
| `sky-horizon-light` | `#409ACA` | ref-41, bottom 25% | Horizon haze |
| `sky-soft` | `#648FCD` | ref-07, top 35%, sat >= 0.25 | Softer afternoon sky |
| `cloud-lit` | `#D0E0EC` | ref-41, cloud crop, val >= 0.85 | Sunlit cloud side |
| `cloud-shade` | `#A3C5DC` | ref-41, cloud crop, val >= 0.85 | Cloud shadow side |
| `cloud-floor-hi` | `#EAE8E4` | ref-38, whole | Top of the cloud floor |
| `cloud-floor-mid` | `#B4C3CB` | ref-38, whole | Cloud floor mid |
| `cloud-floor-lo` | `#778793` | ref-38, whole | Cloud floor shadow |
| `aqua-shallow` | `#36C0BB` | ref-01, sat >= 0.25, val >= 0.45 | Lagoon shallows |
| `aqua-foam` | `#73DED7` | ref-01, sat >= 0.25, val >= 0.45 | Shallow highlights, foam tint |
| `aqua-teal` | `#238686` | ref-01, sat >= 0.25, val >= 0.45 | Mid-depth water |
| `aqua-deep` | `#0A5176` | ref-01, sat >= 0.25, val >= 0.45 | Deep channel water |
| `splash-ice` | `#B2E1DE` | ref-13, val >= 0.6 | Splash body, glass tint |
| `splash-white` | `#EAFBFD` | ref-13, val >= 0.6 | Splash highlight |
| `tank-azure` | `#018DDB` | ref-12, sat >= 0.5 | Aquarium water |
| `tank-deep` | `#064E94` | ref-12, sat >= 0.5 | Aquarium depth, fog |
| `lime` | `#BBCA2E` | ref-25, sat >= 0.5, val >= 0.45 | Lime accent, sunlit grass tips |
| `lime-mid` | `#A6B61D` | ref-25, sat >= 0.5, val >= 0.45 | Lime secondary |
| `grass` | `#7CA810` | ref-25, sat >= 0.5, val >= 0.45 | Grass base |
| `grass-deep` | `#48860A` | ref-25, sat >= 0.5, val >= 0.45 | Grass shade |
| `grass-wet` | `#435705` | ref-28, sat >= 0.5, val >= 0.3 | Wet grass in shadow |
| `glass-green` | `#3E9A3A` | ref-36, sat >= 0.3, val >= 0.3 | Green glass, orb core |
| `glass-green-hi` | `#9FCD61` | ref-36, sat >= 0.3, val >= 0.3 | Green glass highlight |
| `mint` | `#92D5B7` | ref-30, sat >= 0.25, val >= 0.5 | Fresh growth, eco UI |
| `mist-green` | `#8EB8A0` | ref-22, val >= 0.55 | Greenhouse mist |
| `mist-pale` | `#C0D3D1` | ref-22, val >= 0.55 | Greenhouse fog |
| `aurora-green` | `#9DCB7E` | ref-31, sat >= 0.3, val >= 0.35 | Aurora band |
| `aurora-bright` | `#66BC4E` | ref-31, sat >= 0.3, val >= 0.35 | Aurora core |
| `aurora-lime` | `#B2E48E` | ref-44, sat >= 0.3, val >= 0.3 | Wallpaper aurora highlight |
| `aurora-teal` | `#15858E` | ref-44, sat >= 0.3, val >= 0.3 | Wallpaper aurora body |
| `aurora-ink` | `#086669` | ref-44, sat >= 0.3, val >= 0.3 | Wallpaper aurora base |
| `aurora-violet` | `#B05DAE` | ref-46, sat >= 0.3, val >= 0.3 | Rare accent only |
| `morpho` | `#3D8DE9` | ref-27, centre crop, sat >= 0.35, val >= 0.35 | Iridescent blue |
| `white` | `#FFFFFF` | ref-47, whole | Pure gloss highlight |
| `glass-white` | `#F4F8FC` | ref-43, whole | Glass panel fill |
| `glass-frost` | `#E2EBF6` | ref-43, whole | Frosted glass |
| `glass-edge` | `#9EBAD6` | ref-43, whole | Glass border |
| `glass-blue` | `#045AB4` | ref-43, whole | Glass title bar tint |
| `glass-blue-deep` | `#054999` | ref-43, whole | Glass tint shadow |
| `gel-blue` | `#32659B` | ref-47, whole | Gel button body |
| `ink` | `#0C2B5F` | ref-47, whole | Text on glass |
| `chrome-hi` | `#D9DAD8` | ref-34, whole | Chrome highlight |
| `chrome-mid` | `#A3A19C` | ref-34, whole | Chrome body |
| `chrome-lo` | `#7C7974` | ref-34, whole | Chrome falloff |
| `chrome-dark` | `#2B2B29` | ref-34, whole | Chrome reflection dark |
| `ice` | `#BDD7EB` | ref-42, val >= 0.5 | Cold glass, ice |
| `server-blue` | `#092C7D` | ref-39, sat >= 0.4, val >= 0.35 | The Cloud server glow |
| `server-navy` | `#021A61` | ref-39, sat >= 0.4, val >= 0.35 | The Cloud dark base |

### Clarity (flat) palette

Clarity is greyscale plus one flat accent.

| Token | Hex | Source | Use |
|---|---|---|---|
| `flat-sky` | `#F2F2F2` | Game brief (not sampled) | Every Clarity sky and background |
| `flat-panel` | `#F6F7F7` | ref-51, whole | Flat surfaces |
| `flat-line` | `#E0E2E4` | ref-51, whole | Dividers |
| `flat-mid` | `#A9A4A2` | ref-52, whole | Secondary fills |
| `flat-dim` | `#70726F` | ref-51, whole | Disabled text, far geometry |
| `flat-outline` | `#151E21` | ref-51, whole | Outlines and type |
| `flat-accent` | `#0082C3` | ref-41, top 25% | The one accent, always as a solid fill |

The red in ref-52 (`#E51401`) is excluded on purpose: see the Mirror's Edge rule below.

## Materials

All are `THREE.MeshPhysicalMaterial`. Set `renderer.toneMapping` per area (see Lighting). Use a PMREM environment map from the area's Sky; gloss is mostly reflection, so a missing env map kills the look.

| Material | color | roughness | metalness | clearcoat | clearcoatRoughness | transmission | ior | thickness | iridescence | iridescenceIOR | sheen | Refs |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Glass (panes, tubes, domes) | `#E2EBF6` | 0.05 | 0 | 1 | 0.03 | 0.95 | 1.5 | 0.4 | 0 | n/a | 0 | ref-43, ref-15, ref-21, ref-09 |
| Tinted glass (title-bar glass) | `#045AB4` | 0.08 | 0 | 1 | 0.05 | 0.6 | 1.5 | 0.2 | 0 | n/a | 0 | ref-43, ref-53 |
| Glossy plastic (gel buttons, gadgets, kiosks) | per token, e.g. `#32659B` | 0.25 | 0 | 1 | 0.04 | 0 | 1.5 | 0 | 0 | n/a | 0 | ref-47, ref-54 |
| Chrome trim | `#D9DAD8` | 0.08 | 1 | 0.4 | 0.1 | 0 | 1.5 | 0 | 0 | n/a | 0 | ref-34 |
| Water (lagoon surface) | `#36C0BB` | 0.04 | 0 | 0 | 0 | 0.85 | 1.333 | 2.5 | 0 | n/a | 0 | ref-01, ref-08, ref-37 |
| Water (tank, seen through glass) | `#018DDB` | 0.1 | 0 | 0 | 0 | 0.7 | 1.333 | 4 | 0 | n/a | 0 | ref-12, ref-09 |
| Wet grass | `#7CA810` | 0.35 | 0 | 0.6 | 0.15 | 0 | 1.5 | 0 | 0 | n/a | 0.4, sheenColor `#BBCA2E`, sheenRoughness 0.5 | ref-28, ref-33, ref-25 |
| Bubble | `#FFFFFF` | 0 | 0 | 1 | 0 | 1 | 1.33 | 0.02 | 1 | 1.3 | 0 | ref-14, ref-13 |
| Orb (glass marble, gadget orb) | `#3E9A3A` | 0.02 | 0 | 1 | 0 | 0.9 | 1.52 | 1.5 | 0.2 | 1.3 | 0 | ref-36, ref-34 |
| Iridescent wing, aura | `#3D8DE9` | 0.3 | 0.2 | 1 | 0.1 | 0 | 1.5 | 0 | 1 | 1.6 | 0 | ref-27 |
| Solar glass | `#092C7D` | 0.12 | 0.3 | 1 | 0.05 | 0 | 1.5 | 0 | 0.15 | 1.4 | 0 | ref-26 |

Notes:

- Water: set `attenuationColor` to `aqua-teal` (`#238686`) and `attenuationDistance` to 1.5 so depth darkens toward teal (ref-01). Add a scrolling normal map built from ref-37's ripple pattern.
- Bubble: `iridescenceThicknessRange` `[100, 400]` gives thin-film rainbow rims. Keep `transmission` at 1 so the bubble reads as a rim, not a ball (ref-14).
- Wet grass: drive the droplets with a separate instanced sphere using the Bubble material at scale 0.02 (ref-28).
- Caustics: project a scrolling caustic texture with a light cookie or a decal onto floors under water (ref-10, ref-09). Not a material param.
- Transmission is expensive. Glass tubes in Aquarium Plaza can fall back to `transparent: true, opacity: 0.35` beyond 40 m.

## Lighting per area

Sun angles are elevation above the horizon and azimuth from north, clockwise. Feed them to `THREE.MathUtils.setFromSphericalCoords` for both the `Sky` uniform `sunPosition` and the `DirectionalLight`. Sky params are the `three/addons/objects/Sky.js` uniforms. Fog is `THREE.FogExp2`. Bloom is `UnrealBloomPass` (threshold, strength, radius).

| Area | Time | Sun elev / az | turbidity | rayleigh | mieCoefficient | mieDirectionalG | Fog colour | Fog density | Bloom thr / str / rad | Tone mapping, exposure | Refs |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Lagoon Key | 11:00 | 55 / 140 | 2 | 1.2 | 0.003 | 0.8 | `#2B9DD4` | 0.0015 | 0.9 / 0.35 / 0.4 | AgX, 0.9 | ref-41, ref-01, ref-07 |
| Aquarium Plaza | 13:00, indoor tanks | 65 / 180 | 3 | 1.5 | 0.005 | 0.8 | `#064E94` (inside), `#2B9DD4` (outside) | 0.02 inside, 0.0015 outside | 0.75 / 0.6 / 0.5 | AgX, 1.0 | ref-12, ref-09, ref-10 |
| Skyrail Heights | 16:30 | 28 / 245 | 4 | 2 | 0.005 | 0.85 | `#409ACA` | 0.001 | 0.85 / 0.45 / 0.4 | AgX, 0.95 | ref-18, ref-16, ref-17 |
| Greenhouse Arcology | 09:00, misty | 30 / 100 | 6 | 2.5 | 0.01 | 0.9 | `#C0D3D1` | 0.012 | 0.7 / 0.5 / 0.6 | AgX, 1.05 | ref-22, ref-29, ref-21 |
| Media District | 19:30, dusk | 4 / 290 | 8 | 3 | 0.008 | 0.75 | `#0A5176` | 0.004 | 0.6 / 0.9 / 0.5 | ACES Filmic, 1.1 | ref-35, ref-44, ref-32 |
| The Cloud (gloss) | noon above cloud | 70 / 180 | 1.5 | 0.8 | 0.002 | 0.8 | `#EAE8E4` | 0.006 | 0.85 / 0.5 / 0.5 | AgX, 0.9 | ref-38, ref-41 |
| The Cloud (server core) | interior | n/a, no Sky | n/a | n/a | n/a | n/a | `#021A61` | 0.03 | 0.5 / 1.0 / 0.6 | ACES Filmic, 1.0 | ref-39, ref-40 |
| Clarity zones | flat | n/a, no Sky | n/a | n/a | n/a | n/a | `#F2F2F2` | linear `Fog`, near 60, far 200 | off | `NoToneMapping`, 1.0 | ref-52, ref-51 |

Why these values:

- Low turbidity and rayleigh give the clean saturated blue of ref-41. The three.js example default (rayleigh 3, mieCoefficient 0.025) is too hazy for Aero.
- AgX rolls bright speculars to white rather than to saturated yellow. That is the hot-white gloss of ref-47 and ref-43. Media District switches to ACES Filmic for punchier emissive billboards (ref-35).
- Greenhouse fog density is ten times Lagoon Key's, for the indoor mist of ref-22 and the light shafts of ref-29. Add god rays only here.
- Lens flare (`three/addons/objects/Lensflare.js`) only in Lagoon Key and The Cloud gloss, both with the sun in view (ref-33).

## Clarity (flat) counterpart rules

Clarity is the "flat design" update. Where it spreads, these rules replace everything above.

- No specular. Swap every material to `MeshBasicMaterial` or `MeshLambertMaterial` with `flatShading: true`. No env map, no clearcoat, no transmission.
- No gradients. One solid colour per face from the Clarity palette. No vertex-colour ramps, no gradient textures.
- Sky is `#F2F2F2`, solid. Remove the `Sky` object.
- Outline: 2 px screen-space outline in `flat-outline` `#151E21`, via an inverted-hull mesh or an edge pass. Gloss objects never get outlines.
- Bloom, lens flare and fog colour shifts are off. Fog is linear `#F2F2F2`.
- Type switches to the neo-grotesque stand-in (see Typography), set in sentence case at one weight.
- Shadows are off or hard-edged; no ambient occlusion.
- The transition (Clarity spreading) drains saturation first, then gloss, then shape detail. This mirrors the Frutiger Metro step described in `docs/research/aesthetic.md`.

## Typography

Never ship Helvetica, Frutiger or Segoe. Licences below were read from the files linked, on 2026-12-15.

| Role | Font | Licence | Licence file |
|---|---|---|---|
| Primary UI and HUD (Frutiger and Segoe stand-in) | Open Sans | SIL OFL 1.1 | https://raw.githubusercontent.com/google/fonts/main/ofl/opensans/OFL.txt |
| Fallback humanist, wide script coverage | Noto Sans | SIL OFL 1.1 | https://raw.githubusercontent.com/google/fonts/main/ofl/notosans/OFL.txt |
| Clarity type and the "credits in Helvetica" ending | Inter | SIL OFL 1.1 | https://raw.githubusercontent.com/google/fonts/main/ofl/inter/OFL.txt |

Why Open Sans: it is a humanist sans by Steve Matteson (google/fonts `ofl/opensans/METADATA.pb`), the designer WP-METRO credits with the Segoe family. No Reserved Font Name is declared, so subsetting and WOFF2 conversion are fine.

Why not Selawik: it is OFL 1.1 (https://raw.githubusercontent.com/microsoft/Selawik/master/LICENSE.txt) and built as a Segoe UI fallback, but it declares "Reserved Font Name Selawik". A subset or WOFF2 build is arguably a Modified Version and would have to be renamed. Use it only unmodified, if at all.

Also checked and OFL 1.1, as alternates: Mukta (`ofl/mukta/OFL.txt`), Hind (`ofl/hind/OFL.txt`), Fira Sans (`ofl/firasans/OFL.txt`), all under https://raw.githubusercontent.com/google/fonts/main/.

Scale: HUD body 15 px, labels 13 px, titles 26 px in Open Sans SemiBold. Aero copy is sentence case. Clarity copy is all lowercase in Inter Regular, a nod to the Zune and Metro lowercase type (WP-FLAT, see `aesthetic.md`).

## UI kit

All snippets use the palette tokens as CSS custom properties.

```css
:root {
  --sky-zenith: #0082C3; --sky-horizon: #2B9DD4; --aqua-shallow: #36C0BB;
  --lime: #BBCA2E; --grass: #7CA810; --white: #FFFFFF;
  --glass-white: #F4F8FC; --glass-frost: #E2EBF6; --glass-edge: #9EBAD6;
  --glass-blue: #045AB4; --gel-blue: #32659B; --ink: #0C2B5F;
  --aurora-ink: #086669; --aurora-teal: #15858E; --aurora-lime: #B2E48E;
  --flat-sky: #F2F2F2; --flat-outline: #151E21;
}
```

### Pill button (gel)

Gel body with a white top-half highlight, from the Aqua gel buttons in ref-47 and ref-54.

```css
.pill {
  position: relative; overflow: hidden;
  padding: 8px 22px; border-radius: 999px;
  border: 1px solid rgba(12, 43, 95, 0.45);
  color: var(--white); font: 600 15px/1 "Open Sans", sans-serif;
  background: linear-gradient(to bottom, #658CB4 0%, var(--gel-blue) 50%, var(--glass-blue) 51%, #3D8DE9 100%);
  box-shadow: 0 2px 6px rgba(4, 73, 153, 0.35), inset 0 -2px 4px rgba(255, 255, 255, 0.25);
  text-shadow: 0 1px 1px rgba(12, 43, 95, 0.6);
}
.pill::before { /* specular cap */
  content: ""; position: absolute; left: 6%; right: 6%; top: 1px; height: 48%;
  border-radius: 999px 999px 40% 40%;
  background: linear-gradient(to bottom, rgba(255, 255, 255, 0.9), rgba(255, 255, 255, 0.15));
}
.pill.lime { background: linear-gradient(to bottom, #CCD762 0%, var(--lime) 50%, var(--grass) 51%, #A6B61D 100%); }
```

`#658CB4` and `#CCD762` are tints of `gel-blue` and `lime` (25% toward white), not new samples. `#3D8DE9` is `morpho` (ref-27) and `#A6B61D` is `lime-mid` (ref-25).

### Glass panel

Frosted panel with blur, white rim and a top sheen, from ref-43 and ref-45.

```css
.glass {
  border-radius: 10px;
  background: linear-gradient(to bottom, rgba(244, 248, 252, 0.55), rgba(226, 235, 246, 0.30));
  border: 1px solid rgba(158, 186, 214, 0.9);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 8px 24px rgba(4, 73, 153, 0.25);
  backdrop-filter: blur(14px) saturate(160%);
  -webkit-backdrop-filter: blur(14px) saturate(160%);
}
.glass.titlebar { /* tinted title-bar glass, ref-43 */
  background: linear-gradient(to bottom, rgba(4, 90, 180, 0.55), rgba(5, 73, 153, 0.40));
  backdrop-filter: blur(8px) saturate(180%);
}
```

Blur values: 14 px for HUD panels, 8 px for title bars, 24 px for full-screen menus. If `backdrop-filter` is missing, fall back to `rgba(244, 248, 252, 0.9)`.

### Orb

Round glossy button or gadget orb, from ref-36 and ref-34.

```css
.orb {
  width: 56px; height: 56px; border-radius: 50%; position: relative;
  background: radial-gradient(circle at 50% 120%, var(--aurora-lime) 0%, #3E9A3A 45%, #16631D 100%);
  box-shadow: 0 4px 10px rgba(22, 99, 29, 0.45), inset 0 0 0 1px rgba(255, 255, 255, 0.5);
}
.orb::before { /* top reflection */
  content: ""; position: absolute; left: 14%; right: 14%; top: 5%; height: 45%;
  border-radius: 50%;
  background: linear-gradient(to bottom, rgba(255, 255, 255, 0.95), rgba(255, 255, 255, 0));
}
.orb::after { /* bottom bounce light */
  content: ""; position: absolute; left: 25%; right: 25%; bottom: 6%; height: 18%;
  border-radius: 50%; background: radial-gradient(rgba(178, 228, 142, 0.8), transparent 70%);
}
```

`#3E9A3A` and `#16631D` are ref-36 samples.

### Highlight and reflection gradients

```css
/* Wet top highlight for any glossy shape */
.gloss-hi { background-image: linear-gradient(to bottom, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0.2) 50%, rgba(255,255,255,0) 51%); }
/* Floor reflection under a gadget or icon (ref-45 dock shelf) */
.reflect { transform: scaleY(-1); opacity: 0.35; mask-image: linear-gradient(to top, #000 0%, transparent 60%); }
/* Horizon glow strip (ref-41) */
.horizon { background: linear-gradient(to bottom, var(--sky-zenith), var(--sky-horizon) 70%, #D0E0EC); }
```

### Aurora wallpaper recipe

For loading screens and Media District billboards. Built from ref-44 (wallpaper) and ref-31 (real aurora).

```css
.aurora {
  background:
    radial-gradient(ellipse 60% 30% at 30% 55%, rgba(178, 228, 142, 0.85), transparent 70%),
    radial-gradient(ellipse 80% 25% at 60% 45%, rgba(21, 133, 142, 0.9), transparent 70%),
    radial-gradient(ellipse 50% 40% at 80% 70%, rgba(157, 203, 126, 0.5), transparent 70%),
    linear-gradient(to bottom, #021A61 0%, var(--aurora-ink) 55%, var(--aurora-teal) 100%);
}
.aurora::after { /* light streaks */
  content: ""; position: absolute; inset: 0; mix-blend-mode: screen; opacity: 0.5;
  background: repeating-linear-gradient(100deg, transparent 0 40px, rgba(255,255,255,0.18) 44px, transparent 52px);
  filter: blur(6px);
}
```

Order: navy base (`server-navy`), teal body, lime highlight band, soft streaks in screen blend. Animate the band positions slowly (40 s loop). `#B05DAE` violet (ref-46) may appear as one small band, never as the base.

## Do and don't

Do:

- Keep nature and tech together in every frame: sky, water or grass in view at all times outside The Cloud core (ref-05, ref-23, ref-26).
- Make highlights hot white and crisp; gloss is a hard specular plus a soft env reflection (ref-47, ref-34).
- Use rounded corners and pills for all UI (ref-47, ref-48).
- Use the sampled palette tokens; add a colour only with a new sampled ref.
- Show water as clear and readable, with visible floors and caustics (ref-01, ref-10).
- Use bokeh and flare sparingly as a screen-space layer (ref-32, ref-33).

Don't:

- Don't copy any real product. Parody the style, never a real OS, console menu, phone or player. Screenshot refs (ref-43 to ref-54) are for studying light and material only (ref-43, ref-48).
- Don't show real logos, OS names, product names or trademarks anywhere in game: every billboard and gadget gets an invented name. ref-35 has real ads; take its density and glow, not its content.
- Don't borrow anything from Mirror's Edge: no red runner-vision highlights on climbable or route objects, no red-on-white city. Route hints use `aqua-foam` `#73DED7` or `lime` `#BBCA2E` glows instead (ref-01, ref-25). This is also why ref-52's red is left out of the Clarity palette.
- Don't drift into Y2K (silver on black, cyber type), Vaporwave (pink sunsets, statues, glitch) or Dark Aero outside The Cloud core (`docs/research/aesthetic.md`).
- Don't put gradients, specular or outlines on the wrong side: gloss objects never get outlines, Clarity objects never get gradients (ref-52, ref-43).
- Don't ship any ref image or any pixels from one. Fair use, NC and ND refs are reference only (`docs/research/moodboard.md`).
- Don't ship Helvetica, Frutiger or Segoe font files.
