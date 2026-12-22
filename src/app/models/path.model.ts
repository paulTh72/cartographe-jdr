/**
 * path.model
 * Types de tracés (rivières, routes, rues, remparts…).
 */
export const WORLD_PATH_TYPES = {
  riviere: { n: 'Rivière', hw: 1.5 },
  canal: { n: 'Canal', hw: 1.3 },
  route: { n: 'Route', hw: 1 },
  chemin: { n: 'Sentier', hw: 0.8 },
  frontiere: { n: 'Frontière', hw: 1.2 },
  courant: { n: 'Courant marin', hw: 1.5 },
  routemer: { n: 'Route maritime', hw: 1 },
};

/** Tracés de l'étape 3 d'une carte du monde (outil « Rivières ») ; les autres sont de l'étape 4 (outil « Routes »). */
export const TERRAIN_PATH_TYPES = ['riviere', 'canal', 'courant'];

/** Tracés qui se posent sur l'eau (aperçu sur fond de mer). */
export const SEA_PATHS = ['courant', 'routemer'];

/** Tracés d'eau que les ponts, gués et barrages enjambent. */
export const WATER_PATHS = ['riviere', 'canal'];

export const CITY_PATH_TYPES = {
  riviere: { n: 'Rivière, canal', hw: 15 },
  rue: { n: 'Rue pavée', hw: 8.5 },
  ruelle: { n: 'Ruelle', hw: 4.5 },
  sente: { n: 'Sente', hw: 2.5 },
  rempart: { n: 'Rempart', hw: 5.5 },
  palissade: { n: 'Palissade', hw: 2 },
  quai: { n: 'Quai', hw: 7 },
  ponton: { n: 'Ponton, jetée', hw: 4.5 },
};

/**
 * Couche de dessin de chaque tracé : les couches basses passent d'abord.
 * Les ruelles (chemins de terre des villes) passent sous les rues, pour ne pas mordre sur leur chaussée aux carrefours ;
 * les sentes, plus étroites encore, passent sous les ruelles.
 */
export const PATH_LAYER = { riviere: 0, canal: 0, courant: 0, sente: 0.4, ruelle: 0.5, routemer: 1, route: 1, chemin: 1, rue: 1, frontiere: 2, rempart: 2, palissade: 2, quai: 1, ponton: 1 };
