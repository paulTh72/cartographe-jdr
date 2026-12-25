/**
 * fog-options
 * Panneau de l'outil « Brouillard » : couvrir la carte, choisir l'aspect, puis lever ou remettre.
 */
import { appState } from '../../../core/state.js';
import { toolOptions } from '../../../models/editor.model.js';
import { FOG_LOOKS, type FogGesture, type FogLook } from '../../../models/fog.model.js';
import { chipFog } from '../chips.js';
import { blockHtml, rangeHtml, segmentedHtml, swatchHtml } from '../panel-ui.js';
import type { ToolOptionsPanel } from './tool-options.js';

/** Les façons de lever le brouillard, et le conseil affiché pour chacune. */
const GESTURES: Record<FogGesture, { name: string; help: string }> = {
  brush: { name: 'Pinceau', help: 'Frottez la carte.' },
  zone: { name: 'Zone', help: 'Entourez une zone du doigt : tout l’intérieur change.' },
  place: { name: 'Lieu', help: 'Touchez un lieu : un rond s’ouvre autour, à la taille choisie.' },
  road: { name: 'Route', help: 'Touchez une route : elle se découvre d’un bout à l’autre.' },
};

/** Rayon du pinceau, en cases, du plus petit au plus grand. */
const RADIUS_RANGE = { smallest: 1, largest: 15 };

const fogLooksHtml = (chosen: FogLook) =>
  blockHtml(
    'Aspect',
    `<div class="grid">${(Object.keys(FOG_LOOKS) as FogLook[])
      .map((look) =>
        swatchHtml('fog-look', look, look === chosen, `<img src="${chipFog(look)}" alt="">`, FOG_LOOKS[look]),
      )
      .join('')}</div>`,
  );

/** Lever ou remettre, le geste et sa taille. */
function fogGestureHtml(): string {
  const { fogLifts, fogGesture, fogRadius } = toolOptions,
    gestures = Object.entries(GESTURES).map(([gesture, { name }]) => [gesture, name]);
  return (
    blockHtml(
      'Brouillard',
      segmentedHtml(
        'fog-mode',
        [
          ['lift', 'Lever'],
          ['lay', 'Remettre'],
        ],
        fogLifts ? 'lift' : 'lay',
      ),
    ) +
    blockHtml('Façon de faire', segmentedHtml('fog-gesture', gestures, fogGesture)) +
    `<p class="help">${GESTURES[fogGesture].help}</p>` +
    (fogGesture === 'zone'
      ? ''
      : rangeHtml('fog-radius', 'Taille', RADIUS_RANGE.smallest, RADIUS_RANGE.largest, 1, fogRadius, ''))
  );
}

/** Outil « Brouillard » : cacher la carte aux joueurs et la révéler au fil de la partie. */
export function fogToolOptions(): ToolOptionsPanel {
  const title = 'Brouillard',
    { fog, forPlayers } = appState.currentMap,
    intro = `<p class="help">Cache la carte aux joueurs <b>sans rien effacer</b>. Vous la voyez en transparence ; en mode Présenter, les joueurs ne voient que ce qui est levé.</p>`;
  if (fog && forPlayers)
    return {
      title,
      html: `<p class="help">Cette carte vient de votre MJ. Ce qui est sous le brouillard <b>n’est pas dans le fichier</b> : demandez-lui une nouvelle carte quand vous aurez exploré plus loin.</p>`,
    };
  if (!fog)
    return {
      title,
      html: `${intro}<div class="btns"><button class="btn pri" data-act="fog-cover">Couvrir la carte</button></div>`,
    };
  return {
    title,
    html:
      intro +
      `<p class="help">Pour modifier la carte sans le voir : <b>Masquer le brouillard</b>, en haut de la carte. Les joueurs, eux, le voient toujours.</p>` +
      fogGestureHtml() +
      fogLooksHtml(fog.look) +
      `<div class="btns"><button class="btn" data-act="fog-lift-all">Tout lever</button><button class="btn" data-act="fog-cover">Tout cacher</button><button class="btn dng" data-act="fog-remove">Retirer le brouillard</button></div>`,
  };
}
