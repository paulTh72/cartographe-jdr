/**
 * main.ts
 * Point d’entrée : monte les composants puis charge les cartes.
 */
import { swatchPreviewCache } from './app/components/panel/chips.js';
import { renderOptionsPanel } from './app/components/panel/panel.component.js';
import { STORAGE_KEY } from './app/core/constants.js';
import { loadLetteringFonts } from './app/core/map-fonts.js';
import { LETTERINGS } from './app/models/lettering.model.js';
import { STYLES } from './app/models/style.model.js';
import { appState } from './app/core/state.js';
import { guardClosing } from './app/services/map-storage/closing-guard.js';
import { loadStoredMaps, saveRecoveredMaps } from './app/services/map-storage/startup-maps.js';
import { followOtherTabs } from './app/services/map-storage/tab-sync.js';
import { openMap } from './app/services/maps.service.js';
import { prepareSampleMaps } from './app/services/sample-maps.service.js';
import { requestMapRedraw } from './app/services/scene.service.js';
import { initRemote, updateSyncNote } from './app/services/storage.service.js';
import { resize } from './app/services/view.service.js';
import { HeaderComponent } from './app/components/header/header.component.js';
import { ToolbarComponent } from './app/components/toolbar/toolbar.component.js';
import { MapCanvasComponent } from './app/components/map-canvas/map-canvas.component.js';
import { PanelComponent } from './app/components/panel/panel.component.js';
import { SelectionBarComponent } from './app/components/selection-bar/selection-bar.component.js';
import { FicheComponent } from './app/components/fiche/fiche.component.js';
import { MapsDialogComponent } from './app/components/dialogs/maps-dialog/maps-dialog.component.js';
import { PlacesDialogComponent } from './app/components/dialogs/places-dialog/places-dialog.component.js';
import { CatalogueDialogComponent } from './app/components/dialogs/catalogue-dialog/catalogue-dialog.component.js';
import { ExportDialogComponent } from './app/components/dialogs/export-dialog/export-dialog.component.js';
import { AppearanceDialogComponent } from './app/components/dialogs/appearance-dialog/appearance-dialog.component.js';
import { ColorsPaneComponent } from './app/components/dialogs/appearance-dialog/colors-pane.component.js';
import { LayoutDialogComponent } from './app/components/dialogs/layout-dialog/layout-dialog.component.js';
import { LegendDialogComponent } from './app/components/dialogs/legend-dialog/legend-dialog.component.js';
import { NamesDialogComponent } from './app/components/dialogs/names-dialog/names-dialog.component.js';
import { OutputDialogComponent } from './app/components/dialogs/output-dialog/output-dialog.component.js';
import { VersionsDialogComponent } from './app/components/dialogs/versions-dialog/versions-dialog.component.js';
import { PrintDialogComponent } from './app/components/dialogs/print-dialog/print-dialog.component.js';
import { StyleDialogComponent } from './app/components/dialogs/style-dialog/style-dialog.component.js';
import { PlayersBarComponent } from './app/components/players-bar/players-bar.component.js';
import { SaveAlertComponent } from './app/components/save-alert/save-alert.component.js';
import { bootstrap } from './app/core/component.js';
import { AppComponent } from './app/app.component.js';

// avant l'écran : rien ne peut être dessiné, ni enregistré, tant que les vraies cartes ne sont pas là
await loadStoredMaps();

bootstrap([AppComponent, HeaderComponent, ToolbarComponent, MapCanvasComponent, PlayersBarComponent, PanelComponent, SelectionBarComponent, FicheComponent, MapsDialogComponent, PlacesDialogComponent, CatalogueDialogComponent, ExportDialogComponent, AppearanceDialogComponent, StyleDialogComponent, ColorsPaneComponent, LayoutDialogComponent, LegendDialogComponent, NamesDialogComponent, OutputDialogComponent, VersionsDialogComponent, PrintDialogComponent, SaveAlertComponent]);

prepareSampleMaps();
let last = null;
try {
  last = localStorage.getItem(STORAGE_KEY + '.last');
} catch (_) {}
resize();
openMap(appState.savedMaps.find((m) => m.id === last) || appState.savedMaps[0]);
// openMap a demandé le dessin pour la prochaine image ; l'écran de chargement part à la suivante, une fois la carte à
// l'écran : l'enlever dans la même laisserait voir un cadre vide sur un téléphone lent
requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById('loadingScreen')?.remove()));
// les écritures par défaut des styles se chargent avant que document.fonts.ready ne redessine la carte
const mapFontsLoaded = loadLetteringFonts(Object.values(STYLES).map((style) => LETTERINGS[style.lettering]));
if (document.fonts && document.fonts.ready)
  Promise.all([mapFontsLoaded, document.fonts.ready]).then(() => {
    for (const k in swatchPreviewCache) if (k[0] === 'a') delete swatchPreviewCache[k];
    renderOptionsPanel();
    requestMapRedraw();
  });
updateSyncNote();
guardClosing();
followOtherTabs();
saveRecoveredMaps();
initRemote();
