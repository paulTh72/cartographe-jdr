/**
 * Liste des cartes du test de non-régression.
 * Chaque cas est généré avec une graine fixe : tant que le code ne change pas le rendu,
 * la même graine donne exactement la même carte, au pixel près.
 *
 * Ajoutez un cas ici quand vous créez un nouveau générateur ou un nouveau style.
 */
const STYLES_MONDE = ['', 'brigandine', 'dnd_encre', 'dnd_atlas', 'pirate'];

export const CAS = [
  // Mondes : une graine par style de carte.
  ...STYLES_MONDE.map((style, i) => ({ nom: `monde-${style || 'aquarelle'}`, type: 'monde', graine: 101 + i, style })),
  // Mondes avec des réglages poussés (rivières, montagnes) et les lieux en blason.
  { nom: 'monde-rivieres-max', type: 'monde', graine: 201, reglages: { riverAmount: 5, riverWindiness: 5, riverLength: 5, mountainAmount: 10 } },
  { nom: 'monde-rivieres-min', type: 'monde', graine: 202, reglages: { riverAmount: 1, riverWindiness: 0, mergeCloseRivers: false, mountainAmount: 1 } },
  { nom: 'monde-blasons', type: 'monde', graine: 203, icones: 'blason' },
  // Monde partagé en royaumes générés.
  { nom: 'monde-royaumes', type: 'monde', graine: 204, royaumes: 5 },
  // Villes : chaque forme avec chaque type d'eau.
  ...['organique', 'ronde'].flatMap((forme, i) =>
    ['riviere', 'mer', 'lac', 'aucune'].map((eau, j) => ({ nom: `ville-${forme}-${eau}`, type: 'ville', graine: 301 + i * 10 + j, forme, eau })),
  ),
  { nom: 'ville-encre', type: 'ville', graine: 321, forme: 'organique', eau: 'hasard', style: 'dnd_encre' },
  { nom: 'ville-pirate', type: 'ville', graine: 322, forme: 'organique', eau: 'mer', style: 'pirate' },
  // Villes en îlots serrés, une par façon de les dessiner.
  { nom: 'ville-ilots-toits', type: 'ville', graine: 331, forme: 'organique', eau: 'riviere', bati: 'toits' },
  { nom: 'ville-ilots-graves', type: 'ville', graine: 332, forme: 'ronde', eau: 'mer', bati: 'grave', style: 'pirate' },
  { nom: 'ville-ilots-cour', type: 'ville', graine: 333, forme: 'organique', eau: 'aucune', bati: 'cour' },
  // Mondes : une graine par forme des terres (la grande île est celle des cas ci-dessus).
  // À la fin de la liste : les pixels d'une ville varient un peu selon les cartes rendues juste avant elle.
  { nom: 'monde-ilots', type: 'monde', graine: 211, terres: 'ilots' },
  { nom: 'monde-continents', type: 'monde', graine: 212, terres: 'continents' },
  { nom: 'monde-region', type: 'monde', graine: 213, terres: 'region' },
];
