/** How the 3D view sits on the terminal. */
export const SCENE_VIEW_CONFIG = {
  /** Half-block cells: two pixels per cell, one above the other. */
  pixelsPerRow: 2,
  /** Render scales the settings screen offers (the shared schema allows 0.5..2; a terminal caps at 1). */
  renderScales: [0.5, 0.75, 1],
  /** Crosshair arm length and gap in pixels, and its colour. */
  crosshair: { arm: 2, gap: 2, color: 0xffffff },
  /** Title backdrop: area, orbit speed in degrees per second, eye height and FOV. */
  backdrop: { area: 'lagoon-key', orbitDegreesPerSecond: 4, eyeLift: 140, fov: 100, pitch: -4 },
} as const;
