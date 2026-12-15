/**
 * lettering.model
 * Les écritures des noms : quatre polices qui vont ensemble, pour les lieux, les capitales,
 * les titres (royaumes) et les écritures à la plume (mers, fleuves, forêts, montagnes).
 * Chaque style de carte a son écriture par défaut (`MapStyle.lettering`) ; une carte peut
 * en choisir une autre (`MapData.lettering`).
 * Les identifiants sont enregistrés dans les cartes : ils ne se renomment jamais.
 */

/** Polices d'une écriture, écrites « poids {s}px famille » ({s} : la taille). */
export interface Lettering {
  id: string;
  /** Nom affiché dans le choix de l'écriture. */
  name: string;
  place: string;
  cap: string;
  title: string;
  script: string;
}

const FELL_ITALIC = 'italic {s}px "IM Fell English", serif';

/** Construit une écriture ; sans `script`, les écritures à la plume reprennent la police des lieux. */
function lettering(id: string, name: string, fonts: { place: string; cap: string; title?: string; script?: string }) {
  return { id, name, title: fonts.cap, script: fonts.place, ...fonts };
}

/** Toutes les écritures, dans l'ordre du choix. */
export const LETTERING_LIST: Lettering[] = [
  lettering('classique', 'Classique (Cinzel, IM Fell)', {
    place: FELL_ITALIC,
    cap: '700 {s}px Cinzel, serif',
    title: '600 {s}px Cinzel, serif',
  }),
  lettering('plume', 'Plume (Pirata One, Fondamento)', {
    place: 'italic {s}px Fondamento, serif',
    cap: '{s}px "Pirata One", serif',
  }),
  lettering('calligraphie', 'Calligraphie (Eagle Lake, Felipa)', {
    place: '{s}px Felipa, serif',
    cap: '{s}px "Eagle Lake", serif',
  }),
  lettering('anglaise', 'Anglaise (Pinyon Script, Fondamento)', {
    place: 'italic {s}px Fondamento, serif',
    cap: '{s}px "Pinyon Script", cursive',
    script: '{s}px "Pinyon Script", cursive',
  }),
  lettering('gravure', 'Gravure (Playfair Display)', {
    place: 'italic {s}px "Playfair Display", serif',
    cap: '700 {s}px "Playfair Display SC", serif',
  }),
  lettering('garamond', 'Garamond (Cormorant)', {
    place: 'italic 600 {s}px "Cormorant Garamond", serif',
    cap: '700 {s}px "Cormorant SC", serif',
  }),
  lettering('atlas-ancien', 'Atlas ancien (IM Fell SC, Old Standard)', {
    place: 'italic {s}px "Old Standard TT", serif',
    cap: '{s}px "IM Fell English SC", serif',
  }),
  lettering('legende', 'Légende (Almendra)', {
    place: '700 {s}px Almendra, serif',
    cap: '{s}px "Almendra SC", serif',
    script: 'italic {s}px Almendra, serif',
  }),
  lettering('alegreya', 'Petites capitales (Alegreya SC)', {
    place: '700 {s}px "Alegreya SC", serif',
    cap: '800 {s}px "Alegreya SC", serif',
  }),
  lettering('onciale', 'Onciale (Uncial Antiqua)', {
    place: '{s}px "Uncial Antiqua", serif',
    cap: '{s}px "Uncial Antiqua", serif',
  }),
  lettering('monumentale', 'Monumentale (Spectral SC)', {
    place: '700 {s}px "Spectral SC", serif',
    cap: '700 {s}px "Spectral SC", serif',
    script: FELL_ITALIC,
  }),
  lettering('marcellus', 'Romaine (Marcellus SC)', {
    place: '{s}px "Marcellus SC", serif',
    cap: '{s}px "Marcellus SC", serif',
    script: FELL_ITALIC,
  }),
  lettering('cinzel', 'Capitales (Cinzel)', {
    place: '700 {s}px Cinzel, serif',
    cap: '700 {s}px Cinzel, serif',
    title: '600 {s}px Cinzel, serif',
    script: FELL_ITALIC,
  }),
];

/** Les écritures par identifiant. */
export const LETTERINGS: Record<string, Lettering> = Object.fromEntries(LETTERING_LIST.map((item) => [item.id, item]));
