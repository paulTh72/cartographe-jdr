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
    <app-players-bar></app-players-bar>
    <app-panel></app-panel>
    <app-maps-dialog></app-maps-dialog>
    <app-new-map-dialog></app-new-map-dialog>
    <app-places-dialog></app-places-dialog>
    <app-catalogue-dialog></app-catalogue-dialog>
    <app-export-dialog></app-export-dialog>
    <app-appearance-dialog></app-appearance-dialog>
    <app-names-dialog></app-names-dialog>
    <app-output-dialog></app-output-dialog>
    <app-versions-dialog></app-versions-dialog>
    <app-print-dialog></app-print-dialog>
    <app-save-alert></app-save-alert>
  `,
  styles: null,
};
