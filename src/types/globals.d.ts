/**
 * Déclarations globales : l'API fournie par l'hôte des artefacts Claude
 * (stockage distant, téléchargements). Absente quand l'app tourne en local.
 */
declare global {
  interface Window {
    claude?: any;
  }
}
export {};
