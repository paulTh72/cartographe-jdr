/**
 * Prépare le site à publier dans _site/, à partir de dist/ (donc après `npm run build`).
 *
 * Étapes :
 *  1. vider _site/ ;
 *  2. regrouper tous les modules de dist/ en un seul fichier compact, _site/dist/main.js ;
 *  3. copier la page, les styles et les polices ;
 *  4. rendre le site utilisable sans internet (offline/build-offline.mjs).
 *
 * Usage : npm run build:site
 */
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { buildOffline } from './offline/build-offline.mjs';

const PROJECT_FOLDER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_FOLDER = path.join(PROJECT_FOLDER, '_site');
const ENTRY_FILE = path.join(PROJECT_FOLDER, 'dist/main.js');

/** Fichiers et dossiers publiés tels quels, au même endroit que dans le dépôt. */
const COPIED_PATHS = ['index.html', 'manifest.webmanifest', 'src/styles.css', 'src/assets'];

/** Vide _site/ pour ne rien publier d'une préparation précédente. */
function resetSiteFolder() {
  rmSync(SITE_FOLDER, { recursive: true, force: true });
  mkdirSync(SITE_FOLDER);
}

/**
 * Regroupe les modules : le navigateur ne télécharge plus qu'un fichier au lieu d'un millier.
 * Il garde le nom dist/main.js pour que index.html serve aussi bien en local qu'en ligne.
 */
async function bundleModules() {
  await build({
    entryPoints: [ENTRY_FILE],
    outfile: path.join(SITE_FOLDER, 'dist/main.js'),
    bundle: true,
    minify: true,
    // téléchargé seulement quand on ouvre les outils de développement : les erreurs y montrent le code d'origine
    sourcemap: true,
    format: 'esm',
    target: 'es2022',
    // sans quoi les accents des textes sont écrits \xE9, plus longs
    charset: 'utf8',
    logLevel: 'info',
  });
}

/** Copie ce qui n'est pas du code. */
function copyStaticFiles() {
  for (const copiedPath of COPIED_PATHS)
    cpSync(path.join(PROJECT_FOLDER, copiedPath), path.join(SITE_FOLDER, copiedPath), { recursive: true });
  // sans ce fichier, GitHub Pages passerait le site dans Jekyll
  writeFileSync(path.join(SITE_FOLDER, '.nojekyll'), '');
}

if (!existsSync(ENTRY_FILE)) throw new Error('dist/main.js est absent : lancez d’abord npm run build.');
resetSiteFolder();
await bundleModules();
copyStaticFiles();
buildOffline(SITE_FOLDER);
