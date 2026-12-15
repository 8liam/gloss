import { AREA_IDS, createEmptySave, type AreaId, type SaveData } from '../contracts';

/**
 * A throwaway save for free roam (title Districts, `?area=`): every area open,
 * started in `area`. It is never written anywhere, so the story save stays as
 * it is.
 */
export function createFreeRoamSave(area: AreaId): SaveData {
  const save = createEmptySave();
  save.bootSeen = true;
  save.currentArea = area;
  for (const id of AREA_IDS) {
    save.areas[id] = { unlocked: true, restoredPercent: 0, bestTimes: {}, bestDeliveries: {} };
  }
  return save;
}
