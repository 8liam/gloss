import { defaultTheme, type StyleInput, type Theme } from 'tui';

/** Aero UI tokens from docs/style-guide.md, as tui colours. */
export const UI_COLORS = {
  ink: '#0c2b5f',
  glassWhite: '#f4f8fc',
  glassFrost: '#e2ebf6',
  glassEdge: '#9ebad6',
  glassBlue: '#045ab4',
  glassBlueDeep: '#054999',
  accent: '#0082c3',
  aqua: '#73ded7',
  lime: '#bbca2e',
  white: '#ffffff',
  flatOutline: '#151e21',
  flatMid: '#a9a4a2',
  flatPanel: '#f6f7f7',
} as const;

/** Named text styles. Each sets its own background so it reads over pixels. */
export const UI_STYLES = {
  panel: { fg: UI_COLORS.glassWhite, bg: UI_COLORS.ink },
  panelMuted: { fg: UI_COLORS.glassEdge, bg: UI_COLORS.ink },
  panelTitle: { fg: UI_COLORS.white, bg: UI_COLORS.glassBlue, bold: true },
  panelAccent: { fg: UI_COLORS.aqua, bg: UI_COLORS.ink, bold: true },
  border: { fg: UI_COLORS.glassEdge, bg: UI_COLORS.ink },
  hudLabel: { fg: UI_COLORS.glassEdge, bg: UI_COLORS.ink },
  hudValue: { fg: UI_COLORS.white, bg: UI_COLORS.ink, bold: true },
  meterFill: { fg: UI_COLORS.aqua, bg: UI_COLORS.ink },
  meterTrack: { fg: UI_COLORS.glassBlueDeep, bg: UI_COLORS.ink },
  meterFlat: { fg: UI_COLORS.flatMid, bg: UI_COLORS.flatOutline },
  prompt: { fg: UI_COLORS.ink, bg: UI_COLORS.glassWhite, bold: true },
  locked: { fg: UI_COLORS.flatMid, bg: UI_COLORS.ink },
  bootText: { fg: UI_COLORS.glassFrost, bg: UI_COLORS.ink },
  bootTitle: { fg: UI_COLORS.white, bg: UI_COLORS.ink, bold: true },
} as const satisfies Record<string, StyleInput>;

/** Highlight and selection in Aero blue, so lists read on the dark panels. */
export const UI_THEME: Theme = {
  ...defaultTheme,
  primary: { fg: UI_COLORS.aqua },
  highlight: { fg: UI_COLORS.white, bg: UI_COLORS.accent, bold: true },
  selected: { fg: UI_COLORS.aqua, bg: UI_COLORS.ink },
  muted: { fg: UI_COLORS.glassEdge, bg: UI_COLORS.ink },
  heading: { fg: UI_COLORS.white, bold: true },
  border: { fg: UI_COLORS.glassEdge },
  surface: { bg: UI_COLORS.ink, fg: UI_COLORS.glassWhite },
};

/** Packed 0xrrggbb to a tui colour. */
export function hexColor(color: number): `#${string}` {
  return `#${(color & 0xffffff).toString(16).padStart(6, '0')}`;
}
