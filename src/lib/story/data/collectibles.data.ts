import type { CollectibleEntryInput } from '../story-data.schema';

/** Every fish in the game. Rescued fish swim in the lighthouse aquarium. The Fork ending needs all of them. */
export const FISH_DATA = [
  {
    id: 'glass-guppy',
    name: 'Glass guppy',
    description: 'Completely transparent, so rescuing it is mostly a matter of faith. Mika swears it is in the bag.',
  },
  {
    id: 'chrome-clownfish',
    name: 'Chrome clownfish',
    description: "Reflects whatever swims next to it. Right now that is Mika's face, pressed against the glass.",
  },
  {
    id: 'bevel-tetra',
    name: 'Bevel tetra',
    description:
      'Has a 2px bevel on every edge. Swims in tight formation with nobody, because the rest of the school got flattened.',
  },
  {
    id: 'gradient-koi',
    name: 'Gradient koi',
    description:
      'Orange at the nose, white at the tail, and every shade between rendered by hand. Lives in a rooftop pond and judges commuters.',
  },
  {
    id: 'dropshadow-pufferfish',
    name: 'Drop-shadow pufferfish',
    description:
      'Casts a shadow 4px down and to the right, even underwater, even at night. Puffs up when anyone threatens the shadow.',
  },
  {
    id: 'reflection-axolotl',
    name: 'Reflection axolotl',
    description: "Not a fish. Mika has been told. Mika wrote 'FISH' on the tag anyway, in marker, twice.",
  },
  {
    id: 'lens-flare-angelfish',
    name: 'Lens-flare angelfish',
    description:
      'Leaves a lens flare wherever it swims. The Media District used it as a free special effect for six years and never paid it.',
  },
  {
    id: 'captain',
    name: 'Captain the goldfish',
    description:
      "Mika's first goldfish. Half an icon when you find it: a flat orange shape with a dot for an eye. Gets the curves back in the lighthouse tank.",
  },
] as const satisfies readonly CollectibleEntryInput[];

/** Desktop-widget parodies. They sit on the title desktop once found. */
export const GADGET_DATA = [
  {
    id: 'confident-clock',
    name: 'Confident clock',
    description:
      'Tells the time with total conviction. The time it tells is 4:15. It has always been 4:15. It has a chrome bezel, so it wins every argument.',
  },
  {
    id: 'weather-gadget',
    name: 'Weather gadget',
    description: 'Current conditions in Halcyon Bay: Aero. Tonight: Aero. Five-day outlook: Aero, Aero, Aero, Aero, Aero.',
  },
  {
    id: 'mood-meter',
    name: 'Processor mood meter',
    description: 'Two green bars that show how your computer feels. Left bar: fine. Right bar: also fine, but in a different way.',
  },
  {
    id: 'sticky-note',
    name: 'Sticky note',
    description:
      "A glossy yellow note with a curled corner that took longer to render than this paragraph. It says 'buy milk'. It has said 'buy milk' since 2006.",
  },
  {
    id: 'photo-slideshow',
    name: 'Photo slideshow',
    description: 'Cycles through your photos with a gentle cross-fade. You have one photo. It is of this slideshow.',
  },
  {
    id: 'battery-meter',
    name: 'Battery meter',
    description: 'Reads 100%. Always 100%. It is not plugged into anything. Asking how voids the warranty.',
  },
  {
    id: 'rounding-calculator',
    name: 'Rounding calculator',
    description: 'Rounds every answer to the nearest nice number. 7 x 8 = about 50. Ada does the lighthouse budget on it.',
  },
] as const satisfies readonly CollectibleEntryInput[];

/** Wallpapers become title-desktop backgrounds. */
export const WALLPAPER_DATA = [
  {
    id: 'halcyon-default',
    name: 'Halcyon Bay (default)',
    description: 'Green hill, blue sky, one cloud that is contractually required to be there.',
  },
  {
    id: 'kite-season',
    name: 'Kite season',
    description: 'The kite from the dunes, frozen at the exact moment it got away again.',
  },
  {
    id: 'bubble-dawn',
    name: 'Bubble dawn',
    description:
      'Sunrise over the plaza through forty bubbles. Each bubble holds a smaller sunrise. One of them holds Gregory the turtle.',
  },
  {
    id: 'turbine-sunset',
    name: 'Turbine sunset',
    description: 'Wind turbines at golden hour with the lens flare at 11. Please do not look directly at the wallpaper.',
  },
  {
    id: 'dew-leaf',
    name: 'Dew on a leaf',
    description: 'One droplet on one leaf, magnified until it is the most important thing you have ever seen.',
  },
  {
    id: 'media-dusk',
    name: 'Media dusk',
    description: 'Billboards at dusk, all of them saying good evening, none of them saying to whom.',
  },
  {
    id: 'cloud-interior',
    name: 'Inside the Cloud',
    description: 'Soft, humming, and full of holiday photos from 2004 that nobody has opened since.',
  },
] as const satisfies readonly CollectibleEntryInput[];
