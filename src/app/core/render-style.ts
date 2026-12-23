/**
 * render-style
 * Style de rendu courant, lu par toutes les fonctions de dessin.
 * Mis à jour à l'ouverture d'une carte et quand on change de style.
 */
import { MapStyle, STYLES } from '../models/style.model.js';
import { ICE_FLOES, isPackIce, SINGLE_SPECIES_FORESTS } from '../models/terrain.model.js';

export const activeMapStyle: { current: MapStyle } = { current: STYLES.aquarelle };

/** Active le style d'identifiant `id` (aquarelle si inconnu). */
export function useStyle(id?: string) {
  activeMapStyle.current = STYLES[id || 'aquarelle'] || STYLES.aquarelle;
}

/**
 * Exécute `work` avec le style d'identifiant `id`, puis remet le style courant. Sert à la génération :
 * une carte générée ne dépend pas du style de la carte ouverte avant elle.
 */
export function withStyle(id: string | undefined, work: () => void) {
  const previousStyle = activeMapStyle.current;
  useStyle(id);
  try {
    work();
  } finally {
    activeMapStyle.current = previousStyle;
  }
}

/** Couleur d'un terrain du monde dans le style courant. */
export function worldTerrainColor(ch: string, base: string) {
  const styleColors = activeMapStyle.current.world;
  // Les forêts d'une seule essence prennent la couleur de la forêt du style quand il en a une.
  if (!styleColors[ch] && SINGLE_SPECIES_FORESTS.includes(ch)) return styleColors.f || base;
  // Les cinq banquises aussi partagent la couleur de la première.
  if (!styleColors[ch] && isPackIce(ch)) return styleColors[ICE_FLOES] || base;
  return styleColors[ch] || base;
}

/** Couleur d'une case de ville dans le style courant. */
export function cityTerrainColor(ch: string, base: string) {
  return activeMapStyle.current.city[ch] || base;
}

/* ---- conversions de couleur pour les modes d'icônes ---------------- */

/** Composantes rouge, vert, bleu d'une couleur écrite « #rrggbb », « #rgb » ou « rgb(…) ». */
export const toRGB = (h: string): number[] => {
  if (h.startsWith('rgb')) return h.match(/[\d.]+/g)!.slice(0, 3).map(Number);
  const x = h.length === 4 ? h.replace(/#(.)(.)(.)/, '#$1$1$2$2$3$3') : h;
  return [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
};
const toHex = (c: number[]) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

const cache = new Map<string, string>();
function memo(key: string, f: () => string) {
  let v = cache.get(key);
  if (v === undefined) {
    v = f();
    cache.set(key, v);
  }
  return v;
}

/** Encre : la couleur devient un ton de parchemin, d'autant plus foncé qu'elle était sombre. */
export function inkColor(col: string) {
  return memo('i' + col, () => {
    const [r, g, b] = toRGB(col),
      L = (0.3 * r + 0.59 * g + 0.11 * b) / 255,
      t = Math.pow(1 - L, 1.15) * 0.62;
    const P = [244, 234, 210],
      D = [120, 96, 66];
    return toHex(P.map((v, k) => v + (D[k] - v) * t));
  });
}

/** Jeu de stratégie : couleur plus saturée et un peu plus claire. */
export function celColor(col: string) {
  return memo('c' + col, () => {
    const [r, g, b] = toRGB(col),
      m = (r + g + b) / 3;
    return toHex([r, g, b].map((v) => m + (v - m) * 1.55 + 10));
  });
}

/** Atlas : couleur un peu désaturée, plus naturelle. */
export function paintColor(col: string) {
  return memo('p' + col, () => {
    const [r, g, b] = toRGB(col),
      m = (r + g + b) / 3;
    return toHex([r, g, b].map((v) => m + (v - m) * 0.85 - 4));
  });
}

/** Couleur d'un trait de détail (wline) selon le mode. */
export function detailLineColor(col: string) {
  switch (activeMapStyle.current.icon) {
    case 'ink':
      return memo('l' + col, () => {
        const [r, g, b] = toRGB(col),
          L = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
        return L > 0.72 ? '#f4ead2' : '#2a1f16';
      });
    case 'cel':
      return celColor(col);
    case 'paint':
      return paintColor(col);
    default:
      return col;
  }
}


/** Couleur d'un tracé (route, rivière, rempart…) dans le style courant ; l'opacité est gardée. */
export function pathColor(col: string) {
  const mode = activeMapStyle.current.icon;
  if (activeMapStyle.current.mono)
    return memo('m' + col, () => {
      // noir et blanc : l'eau (rivières, canaux) devient blanche, le reste en gris
      const a = col.startsWith('rgba') ? Number(col.match(/[\d.]+/g)![3]) : 1;
      const [r, g, b] = toRGB(col),
        L = Math.round(0.3 * r + 0.59 * g + 0.11 * b),
        v = b > r + 25 ? 248 : L < 128 ? Math.max(20, L - 40) : L;
      return a >= 1 ? `rgb(${v},${v},${v})` : `rgba(${v},${v},${v},${a})`;
    });
  if (mode === 'wash') return col;
  return memo('t' + mode + col, () => {
    const a = col.startsWith('rgba') ? Number(col.match(/[\d.]+/g)![3]) : 1;
    const [r, g, b] = toRGB(col),
      L = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
    let out: string;
    if (mode === 'ink') {
      const water = b > r + 25;
      out = L < 0.5 ? '#241a12' : water ? '#d3d6c8' : inkColor(col);
    } else out = mode === 'cel' ? celColor(col) : paintColor(col);
    if (a >= 1) return out;
    const [R, G, B] = toRGB(out);
    return `rgba(${R},${G},${B},${a})`;
  });
}
