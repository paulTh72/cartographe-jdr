/**
 * Test de non-régression du rendu.
 *
 * Compile la version de référence (par défaut origin/main) et la version actuelle,
 * génère les mêmes cartes avec les mêmes graines dans les deux, et vérifie que
 * les données et les pixels sont identiques.
 *
 * Usage : npm run test:rendu            (référence : origin/main)
 *         npm run test:rendu -- <réf>   (une autre branche ou un autre commit)
 *
 * En cas d'écart, les images « avant » et « après » des cartes concernées sont
 * écrites dans tests/non-regression/ecarts/ pour les comparer à l'œil.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { capturer } from './capture.mjs';

const RACINE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const ECARTS = path.join(RACINE, 'tests/non-regression/ecarts');
const TSC = path.join(RACINE, 'node_modules/typescript/bin/tsc');
const reference = process.argv[2] || 'origin/main';

const git = (...args) => execFileSync('git', args, { cwd: RACINE, stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim();
const compiler = (dossier) => execFileSync('node', [TSC, '-p', dossier], { stdio: 'inherit' });

console.log(`Référence : ${reference} (${git('rev-parse', '--short', reference)})`);
const dossierRef = fs.mkdtempSync(path.join(os.tmpdir(), 'cartographe-ref-'));
git('worktree', 'add', '--detach', dossierRef, reference);
try {
  console.log('Compilation de la référence et de la version actuelle…');
  compiler(dossierRef);
  compiler(RACINE);

  console.log('Rendu des cartes de la référence…');
  const avant = await capturer(dossierRef);
  console.log('Rendu des cartes de la version actuelle…');
  const apres = await capturer(RACINE);

  for (const [nom, erreurs] of [['référence', avant.__erreurs], ['version actuelle', apres.__erreurs]])
    if (erreurs) console.log(`Erreurs JavaScript (${nom}) :\n  ` + erreurs.join('\n  '));

  const ecarts = [];
  for (const nom of Object.keys(apres)) {
    if (nom === '__erreurs') continue;
    const a = avant[nom], b = apres[nom];
    if (!a) {
      console.log(`  nouveau   ${nom} (absent de la référence)`);
      continue;
    }
    const diff = ['donnees', 'pixels', 'taille'].filter((k) => a[k] !== b[k]);
    console.log(`  ${diff.length ? 'DIFFÉRENT' : 'identique'} ${nom}${diff.length ? ' : ' + diff.join(', ') : ''}`);
    if (diff.length) ecarts.push(nom);
  }

  fs.rmSync(ECARTS, { recursive: true, force: true });
  if (!ecarts.length && !apres.__erreurs) {
    console.log('\nAucun changement : toutes les cartes sont identiques au pixel près.');
  } else {
    if (ecarts.length) {
      console.log(`\n${ecarts.length} carte(s) changent. Images dans tests/non-regression/ecarts/ :`);
      for (const [cote, dossier] of [['avant', dossierRef], ['apres', RACINE]]) {
        const sortie = path.join(ECARTS, cote);
        fs.mkdirSync(sortie, { recursive: true });
        await capturer(dossier, sortie);
        for (const f of fs.readdirSync(sortie)) if (!ecarts.includes(f.replace(/\.png$/, ''))) fs.rmSync(path.join(sortie, f));
      }
    }
    process.exitCode = 1;
  }
} finally {
  git('worktree', 'remove', '--force', dossierRef);
}
