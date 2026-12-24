/**
 * pirate-city-decor
 * Le style Pirate va avec des villes de bois et de terre : quand on le choisit, une ville générée change son rempart,
 * son port et ses rues ; quand on le quitte, elle reprend ce que la génération avait choisi.
 * Seul ce qui n'a pas été changé à la main bouge : on compare avec les choix de la génération, retenus dans la carte
 * (`generatedKinds`). Une ville d'avant ce champ ne change pas.
 */
import type { MapData, MapPath } from '../models/map.model.js';
import type { QuayKind } from '../models/quay.model.js';
import type { StreetKind } from '../models/street-kind.model.js';
import type { WallStyle } from '../models/wall-style.model.js';

/** Style de carte qui a ce décor (valeur enregistrée dans les cartes). */
const PIRATE = 'pirate';
const PIRATE_WALL: WallStyle = 'logs';
const PIRATE_QUAY: QuayKind = 'tarred';
const PIRATE_PIER: QuayKind = 'weathered';
const DIRT_STREET: StreetKind = 'rutted';
/** Les ruelles pavées ou de gravier deviennent des planchers ; celles de terre le restent. */
const PLANK_ALLEY: StreetKind = 'planks';

/** Champ d'un tracé qui dit son dessin. */
type KindField = 'wallStyle' | 'quayKind' | 'streetKind';

/** Pour chaque type de tracé : son champ, et le dessin qu'il prend en Pirate d'après celui de la génération. */
const PIRATE_KINDS: Record<string, { field: KindField; pirateKindFor: (generatedKind: string) => string }> = {
  rempart: { field: 'wallStyle', pirateKindFor: () => PIRATE_WALL },
  quai: { field: 'quayKind', pirateKindFor: () => PIRATE_QUAY },
  ponton: { field: 'quayKind', pirateKindFor: () => PIRATE_PIER },
  rue: { field: 'streetKind', pirateKindFor: () => DIRT_STREET },
  ruelle: { field: 'streetKind', pirateKindFor: (kind) => (kind === DIRT_STREET ? DIRT_STREET : PLANK_ALLEY) },
};

/** Retient le dessin que la génération a donné à chaque tracé qui en change avec le style ('' : celui d'origine). */
export function rememberGeneratedKinds(cityMap: MapData) {
  cityMap.generatedKinds = Object.fromEntries(
    cityMap.paths
      .filter((path) => path.t in PIRATE_KINDS)
      .map((path) => [path.id, path[PIRATE_KINDS[path.t].field] ?? '']),
  );
}

/** Donne au tracé ce dessin, ou celui d'origine si `kind` est vide. */
function setKind(path: MapPath, field: KindField, kind: string) {
  if (kind) path[field] = kind;
  else delete path[field];
}

/** Accorde la ville au style qu'on vient de choisir : bois et terre en entrant en Pirate, décor généré en le quittant. */
export function matchCityDecorToStyle(map: MapData, previousStyle: string, newStyle: string) {
  if (!map.generatedKinds || (previousStyle === PIRATE) === (newStyle === PIRATE)) return;
  for (const path of map.paths) {
    const generatedKind = map.generatedKinds[path.id],
      pirateDecor = PIRATE_KINDS[path.t];
    if (generatedKind === undefined || !pirateDecor) continue;
    const pirateKind = pirateDecor.pirateKindFor(generatedKind),
      [from, to] = newStyle === PIRATE ? [generatedKind, pirateKind] : [pirateKind, generatedKind];
    if ((path[pirateDecor.field] ?? '') === from) setKind(path, pirateDecor.field, to);
  }
}
