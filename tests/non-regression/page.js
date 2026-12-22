/**
 * Code exécuté dans le navigateur : génère une carte avec une graine, puis renvoie
 * une empreinte de ses données et une empreinte des pixels de son rendu.
 */
export async function genererEtRendre(cas, avecImage) {
  const graine = (a) => () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const base = '/dist/app/';
  const { genWorld } = await import(base + 'services/generators/world-generator.service.js');
  const { genCity } = await import(base + 'services/generators/city-generator.service.js');
  const { openMap } = await import(base + 'services/maps.service.js');
  const { renderMapCanvas } = await import(base + 'services/export.service.js');
  // les options des outils ont changé de nom (opt, puis toolOptions) : on accepte tous les noms.
  const editeur = await import(base + 'models/editor.model.js');
  const opt = editeur.toolOptions ?? editeur.options ?? editeur.opt;

  // Réglages par défaut, puis ceux du cas.
  window.__optDefaut ??= JSON.parse(JSON.stringify(opt));
  for (const k of Object.keys(opt)) delete opt[k];
  Object.assign(opt, JSON.parse(JSON.stringify(window.__optDefaut)));
  // Anciens noms des réglages, pour comparer avec une version d'avant leur renommage.
  const ANCIENS = { riverAmount: 'rivDens', riverWindiness: 'rivSin', riverLength: 'rivLen', mergeCloseRivers: 'rivMerge', hillAmount: 'hills' };
  for (const [k, v] of Object.entries(cas.reglages || {})) opt[k in opt || !(ANCIENS[k] in opt) ? k : ANCIENS[k]] = v;

  // une référence d'avant les îlots serrés ne connaît pas ce cas
  if (cas.bati && !(await import(base + 'models/city-block.model.js').catch(() => null))) return null;

  // une référence d'avant les formes de terres ne connaît pas ce cas
  if (cas.terres && !(await import(base + 'services/generators/world/world-landforms.js').catch(() => null))) return null;

  Math.random = graine(cas.graine * 7919 + 13);
  const carte =
    cas.type === 'monde'
      ? genWorld(192, 128, 8, cas.terres)
      : genCity(72, 54, undefined, { shape: cas.forme, water: cas.eau, ...(cas.bati ? { fabric: cas.bati } : {}) });
  if (cas.style) carte.style = cas.style;
  if (cas.icones) carte.icons = cas.icones;
  openMap(carte);
  if (cas.royaumes) {
    const generateur = await import(base + 'services/generators/realm-generator.service.js').catch(() => null);
    // une référence d'avant ce générateur ne connaît pas ce cas
    if (!generateur) return null;
    generateur.generateRealms(cas.royaumes);
    openMap(carte);
  }
  const canvas = renderMapCanvas(1);

  const empreinte = async (octets) => {
    const h = await crypto.subtle.digest('SHA-256', octets);
    return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
  };
  const donnees = new TextEncoder().encode(JSON.stringify(carte));
  const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  return {
    donnees: await empreinte(donnees),
    pixels: await empreinte(pixels),
    taille: canvas.width + '×' + canvas.height,
    image: avecImage ? canvas.toDataURL('image/png') : null,
  };
}
