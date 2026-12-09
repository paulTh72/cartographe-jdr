/**
 * layout.model
 * Réglages de mise en page (cadre, papier, style…).
 */
import { state } from '../core/state.js';

const DEFAULT_LAYOUT = {
  style: 'aquarelle',
  border: 'simple',
  cart: false,
  title: '',
  sub: '',
  scale: false,
  per: 10,
  unit: 'km',
  legend: false,
  paper: 'clair',
};

export const currentLayout = () => Object.assign({}, DEFAULT_LAYOUT, state.map.lay || {});

export const STYLEF = {
  aquarelle: '',
  gravure: 'grayscale(1) sepia(.8) contrast(1.3) brightness(1.04)',
  enluminure: 'saturate(1.65) contrast(1.15)',
};
