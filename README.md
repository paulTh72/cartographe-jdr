# Cartographe JDR

Éditeur de cartes pour le jeu de rôle : cartes du monde (terrains, reliefs, rivières, royaumes) et plans de ville (quartiers, rues, bâtiments). Rendu aquarelle sur Canvas 2D, sans framework ni dépendance d'exécution.

**Version en ligne : <https://paulth72.github.io/cartographe-jdr/>**

## Ce que fait l'application

- **Cartes du monde** : dessinées à la main ou générées, avec terres, reliefs, forêts, rivières et campagne.
- **Routes et royaumes** : routes, traversées en bateau, territoires et frontières, à la main ou automatiques.
- **Lieux** : villes, villages, châteaux, ports, phares, grottes et campements, avec leurs blasons et leurs notes.
- **Mer et créatures** : navires, monstres marins et terrestres, épaves, glaces et récifs.
- **Plans de ville** : générés ou bâtis étape par étape, avec rues, remparts, quartiers, bâtiments et métiers.
- **Apparence** : cinq styles de carte (Aquarelle, Brigandine, DnD encre, DnD peint et Pirate), écritures, cadres,
  papier usé, couleurs et légende.
- **Autour de la table** : mode présentation pour les joueurs, brouillard à lever, fenêtre des joueurs sur un second écran, carte à envoyer aux joueurs, trajet du groupe, notes privées du MJ, règle de voyage, export et impression.

Le détail de chaque fonction : [docs/fonctionnalites.md](docs/fonctionnalites.md).

Comment les mondes, les villes et les rivières sont générés, étape par étape : [docs/generation.md](docs/generation.md).

## Démarrer

Il faut Node.js 20 ou plus récent.

```bash
npm install        # installe les outils de développement (TypeScript, esbuild, Playwright)
npm run build      # compile src/ vers dist/
npm start          # sert le dossier sur http://localhost:8080
```

`npm run watch` recompile à chaque modification. Comme l'app charge des modules ES, ouvrez-la toujours via un serveur, pas en double-cliquant sur `index.html`.

Pas de Node sous la main ? `python3 -m http.server 8080` fait aussi l'affaire une fois `dist/` compilé.

## Sur GitHub

Le dépôt contient les sources (`src/`), pas le code compilé (`dist/` est ignoré par git).

```bash
git clone https://github.com/<votre-compte>/cartographe-jdr.git
cd cartographe-jdr
npm install && npm run build && npm start
```

