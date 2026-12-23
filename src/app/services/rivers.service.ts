/**
 * rivers.service
 * Rivières automatiques.
 *
 * Simulation de l'écoulement, avec ces règles :
 *  - le relief vient du terrain posé : pics > montagnes > collines > forêts > plaines > marais ;
 *    l'eau descend toujours et passe par les vallées, jamais par-dessus un sommet ;
 *  - les sources naissent dans le relief (montagnes, collines) ; sans relief, il y a moins
 *    de rivières, qui partent des terres hautes loin de la côte ;
 *  - la pluie dépend du climat : beaucoup en montagne et en jungle, presque rien au désert ;
 *  - les rivières grossissent à chaque confluence ; les affluents arrivent en Y, dans le sens
 *    du courant ; deux rivières ne se croisent jamais (réseau en arbre) ;
 *  - torrent presque droit en montagne, méandres de plus en plus amples en plaine ;
 *  - une rivière peut traverser un lac (elle y entre et en ressort) ; un lac peut être une source ;
 *  - embouchures espacées ; une petite île a au plus un ruisseau ;
 *  - estuaire qui se fond dans la mer, delta ou marais pour un grand fleuve de plaine ;
 *  - les villes attirent les rivières ; ponts là où une route traverse ; noms des grands fleuves.
 * Une graine tirée à chaque appel donne un nouveau réseau à chaque clic.
 */
import { appState } from '../core/state.js';
import { distanceField } from './editing/land-shape.service.js';
import { toolOptions } from '../models/editor.model.js';
import { isMarsh } from '../models/terrain.model.js';
import { isSea, DENS } from './rivers/river-terrain.js';
import type { RiverGen } from './rivers/river-context.js';
import {
  accumulateFlow,
  computeFlowDirections,
  computeRelief,
  measureIslands,
  mergeCloseRivers,
} from './rivers/river-flow.js';
import { chooseRiverMouths, snapTributaries, traceRivers } from './rivers/river-tracing.js';
import { cutTributariesAtCrossings } from './rivers/river-crossings.js';
import { addDeltaOrMarsh, finishRivers, nameGreatRivers } from './rivers/river-finishing.js';

/** Retire les rivières automatiques, leurs noms et les marais qu'elles avaient créés. */
export function clearAutoRivers() {
  const C = appState.currentMap.cells;
  for (const p of appState.currentMap.paths)
    if (p.auto === 'river' && Array.isArray(p.marsh)) for (const [i, ch] of p.marsh) if (isMarsh(C[i])) C[i] = ch;
  const n = appState.currentMap.paths.length;
  appState.currentMap.paths = appState.currentMap.paths.filter((p) => p.auto !== 'river');
  appState.currentMap.objs = appState.currentMap.objs.filter((o) => !(o.auto === 'rivername' && !o.hand));
  return appState.currentMap.paths.length < n;
}

/** Graine du dernier réseau tracé : un réglage modifié retrace le même réseau. */
let lastSeed = 0;

/**
 * Trace les rivières automatiques de la carte ouverte, étape par étape (dossier rivers/).
 * L'ordre compte : les étapes tirent des nombres au hasard à partir de la même graine.
 * Renvoie vrai si au moins une rivière a été tracée.
 */
export function autoRivers(quiet, sameSeed = false): boolean {
  const c = { quiet, sameSeed } as RiverGen;
  startRiverNetwork(c);
  if (!computeRelief(c)) return false;
  computeFlowDirections(c);
  accumulateFlow(c);
  mergeCloseRivers(c);
  measureIslands(c);
  chooseRiverMouths(c);
  traceRivers(c);
  cutTributariesAtCrossings(c);
  snapTributaries(c);
  addDeltaOrMarsh(c);
  nameGreatRivers(c);
  return finishRivers(c);
}

/** Efface les rivières automatiques précédentes, lit la carte et les réglages, tire la graine du réseau. */
function startRiverNetwork(c: RiverGen) {
  const { sameSeed } = c;
  const handNamedLabels = appState.currentMap.objs.filter((o) => o.auto === 'rivername' && o.hand);
  clearAutoRivers();
  appState.currentMap.objs = appState.currentMap.objs.filter((o) => o.auto !== 'rivername');
  const W = appState.currentMap.w,
    H = appState.currentMap.h,
    cellCount = W * H,
    terrainCells = appState.currentMap.cells,
    cellPx = appState.cellSize,
    scale = Math.max(1, Math.round(16 / cellPx)),
    seaDistance = distanceField(isSea),
    seed = sameSeed && lastSeed ? lastSeed : (Math.random() * 1e6) | 0,
    amountSetting = Math.min(5, Math.max(1, Math.round(toolOptions.riverAmount ?? 3))),
    amountFactor = DENS[amountSetting - 1],
    // sinuosité : 0 (presque droites) à 1,5 (méandres très amples)
    windiness = Math.min(5, Math.max(0, +(toolOptions.riverWindiness ?? 3))) * 0.22,
    // longueur : 1 = petits fleuves côtiers, 5 = grands bassins qui traversent le continent
    lengthBoost = [0, 0.6, 1.2, 1.9, 2.7][Math.min(5, Math.max(1, Math.round(toolOptions.riverLength ?? 3))) - 1];
  lastSeed = seed;
  Object.assign(c, {
    handNamedLabels,
    W,
    H,
    cellCount,
    terrainCells,
    cellPx,
    scale,
    seaDistance,
    seed,
    amountSetting,
    amountFactor,
    windiness,
    lengthBoost,
  });
}

/** Exécute fn sur une autre carte que la carte ouverte (le temps de l'appel). */
export function withTemporaryMap(m, fn) {
  const pM = appState.currentMap,
    pC = appState.cellSize;
  appState.currentMap = m;
  appState.cellSize = m.cs || 16;
  try {
    fn();
  } finally {
    appState.currentMap = pM;
    appState.cellSize = pC;
  }
}
