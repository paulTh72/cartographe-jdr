/**
 * players-page
 * La page de la fenêtre des joueurs : la carte seule, et un bouton « Plein écran » quand la souris est dessus.
 */

/** Même fond que l'éditeur, autour de la carte. Le titre ne dit pas le nom de la carte : les joueurs le liraient. */
const PAGE_HTML = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>La carte des joueurs</title>
<style>
html,body{margin:0;height:100%;overflow:hidden;background:#0b1b1d}
canvas{display:block;width:100vw;height:100vh;touch-action:none;cursor:grab}
button{position:absolute;right:16px;top:16px;min-height:44px;padding:0 16px;border:1px solid rgba(235,242,238,.13);border-radius:12px;background:rgba(12,29,32,.88);color:#ebf2ee;font:500 16px sans-serif;cursor:pointer;opacity:0;transition:opacity .25s}
body:hover button,button:focus-visible{opacity:1}
:fullscreen button{display:none}
</style></head>
<body><canvas></canvas><button type="button">Plein écran</button></body></html>`;

/** Écrit la page dans la fenêtre `popup` et renvoie l'endroit où dessiner la carte. */
export function writePlayersPage(popup: Window): HTMLCanvasElement {
  popup.document.open();
  popup.document.write(PAGE_HTML);
  popup.document.close();
  popup.document.querySelector('button')!.onclick = () => popup.document.documentElement.requestFullscreen();
  return popup.document.querySelector('canvas')!;
}
