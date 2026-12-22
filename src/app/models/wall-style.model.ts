/**
 * wall-style.model
 * Les neuf styles de muraille des plans de ville, choisis par Paul sur la planche de #171.
 * La clé est enregistrée dans les cartes (champ `wallStyle` d'un tracé 'rempart' ou 'palissade') : ne pas la renommer.
 * Une muraille sans style, ou d'un style inconnu, garde le dessin d'origine : les cartes d'avant ne changent pas.
 */
import { WALL_PATHS } from './city-automation.model.js';

/** Style d'une muraille, de ses tours et de ses portes. */
export type WallStyle =
  | 'ashlar'
  | 'rubble'
  | 'limestone'
  | 'basalt'
  | 'brick'
  | 'mossy'
  | 'logs'
  | 'ironwood'
  | 'earthwork';

/** Nom affiché de chaque style, dans l'ordre du panneau : la pierre, puis le bois. */
export const WALL_STYLE_NAMES: Record<WallStyle, string> = {
  ashlar: 'Pierre taillée',
  rubble: 'Pierre brute',
  limestone: 'Calcaire blond',
  basalt: 'Basalte',
  brick: 'Brique',
  mossy: 'Vieille muraille',
  logs: 'Rondins',
  ironwood: 'Bois et fer',
  earthwork: 'Bois et terre',
};

export const WALL_STYLES = Object.keys(WALL_STYLE_NAMES) as WallStyle[];

/** Style d'un tracé, ou null s'il garde le dessin d'origine. */
export function wallStyleOf(path: { t: string; wallStyle?: string }): WallStyle | null {
  const isKnown = WALL_PATHS.includes(path.t) && WALL_STYLES.includes(path.wallStyle as WallStyle);
  return isKnown ? (path.wallStyle as WallStyle) : null;
}
