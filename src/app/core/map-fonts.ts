/**
 * map-fonts
 * Polices des noms propres à chaque style de carte (pirate, encre, peint, brigandine).
 * Elles sont livrées avec le site (src/assets/fonts, licence SIL OFL) pour que les cartes
 * gardent leur écriture hors ligne. L'aquarelle et l'interface utilisent encore Cinzel,
 * IM Fell English et Alegreya Sans, chargées depuis Google Fonts dans index.html.
 */

/** Dossier des polices, par rapport à la page. */
const MAP_FONTS_FOLDER = 'src/assets/fonts/';

/** Une police à charger : famille, fichier, et graisse ou italique de ce fichier. */
interface MapFontFile {
  family: string;
  file: string;
  weight?: string;
  style?: 'normal' | 'italic';
}

/** Les polices des noms, style par style. */
const MAP_FONT_FILES: MapFontFile[] = [
  // carte de pirate : titres à la plume, lieux en écriture calligraphiée
  { family: 'Pirata One', file: 'PirataOne-400.woff2' },
  { family: 'Fondamento', file: 'Fondamento-400i.woff2', style: 'italic' },
  // DnD · encre : lettres gravées à fort contraste
  { family: 'Playfair Display SC', file: 'PlayfairDisplaySC-700.woff2', weight: '700' },
  { family: 'Playfair Display', file: 'PlayfairDisplay-400i.woff2', style: 'italic' },
  // DnD · peint : écriture de légende médiévale
  { family: 'Almendra SC', file: 'AlmendraSC-400.woff2' },
  { family: 'Almendra', file: 'Almendra-700.woff2', weight: '700' },
  { family: 'Almendra', file: 'Almendra-400i.woff2', style: 'italic' },
  // brigandine : capitales monumentales
  { family: 'Spectral SC', file: 'SpectralSC-700.woff2', weight: '700' },
];

/**
 * Charge les polices des noms. Le rendu qui les attend (document.fonts.ready) redessine la carte
 * une fois qu'elles sont prêtes ; une police qui ne se charge pas laisse la police de secours.
 */
export function loadMapFonts(): Promise<unknown> {
  if (typeof FontFace === 'undefined' || !document.fonts) return Promise.resolve();
  return Promise.allSettled(
    MAP_FONT_FILES.map((font) => {
      const face = new FontFace(font.family, `url(${MAP_FONTS_FOLDER}${font.file}) format('woff2')`, {
        weight: font.weight ?? '400',
        style: font.style ?? 'normal',
      });
      document.fonts.add(face);
      return face.load();
    }),
  );
}
