/**
 * city-relief.model
 * Le relief sous un plan de ville, enregistré avec la carte dans le champ `cityRelief`.
 * Une carte sans ce champ (toutes celles d'avant #125) reste plate.
 * Les noms des champs et les valeurs de `kind` sont enregistrés : ne pas les renommer.
 */

/** Sorte de terrain sous la ville. */
export type CityReliefKind = 'colline' | 'pente' | 'falaise' | 'ravin';
export const HILL: CityReliefKind = 'colline';
export const SLOPE: CityReliefKind = 'pente';
export const CLIFF: CityReliefKind = 'falaise';
export const RAVINE: CityReliefKind = 'ravin';
export const CITY_RELIEF_KINDS: CityReliefKind[] = [HILL, SLOPE, CLIFF, RAVINE];

/** Le relief d'un plan de ville. */
export interface CityRelief {
  kind: CityReliefKind;
  /**
   * Colline : [sommet] ; pente : [point bas, point haut] ; falaise : la ligne de crête ;
   * ravin : la ligne du milieu du ravin. En unités de dessin.
   */
  line: number[][];
  /** Colline : rayon ; falaise : largeur de la paroi ; ravin : largeur du ravin ; pente : inutilisé. */
  size: number;
  /** Falaise : un point du côté bas, pour savoir de quel côté descend la paroi. */
  low?: number[];
}

/** Terrain demandé dans la fenêtre « Nouvelle carte » : au hasard, plat, ou une sorte donnée. */
export type CityTerrainChoice = 'hasard' | 'plat' | CityReliefKind;

/** Les choix du terrain dans la fenêtre « Nouvelle carte », et leur texte. */
export const CITY_TERRAIN_CHOICES: [CityTerrainChoice, string][] = [
  ['hasard', 'Terrain au hasard'],
  ['plat', 'Plat'],
  [HILL, 'Colline'],
  [SLOPE, 'Pente'],
  [CLIFF, 'Falaise'],
  [RAVINE, 'Ravin'],
];

/** Plus grand nombre de points gardés pour une ligne de relief relue d'un fichier. */
const MAX_RELIEF_POINTS = 2000;

/** Relit le relief d'une carte enregistrée : un relief valide, ou rien (ville plate). */
export function readCityRelief(value: unknown): CityRelief | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const relief = value as Partial<CityRelief>,
    isPoint = (point: unknown) => Array.isArray(point) && point.length >= 2 && point.every(Number.isFinite);
  if (!CITY_RELIEF_KINDS.includes(relief.kind as CityReliefKind)) return undefined;
  if (!Array.isArray(relief.line) || !relief.line.length || !relief.line.every(isPoint)) return undefined;
  if (!Number.isFinite(relief.size)) return undefined;
  return {
    kind: relief.kind as CityReliefKind,
    line: relief.line.slice(0, MAX_RELIEF_POINTS).map((point) => [+point[0], +point[1]]),
    size: +relief.size,
    ...(isPoint(relief.low) ? { low: [+relief.low[0], +relief.low[1]] } : {}),
  };
}
