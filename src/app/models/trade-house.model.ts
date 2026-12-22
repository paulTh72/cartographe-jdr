/**
 * trade-house.model
 * Les modèles des bâtiments de métier, des grues, des tas de marchandises, des tentes et des cimetières d'un plan de
 * ville, les mêmes dans tous les styles de carte. Le modèle vient du nombre `v` déjà enregistré avec chaque élément :
 * aucun champ de plus, et les anciennes cartes en reçoivent un aussi.
 */

/** Types de ces éléments, valeurs enregistrées dans les cartes. */
export type TradeHouseType =
  'taverne' | 'forge' | 'grange' | 'moulin' | 'entrepot' | 'grue' | 'caisses' | 'tente' | 'tombes';

/** Noms des modèles. L'ordre ne doit pas changer : c'est lui que retrouve le nombre `v` des cartes enregistrées. */
export const TRADE_HOUSE_MODEL_NAMES: Record<TradeHouseType, string[]> = {
  taverne: ['À la terrasse', 'Relais aux chevaux', 'À la tourelle', 'Brasserie', 'Au grand tonneau'],
  forge: ['Au foyer ouvert', 'Forge dans la cour', 'Haut fourneau', 'Maréchal-ferrant', 'Grande forge'],
  grange: ['Grande grange', 'Fenil ouvert', 'Grange aux silos', 'Bergerie', 'Grange dîmière'],
  moulin: ['Moulin-tour', 'Moulin à pivot', 'Moulin à galerie', 'Moulin à six voiles', 'Moulin du meunier'],
  entrepot: ['Grand magasin', 'Trois nefs', 'Cour de chargement', 'Halle et dépôt', 'Entrepôt des douanes'],
  grue: ['Grue à roue', 'Grue à deux roues', 'Tour-grue', 'Grue à contrepoids', 'Grue à cabestan'],
  caisses: ['Caisses empilées', 'Tonneaux', 'Pile de fûts', 'Denrées', 'Sous la bâche'],
  tente: ['Tente de voyage', 'Pavillon rond', 'Grand pavillon', 'Tente de peaux', 'Bivouac'],
  tombes: ['Clos du calvaire', 'Cercle de l’arbre', 'Mausolée', 'Vieux cimetière', 'Champ des croix'],
};

/** Vrai si un élément de ce type est l'un de ces bâtiments. */
export const isTradeHouse = (type: string): type is TradeHouseType => type in TRADE_HOUSE_MODEL_NAMES;

/** Rang du modèle que choisit la valeur enregistrée `v` (entre 0 et 1). */
export function tradeHouseModelOf(type: TradeHouseType, variantValue: number | undefined): number {
  const count = TRADE_HOUSE_MODEL_NAMES[type].length;
  return Math.min(count - 1, Math.floor((variantValue || 0) * count));
}

/** La valeur `v` à enregistrer pour obtenir ce modèle ; après le dernier, on revient au premier. */
export function valueOfTradeHouseModel(type: TradeHouseType, model: number): number {
  const count = TRADE_HOUSE_MODEL_NAMES[type].length;
  return ((model % count) + 0.5) / count;
}
