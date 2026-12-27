/**
 * dom.util
 * Petits utilitaires DOM : sélection et échappement HTML.
 */
/** Sélectionne un élément du DOM (typé `any` pour un accès libre aux propriétés). */
export const $ = (s: string): any => document.querySelector(s);

export const escapeHtml = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

/** Vrai quand on se sert d'abord d'une souris : les aides citent alors la molette, le clic droit et le clavier. */
export const HAS_MOUSE = window.matchMedia('(pointer: fine)').matches;
