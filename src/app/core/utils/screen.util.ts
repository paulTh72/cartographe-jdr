/**
 * screen.util
 * Sortes d'écran, sous forme de conditions « @media » à partager entre les styles et le code.
 * `src/styles.css` ne peut pas les lire : il répète la condition de COMPACT_SCREEN.
 */

/** Téléphone : trop étroit pour des fenêtres en deux colonnes. */
export const PHONE_SCREEN = '(max-width:760px)';

/**
 * Téléphone, ou tablette tenue debout : les outils et les options passent en bas, car sur les côtés ils prendraient
 * la moitié de la largeur. Une fenêtre étroite sur un ordinateur, qui a une souris, garde les siens sur les côtés.
 */
export const COMPACT_SCREEN = `${PHONE_SCREEN},(max-width:1100px) and (pointer:coarse) and (orientation:portrait)`;

/** Tablette couchée : le panneau d'options est à droite, et on peut le cacher. */
export const TOUCH_SIDE_PANEL_SCREEN = '(min-width:761px) and (pointer:coarse) and (orientation:landscape)';
