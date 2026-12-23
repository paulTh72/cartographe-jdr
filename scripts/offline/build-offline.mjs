/**
 * build-offline
 * Rend le site préparé dans _site/ utilisable sans internet (dernière étape de build-site.mjs).
 *
 * Étapes :
 *  1. ajouter leur version à l'adresse du code et des styles, dans la page ;
 *  2. ajouter à la page la ligne qui installe le service worker ;
 *  3. écrire service-worker.js avec la liste des fichiers à garder.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const SERVICE_WORKER_SOURCE = path.join(import.meta.dirname, 'service-worker.js');
const PAGE_FILE = 'index.html';

/** Fichiers dont l'application ne se sert pas, inutiles à garder. */
const NOT_KEPT = /\.map$|\.txt$|\.nojekyll$/;

/** Longueur de la version dans les adresses : assez pour que deux publications n'aient jamais la même. */
const VERSION_LENGTH = 12;

/** Après l'ouverture de la carte, pour ne pas la ralentir. */
const REGISTRATION_SCRIPT = `<script>
if ('serviceWorker' in navigator)
  addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js').catch(console.warn));
</script>
`;

const sha256 = (content, encoding) => createHash('sha256').update(content).digest(encoding);

/** Version d'un contenu, à mettre dans une adresse. */
const versionOf = (content) => sha256(content, 'hex').slice(0, VERSION_LENGTH);

/** Adresses du code et des styles dans la page. */
const PAGE_LINKS = /(?<=(?:src|href)=")\.\/[^"?]+\.(?:js|css)(?=")/g;

/** Écrit la page définitive et rend les adresses, avec leur version, des fichiers qu'elle demande. */
function versionPage(siteFolder) {
  const pagePath = path.join(siteFolder, PAGE_FILE);
  const versionedAddresses = new Map();
  const page = readFileSync(pagePath, 'utf8').replace(PAGE_LINKS, (address) => {
    const versionedAddress = `${address}?v=${versionOf(readFileSync(path.join(siteFolder, address)))}`;
    versionedAddresses.set(address, versionedAddress);
    return versionedAddress;
  });
  writeFileSync(pagePath, page.replace('</body>', REGISTRATION_SCRIPT + '</body>'));
  return versionedAddresses;
}

/** Les fichiers à garder : leur adresse et leur empreinte. */
function listSiteFiles(siteFolder, versionedAddresses) {
  return readdirSync(siteFolder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !NOT_KEPT.test(entry.name))
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort()
    .map((filePath) => {
      const address = './' + path.relative(siteFolder, filePath).split(path.sep).join('/');
      const integrity = 'sha256-' + sha256(readFileSync(filePath), 'base64');
      return { url: versionedAddresses.get(address) ?? address, integrity };
    });
}

/** Ajoute le mode hors connexion au site préparé dans `siteFolder`. */
export function buildOffline(siteFolder) {
  const siteFiles = listSiteFiles(siteFolder, versionPage(siteFolder));
  const serviceWorker = readFileSync(SERVICE_WORKER_SOURCE, 'utf8');
  const header = [
    `const SITE_VERSION = ${JSON.stringify(versionOf(JSON.stringify(siteFiles)))};`,
    `const SITE_FILES = ${JSON.stringify(siteFiles, null, 2)};`,
  ];
  writeFileSync(path.join(siteFolder, 'service-worker.js'), [...header, serviceWorker].join('\n'));
}
