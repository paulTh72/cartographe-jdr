/**
 * layout.model
 * Réglages de mise en page (cadre, papier, style…).
 */
import { st } from '../core/state.js';

export const LAYDEF = {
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

export const lay = () => Object.assign({}, LAYDEF, st.M.lay || {});

export const STYLEF = {
  aquarelle: '',
  gravure: 'grayscale(1) sepia(.8) contrast(1.3) brightness(1.04)',
  enluminure: 'saturate(1.65) contrast(1.15)',
};
