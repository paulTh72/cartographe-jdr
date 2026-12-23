/**
 * trail-tones
 * Couleurs du chemin du groupe dans chaque style de carte : les mêmes rôles que pour les traversées en bateau.
 */
import type { CrossingTones } from '../sea-crossings/crossing-tones.js';

/** Couleurs par identifiant de style ; un style inconnu prend celles de l'aquarelle. */
const TONES: Record<string, CrossingTones> = {
  aquarelle: {
    ink: '#8c3427',
    shade: '#65221a',
    light: '#c0705c',
    veil: 'rgba(250,246,226,.6)',
    wood: '#a98a62',
    darkWood: '#5a4630',
  },
  brigandine: {
    ink: '#262626',
    shade: '#0e0e0e',
    light: '#777',
    veil: 'rgba(255,255,255,.62)',
    wood: '#a9a9a6',
    darkWood: '#2a2a2a',
  },
  dnd_encre: {
    ink: '#2a1f16',
    shade: '#120c07',
    light: '#7a6d58',
    veil: 'rgba(252,247,230,.62)',
    wood: '#c9b88f',
    darkWood: '#241a12',
  },
  dnd_atlas: {
    ink: '#8a2338',
    shade: '#5f1425',
    light: '#c4586a',
    veil: 'rgba(255,248,214,.6)',
    wood: '#b07f4c',
    darkWood: '#4d3018',
  },
  pirate: {
    ink: '#a8322a',
    shade: '#741d17',
    light: '#cc6a58',
    veil: 'rgba(250,240,208,.6)',
    wood: '#b08d57',
    darkWood: '#4a2f18',
  },
};

/** Couleurs du chemin dans le style `styleId`. */
export const trailTones = (styleId: string): CrossingTones => TONES[styleId] ?? TONES.aquarelle;
