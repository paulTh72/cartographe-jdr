/**
 * pointers
 * Les doigts (ou la souris) posés sur la carte, et la barre d'espace qui sert de main temporaire.
 */
import { appState } from '../../../core/state.js';

/** Un point à l'écran, en pixels depuis le coin haut gauche de la carte. */
export interface ScreenPoint {
  x: number;
  y: number;
}

/** Les doigts posés sur la carte : identifiant du pointeur → position à l'écran. */
export const activePointers = new Map<number, ScreenPoint>();

/** Position du pointeur en pixels, par rapport au coin haut gauche de la carte. */
export const pointerScreenPos = (e: MouseEvent): ScreenPoint => {
  const r = appState.canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};

/** Barre d'espace enfoncée : sur ordinateur, la souris déplace alors la carte au lieu d'utiliser l'outil. */
export const keyboardHand = { spaceHeld: false };