**Version en ligne (GitHub Pages)** : le workflow `.github/workflows/pages.yml` compile et publie
l'app à chaque `git push` sur `main`. Avant de publier, `npm run build:site` regroupe le code en un seul fichier avec esbuild :
le site s'ouvre bien plus vite qu'avec un millier de petits fichiers. Pour essayer cette version chez vous :
`npm run build && npm run build:site`, puis servez le dossier `_site/`. Cette étape rend aussi le site utilisable
sans internet (voir [Hors connexion](#hors-connexion)). À activer une seule fois dans le dépôt :
*Settings → Pages → Source : GitHub Actions*. L'adresse est
<https://paulth72.github.io/cartographe-jdr/> (sur un fork : `https://<votre-compte>.github.io/cartographe-jdr/`),
utilisable depuis un téléphone.

Les cartes sont enregistrées dans le navigateur (voir [Données](#données)) : elles ne sont pas dans le dépôt.
Pour passer une carte d'une version à l'autre (artefact Claude → votre site), utilisez *Fichier → Sauvegarder la carte (.json)* puis *Charger un fichier (.json)*. *Exporter toutes mes cartes (.json)* les met toutes dans un seul fichier, qui se recharge de la même façon.

## Organisation (façon Angular)

```
index.html               page hôte : <app-root> + dist/main.js
manifest.webmanifest     nom, icône et couleurs de l'application installée
scripts/build-site.mjs   prépare le site publié dans _site/ (code regroupé en un seul fichier)
scripts/offline/         garde le site publié dans le navigateur, pour l'ouvrir sans internet
src/
  main.ts                point d'entrée : bootstrap des composants puis démarrage
  styles.css             styles globaux
  assets/fonts/          polices de l'interface et des noms de chaque style (licence SIL OFL)
  assets/app-icon/       icône de l'application : le dessin (app-icon.svg) et les images qui en sont tirées
  types/globals.d.ts     API de l'hôte (window.claude), facultative
  app/
    app.component.ts     composant racine, assemble la mise en page
    core/
      component.ts       ComponentDef + bootstrap() (le « mini-Angular »)
      state.ts           store global `appState` (carte courante, vue, sélection…)
      constants.ts
      utils/             dom, math, couleurs, calculs sur les cases (grid)
    models/              données et référentiels (terrains, lieux, chemins,
                         royaumes, cultures de noms, carte…)
    services/            logique métier (rendu du terrain, édition, historique,
                         routes, rivières, royaumes, stockage, export…)
      generators/        génération procédurale (voir docs/generation.md)
        world/  city/    les étapes du monde et de la ville
        climate.ts       biomes selon la température et l'humidité
      rivers/            les étapes des rivières automatiques
      scene/             le dessin de la carte et de ce que montrent les outils
      editing/           pinceau, gomme, formes, relief, choix d'un élément
    drawing/             fonctions de dessin Canvas (aquarelle, icônes,
                         textes, cartouche…)
      cartouche/         cartouche de titre et échelle graduée, selon le style
      compass/           roses des vents, trois par style
    components/          un dossier par composant d'interface
      header/  toolbar/  selection-bar/  fiche/
      map-canvas/        la carte : gestures/ (doigt posé, glissé, levé),
                         raccourcis clavier
      panel/             panneau d'options : tool-options/ (contenu par outil),
                         panel-actions/ (réactions aux boutons et curseurs)
      dialogs/           mes cartes, lieux, noms, catalogue, apparence, légende, fichier,
                         versions, impression…
      players-bar/       barre qui cadre la fenêtre des joueurs
      save-alert/        alerte quand le navigateur n'enregistre plus
    shared/              toast, écran et pastille de chargement
```

### Les composants

Chaque composant exporte un objet `ComponentDef` :

```ts
export const HeaderComponent: ComponentDef = {
  selector: 'app-header',   // balise remplacée dans le template parent
  template: `<header>…</header>`,
  styles: `…`,              // CSS propre au composant (facultatif)
  init() { /* branchement des événements */ },
};
```

`bootstrap([...])` dans `main.ts` insère les templates à la place des balises `<app-…>`, injecte les styles, puis appelle chaque `init()`. Pour ajouter un composant : créez son dossier, déclarez sa balise dans le template parent et ajoutez-le à la liste de `bootstrap`.

### Règles de code

Avant de modifier le code, lisez [CLAUDE.md](CLAUDE.md) : la charte choisie pour le projet (noms en anglais sans abréviation, fonctions de 40 lignes au plus, pas de `any`, test au pixel et revue avant chaque PR…).

### L'état de l'application

Tout l'état partagé passe par `appState` (`core/state.ts`, chaque champ y est expliqué) : `appState.currentMap` est la carte ouverte (`MapData`, voir `models/map.model.ts`), `appState.viewport` la vue (zoom, déplacement), `appState.selectedItem` la sélection. Les options de l'outil en cours sont dans `toolOptions` (`models/editor.model.ts`). Après une modification, appelez `requestMapRedraw()` (scene.service) pour redessiner.

### Où chercher quoi

| Pour…                                   | Regardez                                     |
|-----------------------------------------|----------------------------------------------|
| ajouter un terrain                      | `models/terrain.model.ts`                    |
| changer ce que propose l'étape Décoration d'un monde | `models/catalogue.model.ts` (`ornamentFamily`) |
| changer ce que propose une étape d'un plan de ville | `models/city-step.model.ts` |
| les rues, remparts, places, ponts, quartiers et bâtiments automatiques d'un plan de ville | `services/city-automation/` |
| modifier les pavages des places de ville | `drawing/pavings/` (un motif par fonction), `drawing/city-ground/city-pavings.ts` (contour lisse et bordure) |
| ajouter un type de lieu / icône         | `models/asset.model.ts`, `drawing/world-assets.ts`, `sea-assets.ts` (marin), `sea-waves/` (grandes vagues), `sea-monsters/` (monstres marins gravés ; leurs autres styles dans `sea-monsters/styles/`, choisis par `monster-styles.ts`), `land-monsters/` (monstres terrestres : une bête par fichier, outils de gravure dans `land-monsters/engraving/` ; leurs autres styles dans `land-monsters/renderings/` et `land-monsters/ink-wash/`, choisis par `land-monster-styles.ts` ; couleur choisie dans `land-monsters/beast-recoloring.ts`), `ship-assets.ts` et `ships/` (navires : un modèle par fichier, ceux des ports des villes choisis dans `ships/port-ships.ts`, pièces communes comme la coque, les voiles ou les étages à côté), `ports/` (les quatre ports : un fichier par sorte de pièce dans `pieces/`, place du navire dans `port-mooring.ts`), `plazas/` (fontaines, monuments, tilleuls et stands des places de ville ; la liste est dans `plaza-assets.ts`) ou `city-assets.ts` |
| modifier le relief des plans de ville (ombrage, falaise, ravin, escaliers) | `drawing/city-relief/`, `services/city-relief/`, `services/generators/city/city-relief.ts` |
| ajouter un type de tracé (canal, courant…) | `models/path.model.ts`, `drawing/paths.drawing.ts` |
| modifier les jardins des plans de ville | `drawing/city-gardens/` : `garden-regions.ts` (quel modèle pour quel jardin), `garden-parcels.ts`, `enclosed-garden.ts`, `flower-meadow.ts` (les trois modèles), `garden-plants.ts` (fleurs, haies) |
| modifier les brèches d'une muraille en ruine | `drawing/wall-breaches/` : `breach-designs.ts` (les quatre modèles), `broken-wall.ts`, `fallen-stones.ts`, `ruined-tower.ts`, `breach-timber.ts`, `breach-plants.ts` (leurs éléments) ; leur place est dans `services/generators/city/city-breaches.ts` |
| modifier les styles de muraille (neuf styles, avec leurs tours et leurs portes) | `drawing/wall-styles/` (un style par constante, dans `stone-designs.ts` et `wood-designs.ts`), `models/wall-style.model.ts` (noms) ; le dessin d'origine est dans `drawing/city-walls/` |
| modifier les maisons des plans de ville | `drawing/city-houses/` (modèles par style dans `models/`, matières des toits dans `roof-textures/`), `models/house-roof.model.ts` (toit selon le quartier) |
| modifier les châteaux des plans de ville (quinze modèles) | `drawing/city-castles/` (modèles dans `designs/`, murs, tours, douves… dans `pieces/`, couleurs par style dans `castle-looks.ts`), `models/castle.model.ts` (noms) |
| modifier les ponts des plans de ville (huit modèles) | `drawing/city-bridges/` (modèles dans `city-bridge-designs.ts` et `rundown-bridge-designs.ts`, longueur dans `bridge-layout.ts`, piles, planches, chaînes, usure… dans `pieces/`), `models/city-bridge.model.ts` (noms) |
| modifier les ponts de la carte du monde (onze ponts et quatre gués) | `drawing/world-bridges/` (modèles dans `stone-bridge-designs.ts`, `wood-bridge-designs.ts` et `ford-designs.ts`, arches, planches, tours… dans les autres fichiers), `models/bridge.model.ts` (noms), `services/bridge-choice.service.ts` (quel modèle à quel endroit) |
| modifier les tavernes, les forges, les granges, les moulins, les entrepôts, les grues, les tas de marchandises et les tentes des plans de ville | `drawing/trade-houses/` (modèles dans `designs/`, tables, foyers, foin, ailes, marchandises… dans `pieces/`, couleurs par style dans `trade-house-looks.ts` et `goods-looks.ts`, place de l'emblème dans `trade-house-image.ts`), `models/trade-house.model.ts` (noms) ; un modèle tient dans l'emprise de `services/generators/city/city-building-footprints.ts` |
| modifier les cimetières des plans de ville | `drawing/graveyards/` (les cinq modèles dans `graveyard-designs.ts`, tombes, stèles, murets, mausolée… dans `pieces/`, couleurs et stèles par style dans `graveyard-looks.ts`), `models/trade-house.model.ts` (noms) |
| modifier les puits, les fontaines, les statues et les étals des plans de ville | `drawing/street-furniture/` (modèles dans `designs/`, margelles, bassins, comptoirs, toiles… dans `pieces/`, personnages dans `statues/`, couleurs par style dans `furniture-looks.ts`), `models/street-furniture.model.ts` (noms) |
| modifier les églises et les temples des plans de ville | `drawing/sacred-buildings/` (modèles par style dans `models/`, morceaux et façon de les écrire dans `sacred-parts.ts` et `sacred-builders.ts`) ; un modèle tient dans l'emprise de `services/generators/city/city-building-footprints.ts` |
| modifier les arbres et les buissons des plans de ville | `drawing/city-plants/` (liste des modèles et leurs graines dans `plant-designs.ts`, choix du modèle dans `plant-image.ts`, couleurs dans `plant-palettes.ts` ; dessins dans `foliage/`, `conifers/` et `species/`) |
| modifier les îlots serrés des plans de ville | `drawing/city-blocks/` (les trois dessins), `services/generators/city/blocks/` (leur découpe), `models/city-block.model.ts` (noms) |
| modifier les sentes (petits chemins entre les maisons) | `drawing/footpaths/` (dessin), `services/generators/city/city-footpaths.ts` (tracé) |
| modifier les rues et les ruelles des plans de ville (cinq modèles de chacune) | `drawing/streets/` (un modèle par constante, dans `main-streets.ts` et `alleys.ts` ; images par carreaux dans `street-tiles.ts`), `models/street-kind.model.ts` (noms), `services/generators/city/city-street-kinds.ts` (modèle selon le lieu) ; le dessin d'origine est dans `drawing/paths.drawing.ts` |
| modifier les quais et les jetées (douze matières) | `drawing/quays/` (une matière par constante, dans `stone-quays.ts`, `rubble-quays.ts`, `plank-quays.ts` et `timber-quays.ts`), `models/quay.model.ts` (noms), `services/generators/city/city-quay-kinds.ts` (matière selon le lieu) |
| modifier le rendu aquarelle             | `drawing/watercolor.ts`, `services/terrain-render.service.ts` (ordre des étapes), `services/terrain-ground.ts` (couleur du sol), `services/terrain-shade.ts` (ombrage) |
| la fluidité des gestes (images gardées au lieu de tout redessiner) | `services/scene-snapshot.service.ts` (toute la carte, pour la déplacer et la zoomer), `services/water-layer.service.ts` (les rivières, pendant qu'on déplace un lieu ou étire une route), `services/view-image.ts`, `services/terrain-changes.ts` (la partie du terrain à repeindre quand on annule ou qu'on modifie une route) ; `requestMapRedraw` quand la carte change, `requestTerrainRedraw` quand le pinceau n'en repeint qu'une partie, `requestViewRedraw` quand seule la vue ou la sélection change |
| ce qui est repeint après une modification (la zone changée, au lieu de toute la carte) | `services/terrain-changes.ts` (quelle zone), `repaintTerrainSinceUndoStep` dans `services/history.service.ts` (à appeler à la fin d'une action) |
| le retour rapide sur une carte déjà ouverte (son terrain est gardé en image) | `services/kept-terrains.ts` |
| modifier les herbes des prairies | `drawing/grass/` (motifs, variantes figées, couleurs, placement) |
| modifier les marais (roselière, tourbière, marécage aux cyprès, mangrove) | `drawing/marshes/` : `marsh-water.ts` (forme de l'eau), `marsh-planting.ts` (quelles plantes, combien, où), `marsh-tones.ts` (couleurs), `marsh-rivers.ts` (raccord avec les rivières), `plants/` et `trees/` (dessins) ; `services/generators/world/world-marsh-sites.ts` (où ils naissent) et `world-marshes.ts` (leur sorte) |
| modifier la banquise (grandes plaques, crêpes, glace craquelée, crêtes et blocs, falaise) | `drawing/pack-ice/` : `ice-levels.ts` (taille des plaques, chenaux, épaisseur), `ice-ridges.ts` (où sont les blocs), `ice-blocks.ts` (leur dessin), `ice-details.ts` (congères, fissures, crevasses), `ice-tones.ts` (couleurs) ; `services/generators/world/world-pack-ice.ts` (où elle naît) |
| modifier les terres inconnues (parchemin vierge et ses cinq bords) | `drawing/unknown-lands/` : `parchment-tile.ts` (le papier), `parchment-edges.ts` (les bords), `cloud-models.ts` et `cloud-bank.ts` (nuages), `survey-lines.ts` (tracés du cartographe) ; `services/unknown-lands/` : ce qu'elles effacent (`unknown-lands-eraser.service.ts`) et leur image posée sur la carte (`unknown-lands-layer.service.ts`) ; `models/unknown-lands.model.ts` (noms) |
| modifier le brouillard à lever | `drawing/fog/` (les trois aspects et leurs couleurs), `services/fog/` (`fog-lifting.service.ts` pour lever, `fog-mask.ts` pour le bord, `fog-visibility.service.ts` pour le masquer), `components/map-canvas/gestures/fog-gesture.ts` |
| modifier le groupe de joueurs et son chemin | `drawing/party/` (pions, marques, signes d'étape et leurs couleurs), `services/party/` (`party-travel.service.ts` pour avancer et compter les jours), `components/map-canvas/gestures/party-gesture.ts` |
| la fenêtre des joueurs sur un second écran | `services/players-window/` (`players-view.ts` pour ce qu'ils voient, `players-window.service.ts` pour ouvrir et suivre la carte), `components/players-bar/` |
| le fichier à donner aux joueurs (ce qu'il garde, ce qu'il retire) | `services/players-file/` : `players-map.ts` (la recette, champ par champ), `fog-sight.ts` (ce que le brouillard laisse voir), `seen-cells.ts`, `seen-items.ts`, `seen-paths.ts`, `seen-party.ts` et `seen-relief.ts` ; un nouveau champ de carte n'y part que si on l'ajoute |
| modifier les dessins des lieux habités, du château et de la tour | `drawing/settlements/` : `cities/` (les villes dessinées une par une), `families/` (l'architecture des autres lieux), `layouts/` (leur disposition), `buildings/` (maisons, tours, murs…), `settlement-designs.ts` (choix du dessin) |
| modifier les grottes, les mines et les campements | `drawing/wild-places/` : `caves.ts`, `mines.ts`, `camps.ts` (les modèles), `rocks.ts`, `tents.ts`, `mine-gear.ts`, `camp-props.ts` (leurs éléments), `wild-place-looks.ts` (ce qui change d'un style à l'autre) ; `models/wild-place.model.ts` (noms) |
| modifier les temples et les ruines de la carte du monde | `drawing/ancient-places/` : `column-temple.ts`, `temples.ts`, `ruins.ts` (les modèles), `masonry.ts`, `temple-roofs.ts`, `temple-entrances.ts`, `idol-heads.ts` (leurs éléments), `ancient-place-looks.ts` (ce qui change d'un style à l'autre) ; `models/ancient-place.model.ts` (noms) |
| modifier les balises, les bouées et les arches rocheuses | `drawing/seamarks/` : `buoys.ts`, `arches.ts` (les modèles), `arch-rock.ts` (la roche percée), `surf.ts` (l'écume et les mouettes) ; `models/seamark.model.ts` (noms) |
| modifier les épaves, les tourbillons, les serpents de mer et les créatures des abysses | `drawing/sea-perils/` : `wrecks.ts`, `whirlpools.ts`, `serpents.ts`, `abyss-creatures.ts` (les modèles), `serpent-head.ts`, `limb.ts` (corps souples et tentacules), `peril-water.ts` (écume, débris), `soft-skin.ts` (taches fondues) ; `models/sea-peril.model.ts` (noms) |
| modifier les glaces et le grand large (icebergs, phoques, poissons, varech, volcans sous-marins, brume) | `drawing/open-sea/` : `icebergs.ts`, `drift-ice.ts`, `seal-scenes.ts`, `fish.ts`, `kelp.ts`, `undersea-volcanoes.ts`, `mist-banks.ts` (les modèles), `ice-shapes.ts` (la glace), `seals.ts` (les bêtes), `billows.ts` (fumée et brume) ; `models/open-sea.model.ts` (noms) |
| modifier les récifs et les écueils de la carte du monde (huit modèles, et le terrain « Récifs ») | `drawing/reefs/` : les modèles (`coral-reefs.ts`, `atoll.ts`, `rocky-reefs.ts`, `basalt-reef.ts`, `tidal-flats.ts`, `wreck-reef.ts`), les coraux vus d'en haut (`submerged-corals.ts`), l'eau et le voile qui les recouvre (`reef-water.ts`), ses couleurs par style (`reef-tones.ts`), les massifs du terrain (`coral-patches.ts`) ; `models/reef.model.ts` (noms) |
| modifier les postes-frontière (cinq modèles) | `drawing/border-posts/` : les modèles (`border-post-models.ts`), ce que chaque style y met (`border-post-looks.ts`) et les morceaux (`pieces/`) ; noms dans `models/border-post.model.ts` |
| modifier les blasons, les bannières et les emblèmes des lieux | `drawing/heraldry/` : `shields/` et `banners/` (un fichier par style, liste des modèles dans `shield-designs.ts` et `banner-designs.ts`), `emblems/` (animaux et figures à choisir, liste dans `emblem-designs.ts`), `signs/` (signe de chaque lieu), `tools/` (pinceau et couleurs), `coat-of-arms.ts` (taille et place sur la carte) ; `models/heraldry.model.ts` (qui porte quoi) |
| modifier les arbres des forêts, de la taïga et des jungles | `drawing/forest/` (placement), `drawing/forest/trees/` (arbres des forêts, un fichier par style) et `drawing/forest/trees/jungle/` (un fichier par arbre) |
| modifier la toundra (plantes, pierres, plaques de neige du sol) | `drawing/tundra/` (motifs, variantes, couleurs, placement), `services/tundra-ground.ts` (sol blanc ou vert) |
| modifier les champs de la carte du monde | `drawing/world-fields/` : couleurs par style (`field-tones.ts`), découpe des parcelles (`field-parcel-shapes.ts`), croisement avec les routes (`field-roads.ts`), dessin (`field-drawing.ts`) ; `services/decor-roads.ts` (largeur du passage) |
| modifier les collines, volcans, canyons, savanes et déserts | `drawing/biomes/` : les modèles (un fichier par biome), `biome-landmark-rules.ts` (combien en poser selon la taille de la zone), `services/biome-ground.ts` (couleur du sol) |
| modifier le dessin des routes et des sentiers du monde | `drawing/world-roads/` : couleurs par style (`road-tones.ts`), largeurs et formes (`ribbon-shape.ts`) ; sur les ponts, `drawing/world-bridges/bridge-road.ts` ; pointillés des cartes d'avant dans `drawing/road-marks.ts` |
| modifier la place que les arbres et les reliefs laissent aux routes du monde | `services/decor-roads.ts` (où passent les routes), `drawing/road-shift.ts` (jusqu'où un arbre se décale), `drawing/forest/roadside-trees.ts`, `BIOME_MODEL_SIZES` dans `drawing/biomes/biome-models.ts`, `HALF_WIDTHS` dans `drawing/forest/forest-decor.ts`, `drawing/mountains/mountain-roads.ts` |
| ce que remplit « Remplir une zone » | `services/bucket-fill.service.ts` ; ses limites sur un plan de ville dans `services/city-fill-zone.ts` et `services/city-wall-gaps.ts` |
| ce que fait un outil quand on touche la carte | `components/map-canvas/gestures/` (`start-gesture.ts` : une fonction par outil), `services/placement.service.ts` |
| les raccourcis clavier                  | `components/map-canvas/keyboard-shortcuts.ts` |
| le contenu du panneau d'options d'un outil | `components/panel/tool-options/`          |
| le catalogue (familles, recherche, favoris) | `models/catalogue.model.ts`, `services/catalogue/`, `components/dialogs/catalogue-dialog/`, `components/panel/catalogue-shelf.ts` |
| ce que fait un bouton ou un curseur du panneau | `components/panel/panel-actions/`      |
| une étape de la génération d'un monde, d'une ville ou des rivières | [docs/generation.md](docs/generation.md) |
| ajouter ou régler un style de carte     | `models/style.model.ts` (palettes, côtes, étiquettes), `core/render-style.ts` (rendu des formes) |
| la règle de voyage (vitesses, coûts du terrain) | `services/travel.service.ts`, `components/panel/measure-panel.ts` |
| un calcul sur toute la grille (distance à la case la plus proche, cases traversées par un tracé) | `core/utils/grid.util.ts` |
| les versions d'une carte                | `services/versions.service.ts`               |
| la version imprimable (PDF poster + index) | `services/print.service.ts`               |
| la légende de la carte (contenu, cadre selon le style) | `drawing/legend/`, `services/legend.service.ts` (réglages, rose des vents), `components/dialogs/legend-dialog/` |
| le climat et les biomes des mondes générés | `services/generators/climate.ts`          |
| annuler / rétablir                      | `services/history.service.ts`                |
| sauvegarde dans le navigateur           | `services/storage.service.ts` (quand enregistrer), `services/map-storage/` (base, reprise au démarrage, onglets, fermeture), `components/save-alert/` (alerte) |
| export et import .json                  | `services/export.service.ts`, `services/map-import.service.ts` |

## Vérifier qu'on n'a rien cassé

```bash
npm run test:rendu
```

Ce test génère 25 cartes (mondes dans chaque style et chaque forme de terres, villes de chaque forme avec chaque type d'eau) avec des graines fixes, une fois avec le code de `origin/main` et une fois avec le code actuel, puis compare les données et les pixels. Il doit dire « identique » partout pour une modification qui ne touche pas au rendu (rangement, renommage, découpage). Si des cartes changent, leurs images « avant » et « après » sont dans `tests/non-regression/ecarts/`.

Il se lance à la main avant de proposer une pull request. GitHub ne le lance pas, car il signale aussi les dessins changés exprès. La première fois en local, installez Chromium : `npx playwright install chromium`. Pour ajouter une carte au test, complétez `tests/non-regression/cas.js`.

```bash
npm run test:sauvegarde
```

Ce test ouvre l'application dans un navigateur et vérifie qu'aucune carte ne se perd : reprise de l'ancienne sauvegarde, fermeture rapide, deux onglets, navigateur plein, export et import. À lancer quand on touche à la sauvegarde ; il prend environ 30 secondes.

```bash
npm run test:hors-connexion
```

Ce test prépare le site publié et vérifie qu'il s'ouvre sans internet, qu'il peut s'installer, et qu'une nouvelle version se voit dès qu'on recharge la page. À lancer quand on touche à `scripts/` ou à `index.html` ; il prend environ 45 secondes.

```bash
npm run test:edition
```

Ce test vérifie des actions courantes dans un navigateur : annuler et rétablir, créer une carte de région, importer une carte avec ses versions, changer de style, choisir un lieu au doigt, garder secrètes les notes du MJ. À compléter quand on corrige un bug d'édition.

```bash
npm run test:cartes
```

Ce test génère et dessine les cartes de `tests/non-regression/cas.js` avec la version actuelle seule, et vérifie qu'aucune ne provoque d'erreur. Il ne compare pas les pixels.

**Sur GitHub**, `test:cartes`, `test:sauvegarde` et `test:edition` se lancent tout seuls sur chaque pull request, puis avant chaque mise en ligne (`.github/workflows/verifier.yml`, appelé par `pages.yml`). Si l'un d'eux échoue, le site n'est pas publié et la version précédente reste en ligne.

Pour publier quand même **sans les tests**, au choix :

- commencer le titre du commit de fusion par `[sans tests]` ;
- sur GitHub, ouvrir Actions → « Publier sur GitHub Pages » → « Run workflow », et cocher « Publier sans lancer les tests ».

### Conventions de nommage

- `MAJUSCULES` : catalogues et constantes (`WORLD_TERRAINS`, `CITY_ASSETS`, `PATH_LAYER`…).
- Préfixe `w` dans `drawing/` : pièces d'icône peintes dans le style courant (`wTree`, `wwall`, `wtower`…), toutes construites avec `fillShapeInMapStyle()`. Leur hasard vient de `iconRandom()`, réglé par `seedIconRandom(objet)` pour qu'une icône soit toujours dessinée pareil.
- Suffixe `Path` : fonctions qui tracent une forme sans la peindre (`circlePath`, `polyPath`…).
- Suffixe `Html` dans `components/panel/` : petits morceaux d'interface (`rangeHtml`, `swatchHtml`…).
- Les terrains sont enregistrés dans les cartes sous forme d'une lettre par case. Ces lettres font partie du format de sauvegarde et ne changent pas. Leur nom est dans `WORLD_TERRAINS` et `CITY_TERRAINS` (`models/terrain.model.ts`) :

| Monde | | | |
|---|---|---|---|
| `o` océan | `e` eaux côtières | `x` haute mer | `z` abysses |
| `l` lac | `r` récifs | `g` banquise en grandes plaques | `i` glaces dérivantes |
| `b` plage | `p` prairie | `c` champs | `s` savane |
| `u` toundra | `f` forêt | `t` taïga | `j` jungle |
| `h` collines | `m` montagnes | `a` pics enneigés | `v` volcan |
| `k` canyon | `d` désert | `n` neige | `w` roselière |
| `C` chênaie | `P` pinède | `B` boulaie | `E` peupleraie |
| `T` tourbière | `Y` marécage aux cyprès | `M` mangrove | `K` crêpes de glace |
| `Q` glace craquelée | `X` crêtes et blocs de glace | `F` falaise de glace | `I` terres inconnues |

Les quatre forêts d'une seule essence se peignent à la main et se comportent comme la forêt `f` : le générateur ne pose que la forêt mélangée.

Les quatre marais (`w`, `T`, `Y`, `M`) se comportent de la même façon pour les rivières, les routes et les royaumes. Le générateur les pose au bas des grands fleuves, et choisit leur sorte : mangrove sur les côtes chaudes, marécage aux cyprès à l'intérieur des pays chauds, tourbière au frais loin des rivières, roselière ailleurs. Leurs chenaux s'ouvrent dans la rivière qui les traverse.

Les cinq banquises (`g`, `K`, `Q`, `X`, `F`) sont de l'eau gelée : on peut y marcher, et la toundra blanchit à côté. Le générateur en pose sur les mers du nord d'un monde sur deux, et change de sorte d'une banquise à l'autre.

Les terres inconnues (`I`) se peignent seulement à la main : le générateur n'en pose jamais, et n'y met rien.

Ville : `g` herbe, `d` terre battue, `c` pavés, `q` dalles, `e` eau, `s` sable, `f` champs, `k` jardin, `r` roche. Les neuf sols de place : `D` grandes dalles, `V` pavés en éventail, `H` briques en chevrons, `L` damier de losanges, `R` rosace, `G` galets, `T` terre damée, `S` terre sèche, `M` terre de marché.

## Hors connexion

Seul le site publié s'ouvre sans internet : en local, rien n'est gardé, pour toujours voir son dernier code. À la première visite, un *service worker* (`scripts/offline/service-worker.js`) garde tous les fichiers du site dans le navigateur. Ensuite :

- la page est toujours demandée au site d'abord, donc **recharger montre la dernière version publiée** ;
- si le site ne répond pas en 4 secondes, ou est en panne, la version gardée s'ouvre ;
- le code et les styles ont leur version dans leur adresse (`main.js?v=…`), ajoutée par `scripts/offline/build-offline.mjs` : l'ancien et le nouveau code ne se mélangent pas.

L'application ne doit donc rien charger d'un autre site. Un nouveau fichier de `src/assets/` est gardé sans rien faire de plus.

## Thèmes de carte

Chaque style a sa fiche (intention, palette, éléments, fichiers à modifier) dans [`docs/themes/`](docs/themes/README.md).

## Données

Chaque carte est enregistrée à part dans la base IndexedDB `cartographe` du navigateur, 0,9 seconde après la dernière modification, et seulement si elle a changé.

- **Échec** : si le navigateur refuse d'enregistrer (plus de place, par exemple), une alerte reste affichée, avec un bouton pour tout exporter.
- **Plusieurs onglets** : un onglet reçoit les cartes enregistrées par les autres. Si la même carte est modifiée des deux côtés en même temps, les deux versions sont gardées, l'une avec « (autre onglet) » dans son nom.
- **Fermeture rapide** : ce qui n'est pas encore enregistré est mis dans le `localStorage` (clés `cartographe.maps.v1.unsaved.…`), puis repris au démarrage suivant.
- **Cartes d'exemple** : à la première visite, seul un monde est créé. La ville d'exemple est une ligne de « Mes cartes », générée quand on l'ouvre pour que le site s'affiche plus vite (`services/sample-maps.service.ts`, clé `cartographe.maps.v1.sampleCity`).
- **Ancienne sauvegarde** : avant, toutes les cartes étaient dans un seul texte du `localStorage` (clé `cartographe.maps.v1`). Elles sont reprises au premier démarrage, et ce texte n'est jamais effacé.

Effacer les données du navigateur efface les cartes : utilisez *Fichier → Exporter toutes mes cartes (.json)* pour en garder une copie ou changer d'ordinateur.
