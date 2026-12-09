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
  // Mondes avec des réglages poussés (rivières, collines) et les lieux en blason.
  { nom: 'monde-rivieres-max', type: 'monde', graine: 201, reglages: { rivDens: 5, rivSin: 5, rivLen: 5, hills: 4 } },
  { nom: 'monde-rivieres-min', type: 'monde', graine: 202, reglages: { rivDens: 1, rivSin: 0, rivMerge: false, hills: 0 } },
  { nom: 'monde-blasons', type: 'monde', graine: 203, icones: 'blason' },
  // Villes : chaque forme avec chaque type d'eau.
  ...['organique', 'ronde'].flatMap((forme, i) =>
    ['riviere', 'mer', 'lac', 'aucune'].map((eau, j) => ({ nom: `ville-${forme}-${eau}`, type: 'ville', graine: 301 + i * 10 + j, forme, eau })),
  ),
  { nom: 'ville-encre', type: 'ville', graine: 321, forme: 'organique', eau: 'hasard', style: 'dnd_encre' },
  { nom: 'ville-pirate', type: 'ville', graine: 322, forme: 'organique', eau: 'mer', style: 'pirate' },
];
