import { DISTRICT_TEXT } from '../../lib/game/districts.config';
import type { Wallpaper } from './title.types';

export const TITLE_STRINGS = {
  menuTitle: 'GLOSS',
  tagline: 'Speed paints the world.',
  continue: 'Continue',
  newGame: 'New game',
  settings: 'Settings',
  credits: 'Credits',
  districts: 'Districts',
  districtsTitle: 'Districts',
  districtsBody: DISTRICT_TEXT.freeRoam,
  districtsClose: 'Cancel',
  quit: 'Turn off afternoon',
  continueMeta: 'Chapter {chapter}, {area}',
  quitTitle: 'Turn off afternoon',
  quitBody: 'The afternoon cannot be turned off. It is always the afternoon in Halcyon Bay.',
  quitOk: 'OK',
  quitAlsoOk: 'Also OK',
  gadgetsLabel: 'Gadgets',
  clockTitle: 'Clock',
  clockCaption: 'Exact time',
  weatherTitle: 'Weather',
  weatherNow: 'Aero',
  weatherCity: 'Halcyon Bay',
  weatherForecast: ['Aero', 'Aero', 'Aero'],
  weatherDays: ['Tomorrow', 'Later', 'Always'],
  meterTitle: 'Gloss usage',
  meterValue: '112%',
  meterCaption: 'Shine: very high',
  fishTitle: 'Fish tank',
  fishCaption: '{count} fish collected',
  wallpaperTitle: 'Wallpaper',
  wallpaperHint: 'Find more wallpapers around the bay.',
} as const;

/** The clock gadget is always this far ahead, and very sure of itself. */
export const WRONG_CLOCK_OFFSET_MINUTES = 197;

export const DEFAULT_WALLPAPER: Wallpaper = { id: 'aurora', label: 'Aurora', recipe: { kind: 'aurora' } };

/** Procedural wallpapers that can be found in the world. Gradients only use style-guide tokens. */
export const FOUND_WALLPAPERS: readonly Wallpaper[] = [
  {
    id: 'lagoon-noon',
    label: 'Lagoon noon',
    recipe: {
      kind: 'css',
      background:
        'radial-gradient(ellipse 50% 20% at 70% 30%, rgba(208,224,236,0.9), transparent 70%), radial-gradient(ellipse 60% 18% at 25% 22%, rgba(234,251,253,0.8), transparent 70%), linear-gradient(to bottom, #0082C3 0%, #2B9DD4 55%, #73DED7 62%, #36C0BB 75%, #238686 100%)',
    },
  },
  {
    id: 'aquarium-glow',
    label: 'Aquarium glow',
    recipe: {
      kind: 'css',
      background:
        'radial-gradient(circle at 30% 20%, rgba(234,251,253,0.6) 0 2%, transparent 3%), radial-gradient(circle at 65% 40%, rgba(234,251,253,0.5) 0 1.5%, transparent 2.5%), radial-gradient(ellipse 80% 50% at 50% 0%, rgba(1,141,219,0.9), transparent 70%), linear-gradient(to bottom, #018DDB 0%, #064E94 70%, #021A61 100%)',
    },
  },
  {
    id: 'greenhouse-mist',
    label: 'Greenhouse mist',
    recipe: {
      kind: 'css',
      background:
        'radial-gradient(ellipse 40% 60% at 70% 20%, rgba(255,255,255,0.7), transparent 70%), linear-gradient(to bottom, #C0D3D1 0%, #8EB8A0 45%, #7CA810 80%, #48860A 100%)',
    },
  },
  {
    id: 'media-dusk',
    label: 'Media dusk',
    recipe: {
      kind: 'css',
      background:
        'radial-gradient(ellipse 30% 12% at 30% 60%, rgba(176,93,174,0.55), transparent 70%), radial-gradient(ellipse 60% 25% at 60% 70%, rgba(54,192,187,0.6), transparent 70%), linear-gradient(to bottom, #021A61 0%, #0A5176 60%, #15858E 100%)',
    },
  },
  {
    id: 'cloud-floor',
    label: 'Cloud floor',
    recipe: {
      kind: 'css',
      background:
        'radial-gradient(ellipse 70% 20% at 50% 75%, #EAE8E4, transparent 70%), radial-gradient(ellipse 40% 15% at 20% 85%, #D0E0EC, transparent 70%), linear-gradient(to bottom, #0082C3 0%, #409ACA 50%, #B4C3CB 75%, #EAE8E4 100%)',
    },
  },
];

/** Invented weather glyph: a glossy sun behind a cloud. */
export const WEATHER_SVG = `<svg viewBox="0 0 64 48" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="ws" cx="40%" cy="35%" r="65%"><stop offset="0" stop-color="#FFF6B0"/><stop offset="0.6" stop-color="#BBCA2E"/><stop offset="1" stop-color="#7CA810"/></radialGradient><linearGradient id="wc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#A3C5DC"/></linearGradient></defs><circle cx="40" cy="18" r="13" fill="url(#ws)"/><path d="M14 42a9 9 0 0 1 1-18 12 12 0 0 1 23-2 9 9 0 0 1 8 14 6 6 0 0 1-4 6z" fill="url(#wc)" stroke="#9EBAD6"/><ellipse cx="26" cy="27" rx="9" ry="4" fill="#fff" opacity="0.8"/></svg>`;

export const FISH_SVG = `<svg viewBox="0 0 40 24" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD27A"/><stop offset="1" stop-color="#E07A1F"/></linearGradient></defs><path d="M4 12c6-8 18-9 26 0-8 9-20 8-26 0z" fill="url(#fg)" stroke="#9A4A10" stroke-width="1"/><path d="M30 12l8-6v12z" fill="#E07A1F" stroke="#9A4A10" stroke-width="1"/><circle cx="11" cy="10" r="1.6" fill="#0C2B5F"/><ellipse cx="16" cy="8" rx="6" ry="2" fill="#fff" opacity="0.6"/></svg>`;
