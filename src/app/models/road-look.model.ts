/**
 * road-look.model
 * L'aspect des routes et des sentiers d'une carte du monde, le même pour toute la carte.
 * Il est enregistré dans les cartes (champ `roadLook`) : ne pas renommer ces valeurs.
 * Une carte sans ce champ date d'avant le ruban : elle garde ses pointillés.
 */

/** Le ruban de terre, seul aspect qu'une carte enregistre. */
export const EARTH_RIBBON = 'ribbon';
export type RoadLook = typeof EARTH_RIBBON;

/** `look` est-il un aspect connu ? */
export const isRoadLook = (look: unknown): look is RoadLook => look === EARTH_RIBBON;
