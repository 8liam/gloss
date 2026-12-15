import type { SfxId } from '../audio/sfx/sfx.config';
import type { PropId } from '../engine/meshing/props.config';

/**
 * Level asset ids to the families the renderer and audio can draw and play.
 * Every `propId` and `soundId` a registered level uses has an explicit entry;
 * a unit test enforces it. Ids not listed fall back quietly.
 * See the "Asset ids" section of each docs/levels/<area>.md.
 */
export const PROP_CATALOGUE = {
  // lagoon-key
  dolphin: 'buoy',
  kite: 'beach-umbrella',
  'crt-stack': 'glass-orb',
  'orb-shelf': 'glass-orb',
  // aquarium-plaza
  'ferry-sign-lagoon-key': 'beach-umbrella',
  'cafe-table-set': 'beach-umbrella',
  'flat-fish-icon-cluster': 'bubble-cluster',
  // greenhouse-arcology
  bonsai: 'palm-tree',
  fern: 'palm-tree',
  'butterfly-swarm': 'bubble-cluster',
  'mist-plume': 'bubble-cluster',
  // the-cloud
  'data-orb': 'glass-orb',
  'bubble-trail': 'bubble-cluster',
} as const satisfies Record<string, PropId>;

/** Sound families: water and machines bubble, signals chime, big machinery rumbles like a maglev. */
export const SOUND_CATALOGUE = {
  // lagoon-key
  'turbine-hum': 'maglev-pass',
  'filter-pump': 'bubble-pop',
  'lighthouse-lamp': 'glass-chime',
  'aquarium-bubbler': 'bubble-pop',
  'maglev-hum': 'maglev-pass',
  'dock-gate-chime': 'glass-chime',
  'surf-wash': 'bubble-pop',
  // aquarium-plaza
  'tube-hum': 'maglev-pass',
  'billboard-chime': 'glass-chime',
  'tank-filter': 'bubble-pop',
  'pool-pump': 'bubble-pop',
  'fountain-pump': 'bubble-pop',
  'kiosk-drip': 'bubble-pop',
  'duct-filter': 'bubble-pop',
  'jelly-tank-hum': 'bubble-pop',
  'shark-tank-filter': 'bubble-pop',
  // skyrail-heights
  'sh-station-chime': 'glass-chime',
  'sh-tank-gurgle': 'bubble-pop',
  'sh-maglev-hum-b-flat': 'maglev-pass',
  'sh-antenna-buzz': 'glass-chime',
  'sh-turbine-whir': 'maglev-pass',
  'sh-plain-broadcast': 'flattener-alert',
  'sh-vent-hum': 'maglev-pass',
  // greenhouse-arcology
  'misting-tower': 'bubble-pop',
  'irrigation-pump': 'bubble-pop',
  'canopy-radio': 'glass-chime',
  'vault-fans': 'maglev-pass',
  'solar-inverter': 'glass-chime',
  waterfall: 'bubble-pop',
  // media-district
  'md-clock-tick': 'glass-chime',
  'md-cpu-hum': 'maglev-pass',
  'md-uplink-beep': 'glass-chime',
  'md-sticky-rustle': 'bubble-pop',
  'md-slideshow-whir': 'maglev-pass',
  'md-billboard-buzz': 'flattener-alert',
  bubble: 'bubble-pop',
  'md-headline-ticker': 'glass-chime',
  // the-cloud
  'packet-stream': 'bubble-pop',
  'slideshow-chime': 'glass-chime',
  'cloud-wind': 'maglev-pass',
  'server-hum': 'maglev-pass',
  'glass-ramp-hum': 'glass-chime',
  'giant-tower-thrum': 'maglev-pass',
  'clarity-front': 'flattener-alert',
  'original-servers': 'restore-bloom',
  'glass-lift': 'glass-chime',
} as const satisfies Record<string, SfxId>;

export const FALLBACK_SOUND: SfxId = 'glass-chime';
