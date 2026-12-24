/**
 * layout.model
 * Réglages de mise en page (cadre, papier, style…).
 */
import { appState } from '../core/state.js';
import type { NameKind } from './name-colors.model.js';

/** Réglage « Herbes des plaines » le plus fort ; à 0, les plaines n'ont aucune herbe. */
export const MAX_GRASS_AMOUNT = 10;

/** Mise en page d'une carte où rien n'a été choisi. */
export const DEFAULT_LAYOUT = {
  style: 'aquarelle',
  border: 'simple',
  cart: false,
  title: '',
  sub: '',
  scale: false,
  per: 10,
  unit: 'km',
  legend: false,
  /** Lignes masquées de la légende (clés comme `terrain:f`, `path:route`, `place:ville`). */
  legendHidden: [] as string[],
  /** Familles de noms masquées sur la carte (voir name-groups.model, comme `waters`, `forests`). */
  hiddenNames: [] as string[],
  paper: 'clair',
  /**
   * Ancienne usure du papier qui a vécu (`aucune`, `legere` ou `forte`), gardée pour les cartes déjà faites.
   * Elle est remplacée par `paperCondition`, `paperStains`, `dogEarCorner` et `tornCorner`, qui n'ont pas
   * de valeur par défaut ici : leur absence dit que la carte date d'avant (voir drawing/worn-paper/worn-paper-recipes).
   */
  paperWear: 'aucune',
  /** Quantité d'herbes dessinées sur les plaines et d'herbe rase dans les marais, de 0 (aucune) à `MAX_GRASS_AMOUNT` (beaucoup). */
  grassAmount: 3,
  /**
   * Style de dessin des monstres marins (voir drawing/sea-monsters/monster-styles) : `carte` (celui qui va avec le
   * style de la carte), `naif`, `detaille`…
   */
  monsterStyle: 'carte',
  /** Style de dessin des monstres terrestres (voir drawing/land-monsters/land-monster-styles) : `detaille`, `naif`… */
  landMonsterStyle: 'detaille',
  /** Couleur choisie pour tous les noms d'un type (mers, forêts…), à la place de celle du style. */
  nameColors: {} as Partial<Record<NameKind, string>>,
  /** Papier blanc et encre noire, sans couleur, pour les styles qui le proposent (DnD encre). */
  whitePaper: false,
  /** Lignes d'eau parallèles aux côtes, pour les styles qui les proposent (DnD encre). */
  waterLines: false,
  /**
   * Opacité de la couleur des royaumes, en pourcentage : `inside` pour le fond, `edge` pour le bord.
   * Ce qui manque suit le style de la carte.
   */
  realmOpacity: {} as { inside?: number; edge?: number },
};

export const currentMapLayout = () => Object.assign({}, DEFAULT_LAYOUT, appState.currentMap.lay || {});

/**
 * La légende est-elle dessinée ? Comme réglé dans la mise en page, sauf pendant un export
 * où l'on a choisi « avec » ou « sans » légende (`appState.exportShowsLegend`).
 */
export function legendIsShown(): boolean {
  return appState.exportShowsLegend ?? !!currentMapLayout().legend;
}

export const STYLEF = {
  aquarelle: '',
  gravure: 'grayscale(1) sepia(.8) contrast(1.3) brightness(1.04)',
  enluminure: 'saturate(1.65) contrast(1.15)',
};
