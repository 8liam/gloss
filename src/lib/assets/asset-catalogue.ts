import type { SfxId } from '../audio/sfx/sfx.config';
import { FALLBACK_PROP_ID, PROP_LIBRARY, type PropId } from '../engine/meshing/props.config';
import { FALLBACK_SOUND, PROP_CATALOGUE, SOUND_CATALOGUE } from './asset-catalogue.config';

export interface Resolved<T> {
  readonly id: T;
  /** False when the id has no entry and the fallback was used. */
  readonly known: boolean;
}

const props: Readonly<Record<string, PropId>> = PROP_CATALOGUE;
const sounds: Readonly<Record<string, SfxId>> = SOUND_CATALOGUE;
const isLibraryProp = (id: string): id is PropId => Object.hasOwn(PROP_LIBRARY, id);

/** A level `propId` to a procedural prop. Library ids map to themselves. */
export function resolveProp(propId: string): Resolved<PropId> {
  if (isLibraryProp(propId)) return { id: propId, known: true };
  const mapped = Object.hasOwn(props, propId) ? props[propId] : undefined;
  return mapped ? { id: mapped, known: true } : { id: FALLBACK_PROP_ID, known: false };
}

/** A level `soundId` to a synth sound. Unknown ids get the fallback chime. */
export function resolveSound(soundId: string): Resolved<SfxId> {
  const mapped = Object.hasOwn(sounds, soundId) ? sounds[soundId] : undefined;
  return mapped ? { id: mapped, known: true } : { id: FALLBACK_SOUND, known: false };
}
