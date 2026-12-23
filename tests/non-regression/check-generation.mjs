/**
 * Vérifie que toutes les cartes de cas.js se génèrent et se dessinent sans erreur, avec la version actuelle seule.
 *
 * Usage : npm run test:cartes
 *
 * Lancé par GitHub avant chaque mise en ligne. À la différence de verifier.mjs, il ne compare pas les pixels
 * avec une référence : un dessin changé exprès ne bloque donc pas la publication.
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { capturer } from './capture.mjs';
import { CAS } from './cas.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');

execFileSync('node', [path.join(ROOT, 'node_modules/typescript/bin/tsc'), '-p', ROOT], { stdio: 'inherit' });

// Une erreur pendant la génération d'une carte arrête le test ici, avec son message.
const { __erreurs: pageErrors = [], ...renderedMaps } = await capturer(ROOT);
const missingMaps = CAS.map((mapCase) => mapCase.nom).filter((name) => !renderedMaps[name]);

for (const message of pageErrors) console.log(`Erreur JavaScript : ${message}`);
for (const name of missingMaps) console.log(`Carte non générée : ${name}`);

if (pageErrors.length || missingMaps.length) process.exitCode = 1;
else console.log(`${CAS.length} cartes générées et dessinées sans erreur.`);
