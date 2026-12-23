/**
 * map-canvas-filter
 * Le filtre de couleur posé sur toute la carte affichée, selon son papier et son style.
 */
import { activeMapStyle } from '../core/render-style.js';
import { currentMapLayout, STYLEF } from '../models/layout.model.js';

/** Filtre CSS de la carte ouverte, dans le style courant ; vide s'il n'y en a pas. */
export const mapCanvasFilter = (): string =>
  [STYLEF[currentMapLayout().style] || '', activeMapStyle.current.mono ? 'grayscale(1)' : ''].filter(Boolean).join(' ');
