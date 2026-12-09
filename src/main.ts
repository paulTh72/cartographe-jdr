/**
 * main.ts
 * Point d’entrée : monte les composants puis charge les cartes.
 */
import { previewCache } from './app/components/panel/chips.js';
import { panel } from './app/components/panel/panel.component.js';
import { STORAGE_KEY } from './app/core/constants.js';
import { state } from './app/core/state.js';
import { fromPlain } from './app/models/map.model.js';
import { genCity } from './app/services/generators/city-generator.service.js';
import { genWorld } from './app/services/generators/world-generator.service.js';
import { openMap } from './app/services/maps.service.js';
import { requestRedraw } from './app/services/scene.service.js';
import { initRemote, syncNote } from './app/services/storage.service.js';
import { resize } from './app/services/view.service.js';
import { HeaderComponent } from './app/components/header/header.component.js';
import { ToolbarComponent } from './app/components/toolbar/toolbar.component.js';
import { MapCanvasComponent } from './app/components/map-canvas/map-canvas.component.js';
import { PanelComponent } from './app/components/panel/panel.component.js';
import { SelectionBarComponent } from './app/components/selection-bar/selection-bar.component.js';
import { FicheComponent } from './app/components/fiche/fiche.component.js';
import { MapsDialogComponent } from './app/components/dialogs/maps-dialog/maps-dialog.component.js';
import { PlacesDialogComponent } from './app/components/dialogs/places-dialog/places-dialog.component.js';
import { ExportDialogComponent } from './app/components/dialogs/export-dialog/export-dialog.component.js';
import { LayoutDialogComponent } from './app/components/dialogs/layout-dialog/layout-dialog.component.js';
import { OutputDialogComponent } from './app/components/dialogs/output-dialog/output-dialog.component.js';
import { VersionsDialogComponent } from './app/components/dialogs/versions-dialog/versions-dialog.component.js';
import { PrintDialogComponent } from './app/components/dialogs/print-dialog/print-dialog.component.js';
import { StyleDialogComponent } from './app/components/dialogs/style-dialog/style-dialog.component.js';
import { bootstrap } from './app/core/component.js';
import { AppComponent } from './app/app.component.js';

bootstrap([AppComponent, HeaderComponent, ToolbarComponent, MapCanvasComponent, PanelComponent, SelectionBarComponent, FicheComponent, MapsDialogComponent, PlacesDialogComponent, ExportDialogComponent, LayoutDialogComponent, OutputDialogComponent, StyleDialogComponent, VersionsDialogComponent, PrintDialogComponent]);

try {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) state.maps = JSON.parse(raw).map(fromPlain).filter(Boolean);
} catch (_) {}
if (!state.maps.length) {
  const w = genWorld(192, 128, 8);
  w.name = 'Exemple : ' + w.name;
  w.sample = true;
  const c = genCity(72, 54);
  c.name = 'Exemple : ' + c.name;
  c.sample = true;
  state.maps = [w, c];
}
let last = null;
try {
  last = localStorage.getItem(STORAGE_KEY + '.last');
} catch (_) {}
resize();
openMap(state.maps.find((m) => m.id === last) || state.maps[0]);
if (document.fonts && document.fonts.ready)
  document.fonts.ready.then(() => {
    for (const k in previewCache) if (k[0] === 'a') delete previewCache[k];
    panel();
    requestRedraw();
  });
syncNote();
initRemote();
