import { z } from 'zod';
import { AREA_IDS, GRAPHICS_PRESETS } from '../contracts';
import { APP_QUERY as Q } from './app.config';
import type { AppQuery } from './app.types';

const AreaParam = z.enum(AREA_IDS).nullable().catch(null);
const PresetParam = z.enum(GRAPHICS_PRESETS).nullable().catch(null);

/** Read the page query. Unknown areas and presets are ignored, not errors. */
export function parseAppQuery(search: string): AppQuery {
  const params = new URLSearchParams(search);
  return {
    area: AreaParam.parse(params.get(Q.area)),
    forceWebGL: params.has(Q.webgl),
    preset: PresetParam.parse(params.get(Q.preset)),
    fastBoot: params.has(Q.fastBoot),
  };
}
