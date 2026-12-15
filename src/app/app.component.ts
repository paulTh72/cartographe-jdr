/**
 * app.component.ts
 * Composant racine : place les composants principaux dans la grille de la page.
 */
import { ComponentDef } from './core/component.js';

export const AppComponent: ComponentDef = {
  selector: 'app-root',
  template: `
    <app-header></app-header>
    <app-toolbar></app-toolbar>
    <app-map-canvas></app-map-canvas>
    <app-panel></app-panel>
    <app-maps-dialog></app-maps-dialog>
    <app-places-dialog></app-places-dialog>
    <app-export-dialog></app-export-dialog>
    <app-layout-dialog></app-layout-dialog>
    <app-legend-dialog></app-legend-dialog>
    <app-names-dialog></app-names-dialog>
    <app-output-dialog></app-output-dialog>
    <app-style-dialog></app-style-dialog>
    <app-versions-dialog></app-versions-dialog>
    <app-print-dialog></app-print-dialog>
  `,
  styles: null,
};
