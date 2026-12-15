/** Palette tokens from docs/style-guide.md, for code that needs raw values (contrast tests, canvas). */
export const PALETTE = {
  skyZenith: '#0082C3',
  skyHorizon: '#2B9DD4',
  aquaShallow: '#36C0BB',
  aquaFoam: '#73DED7',
  lime: '#BBCA2E',
  grass: '#7CA810',
  white: '#FFFFFF',
  glassWhite: '#F4F8FC',
  glassFrost: '#E2EBF6',
  glassEdge: '#9EBAD6',
  glassBlue: '#045AB4',
  glassBlueDeep: '#054999',
  gelBlue: '#32659B',
  ink: '#0C2B5F',
  auroraInk: '#086669',
  auroraTeal: '#15858E',
  auroraLime: '#B2E48E',
  serverNavy: '#021A61',
  flatSky: '#F2F2F2',
  flatPanel: '#F6F7F7',
  flatMid: '#A9A4A2',
  flatDim: '#70726F',
  flatOutline: '#151E21',
  flatAccent: '#0082C3',
} as const;

/** WCAG AA for body text. */
export const AA_CONTRAST = 4.5;

/** Opacity of the inner fill behind text in glass windows. Chosen so ink text stays AA over the darkest wallpaper. */
export const GLASS_BODY_ALPHA = 0.82;

/** Root class names toggled from accessibility settings. */
export const A11Y_CLASSES = {
  reduceMotion: 'ui-reduce-motion',
  photosensitive: 'ui-photosensitive',
  colourblind: 'ui-colourblind',
  reduceBloom: 'ui-reduce-bloom',
  noSubtitles: 'ui-no-subtitles',
} as const;
