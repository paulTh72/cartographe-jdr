/**
 * city-ground-automation.service
 * Génération automatique de l'étape « Terrain » d'un plan de ville : l'eau, puis le relief. Si la ville a déjà des rues,
 * elles s'arrêtent au bord de l'eau et reçoivent leurs ponts, et le port automatique est rebâti sur la nouvelle rive.
 */
import { appState } from '../../core/state.js';
import { type CityGroundPart, STREET_PATHS } from '../../models/city-automation.model.js';
import type { MapData } from '../../models/map.model.js';
import { toast } from '../../shared/toast.service.js';
import { buildAutomaticHarbor, clearHarbor } from './city-harbor-automation.js';
import { clearRelief, shapeAutomaticRelief } from './city-relief-automation.js';
import { generateStreetParts } from './city-streets-automation.service.js';
import { clearAutomaticWater, layAutomaticWater } from './city-water-automation.js';

/** Génère ces parties sur la carte ouverte. Renvoie faux si rien n'a changé. */
export function generateGroundParts(parts: CityGroundPart[]): boolean {
  return editGround(parts, (cityMap) => {
    let changed = clearParts(cityMap, parts);
    if (parts.includes('water')) {
      const hasWater = layAutomaticWater(cityMap);
      if (!hasWater) toast("Pas de place pour l'eau de ce côté : essayez-en un autre");
      changed = hasWater || changed;
    }
    if (parts.includes('relief')) {
      const hasRelief = shapeAutomaticRelief(cityMap);
      if (!hasRelief) toast("Pas de place pour ce relief : l'eau est trop près de la ville");
      changed = hasRelief || changed;
    }
    return changed;
  });
}

/** Efface ces parties automatiques de la carte ouverte. Renvoie faux s'il n'y avait rien à effacer. */
export function clearGroundParts(parts: CityGroundPart[]): boolean {
  const changed = editGround(parts, (cityMap) => clearParts(cityMap, parts));
  if (!changed) toast("Rien d'automatique à effacer ici");
  return changed;
}

/** Efface l'eau, le relief, ou les deux. Renvoie faux s'il n'y avait rien. */
function clearParts(cityMap: MapData, parts: CityGroundPart[]): boolean {
  const cleared = parts.filter((part) => (part === 'water' ? clearAutomaticWater(cityMap) : clearRelief(cityMap)));
  return cleared.length > 0;
}

/** Change le terrain, puis remet d'accord avec lui le port, les rues et les ponts automatiques. */
function editGround(parts: CityGroundPart[], changeGround: (cityMap: MapData) => boolean): boolean {
  const cityMap: MapData = appState.currentMap,
    hadHarbor = parts.includes('water') && clearHarbor(cityMap),
    changed = changeGround(cityMap);
  if (changed && cityMap.paths.some((path) => STREET_PATHS.includes(path.t))) generateStreetParts(['bridges']);
  if (hadHarbor) buildAutomaticHarbor(cityMap);
  return changed || hadHarbor;
}
