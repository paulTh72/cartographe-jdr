/**
 * map-fonts
 * Polices des écritures des noms (models/lettering.model.ts). Elles sont livrées avec le site
 * (src/assets/fonts, licence SIL OFL) pour que les cartes gardent leur écriture hors ligne.
 * Cinzel et IM Fell English (écriture « classique ») et Alegreya Sans (interface) sont à part, dans
 * interface-fonts.css, parce que la page en a besoin dès l'ouverture.
 * Une police n'est téléchargée que quand une écriture qui s'en sert est utilisée.
 */
import type { Lettering } from '../models/lettering.model.js';

/** Dossier des polices, par rapport à la page. */
const MAP_FONTS_FOLDER = 'src/assets/fonts/';

/** Une police à charger : famille, fichier, et graisse ou italique de ce fichier. */
interface MapFontFile {
  family: string;
  file: string;
  weight?: string;
  style?: 'normal' | 'italic';
}

const MAP_FONT_FILES: MapFontFile[] = [
  { family: 'Pirata One', file: 'PirataOne-400.woff2' },
  { family: 'Fondamento', file: 'Fondamento-400i.woff2', style: 'italic' },
  { family: 'Eagle Lake', file: 'EagleLake-400.woff2' },
  { family: 'Felipa', file: 'Felipa-400.woff2' },
  { family: 'Pinyon Script', file: 'PinyonScript-400.woff2' },
  { family: 'Playfair Display SC', file: 'PlayfairDisplaySC-700.woff2', weight: '700' },
  { family: 'Playfair Display', file: 'PlayfairDisplay-400i.woff2', style: 'italic' },
  { family: 'Cormorant SC', file: 'CormorantSC-700.woff2', weight: '700' },
  { family: 'Cormorant Garamond', file: 'CormorantGaramond-600i.woff2', weight: '600', style: 'italic' },
  { family: 'IM Fell English SC', file: 'IMFellEnglishSC-400.woff2' },
  { family: 'Old Standard TT', file: 'OldStandardTT-400i.woff2', style: 'italic' },
  { family: 'Almendra SC', file: 'AlmendraSC-400.woff2' },
  { family: 'Almendra', file: 'Almendra-700.woff2', weight: '700' },
  { family: 'Almendra', file: 'Almendra-400i.woff2', style: 'italic' },
  { family: 'Alegreya SC', file: 'AlegreyaSC-700.woff2', weight: '700' },
  { family: 'Alegreya SC', file: 'AlegreyaSC-800.woff2', weight: '800' },
  { family: 'Uncial Antiqua', file: 'UncialAntiqua-400.woff2' },
  { family: 'Spectral SC', file: 'SpectralSC-700.woff2', weight: '700' },
  { family: 'Marcellus SC', file: 'MarcellusSC-400.woff2' },
];

/** Chargement de chaque fichier déjà demandé, pour ne le demander qu'une fois. */
const loadingByFile = new Map<string, Promise<unknown>>();

/** Vrai si la police `font` (« poids {s}px famille ») est de la famille du fichier. */
function usesFontFile(font: string, fontFile: MapFontFile): boolean {
  const family = font
    .replace(/^.*\{s\}px\s*/, '')
    .split(',')[0]
    .replace(/"/g, '')
    .trim();
  return family === fontFile.family;
}

/** Télécharge un fichier de police et l'ajoute à la page. */
function loadFontFile(fontFile: MapFontFile): Promise<unknown> {
  if (!loadingByFile.has(fontFile.file)) {
    const face = new FontFace(fontFile.family, `url(${MAP_FONTS_FOLDER}${fontFile.file}) format('woff2')`, {
      weight: fontFile.weight ?? '400',
      style: fontFile.style ?? 'normal',
    });
    document.fonts.add(face);
    loadingByFile.set(
      fontFile.file,
      face.load().catch(() => null),
    );
  }
  return loadingByFile.get(fontFile.file);
}

/**
 * Charge les polices des écritures `letterings`. Une police qui ne se charge pas laisse la police
 * de secours ; la promesse se résout quand même, une fois tous les chargements finis.
 */
export function loadLetteringFonts(letterings: Lettering[]): Promise<unknown> {
  if (typeof FontFace === 'undefined' || !document.fonts) return Promise.resolve();
  const fonts = letterings.flatMap((lettering) => [lettering.place, lettering.cap, lettering.title, lettering.script]);
  const needed = MAP_FONT_FILES.filter((fontFile) => fonts.some((font) => usesFontFile(font, fontFile)));
  return Promise.all(needed.map(loadFontFile));
}
