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
