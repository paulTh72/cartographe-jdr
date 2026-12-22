/**
 * asset.model
 * Catégories d’éléments et rangs des lieux habités.
 */
import { SHOP_KEYS } from '../drawing/shop-assets.js';
import { SHIP_KEYS } from '../drawing/ship-assets.js';
import { WAVE_KEYS } from '../drawing/sea-waves/wave-assets.js';
import { MONSTER_KEYS } from '../drawing/sea-monsters/monster-assets.js';
import { LAND_MONSTER_KEYS } from '../drawing/land-monsters/land-monster-assets.js';
import { MARKET_KEYS, SQUARE_KEYS } from '../drawing/plazas/plaza-assets.js';
import { PAPER_MARK_KEYS } from '../drawing/worn-paper/paper-marks/paper-mark-assets.js';

export const WORLD_ASSET_CATEGORIES: [string, string[]][] = [
  ['Lieux habités', ['hameau', 'village', 'bourg', 'ville', 'grandeville', 'capitale']],
  ["Lieux d'intérêt", ['chateau', 'tour', 'ruine', 'grotte', 'mine', 'temple', 'camp', 'bataille', 'repere']],
  ['Campagne', ['ferme', 'moulinavent', 'moulinaeau']],
  ['Ouvrages (se calent tout seuls)', ['pont', 'gue', 'barrage', 'poste']],
  ['Relief remarquable', ['pic', 'massif', 'volcan']],
  ['Mer et littoral', ['port', 'phare', ...SHIP_KEYS, 'bouee', 'ilot', 'arche']],
  ['Dangers et merveilles marines', ['ecueil', 'corail', 'epave', 'tourbillon', 'serpent', 'tentacules']],
  ['Grandes vagues', WAVE_KEYS],
  ['Monstres marins gravés', MONSTER_KEYS],
  ['Monstres terrestres', LAND_MONSTER_KEYS],
  ['Glaces et grand large', ['iceberg', 'glacons', 'phoques', 'baleine', 'poissons', 'varech', 'fumerolle', 'brume']],
  ['Décor', ['rose']],
  ['Usure du papier', PAPER_MARK_KEYS],
];

export const CITY_ASSET_CATEGORIES: [string, string[]][] = [
  ['Habitations', ['maison', 'maisonL', 'masure', 'demeure', 'grange', 'tente']],
  ['Bâtiments publics', ['taverne', 'forge', 'marche', 'entrepot', 'eglise', 'temple', 'chateau']],
  ['Commerces et artisans', SHOP_KEYS],
  ['Fortifications', ['tour', 'porte', 'tour_guet', 'porte_palissade']],
  ['Places et rues', ['fontaine', 'puits', 'statue', 'pont', 'escalier', 'caisses', 'tombes']],
  ['Grandes places', SQUARE_KEYS],
  ['Marché, stand par stand', MARKET_KEYS],
  ['Nature et eau', ['arbre', 'buisson', 'moulin', 'bateau', 'barque_echouee', 'voilier', 'grue']],
  ['Usure du papier', PAPER_MARK_KEYS],
];

export const SETTLE = WORLD_ASSET_CATEGORIES[0][1];

export const TOWN_RANK = { hameau: 0, village: 1, bourg: 2, ville: 3, grandeville: 4, capitale: 5 };

export const KEYCITY = [
  'eglise',
  'temple',
  'chateau',
  'taverne',
  'marche',
  'halle',
  'forge',
  'porte',
  'fontaine',
  'moulin',
];
