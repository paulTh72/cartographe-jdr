# Thèmes de carte

Chaque thème (« style » dans l'app) a sa fiche : intention, références visuelles, palette, éléments, et où agir dans le code. Ces fiches servent de cahier des charges pour faire évoluer un thème sans perdre sa cohérence.

| Fiche | Identifiant | En une phrase |
|---|---|---|
| [Aquarelle](aquarelle.md) | `aquarelle` | Le style d'origine : lavis doux, encre légère, couleurs naturelles. |
| [Brigandine](brigandine.md) | `brigandine` | Carte de campagne en noir et blanc, d'après la carte de Thalios. |
| [DnD · encre](dnd-encre.md) | `dnd_encre` | Carte de manuel du joueur : encre noire sur parchemin, mer gravée, papier blanc en option. |
| [DnD · peint](dnd-peint.md) | `dnd_atlas` | Carte de campagne peinte : ocre, brun-rouge, turquoise. |
| [Carte de pirate](pirate.md) | `pirate` | Vieux parchemin jauni, une seule encre brune, lignes d'eau, pointillés rouges. |

## Comment un thème est construit

Un thème est un objet `MapStyle` dans `src/app/models/style.model.ts`. Le style de la carte ouverte est chargé dans `activeMapStyle.current` (`src/app/core/render-style.ts`), que toutes les fonctions de dessin lisent.

| Réglage | Rôle | Lu par |
|---|---|---|
| `icon` | Manière de peindre chaque forme : `wash` (lavis), `ink` (encre), `cel` (aplat contouré), `paint` (modelé) | `fillShapeInMapStyle()` et `wline()` dans `drawing/watercolor.ts` |
| `world`, `city` | Couleur de chaque terrain (par lettre, voir `models/terrain.model.ts`) | `services/terrain-render.service.ts`, `drawing/terrain-decor.ts` |
| `coast` | Trait de côte : liseré, trait, lignes d'eau parallèles (`ripples`, ou `optionalRipples` si la carte les demande par `lay.waterLines`), mer gravée (`engravedSea`) | `paintCoast()` dans `drawing/coast/coast-painter.ts` ; les côtes lissées viennent de `services/contour.service.ts` |
| `realm` | Opacité du lavis des royaumes `[intérieur, bord]` sur 255 ; une carte peut choisir la sienne (`lay.realmOpacity`) | `paintRealmTint()` |
| `realmEdgeInk` | Une seule encre pour le bord de tous les royaumes, et pour leurs noms | `paintRealmTint()`, `drawing/name-colors.ts` |
| `shade` | Force de l'ombrage du relief (0 à 1) | `renderRegion()` |
| `label` | Couleur, halo et plaque des noms de lieux | `drawLabel()` dans `drawing/text.drawing.ts` |
| `lettering` | Écriture des noms par défaut : identifiant d'une écriture de `models/lettering.model.ts` (polices des lieux, capitales, titres et écritures à la plume). Une carte peut en choisir une autre dans la fenêtre *Apparence*, onglet *Écriture*. Les polices sont livrées dans `src/assets/fonts/` et chargées par `core/map-fonts.ts` | `fontFor()` et `drawLabel()` dans `drawing/text.drawing.ts` |
| `nameColors` | Couleur des noms selon ce qu'ils désignent (mers et fleuves, forêts, montagnes, royaume, lieux d'intérêt) : `BOLD_NAME_COLORS` (franches), `SUBTLE_NAME_COLORS` (discrètes) ou `BROWN_INK_NAME_COLORS` (tout en brun), dans `models/name-colors.model.ts`. Les villes gardent l'encre du style, un nom recoloré à la main garde sa couleur | `drawLabel()`, `drawText()`, via `drawing/name-colors.ts` |
| `meadow` | Prairies en dégradé sec → verdoyant (près de l'eau et des forêts) | `services/terrain-ground.ts`, `drawing/meadow/` |
| `decor` | Décor des prairies et des plages propre au thème (`dnd` seulement) | `drawWorldCellDecor()` dans `drawing/terrain-decor.ts`, puis `dnd-decor.ts` |
| `paintedWash` | Relief peint au lavis par flaques, au lieu de l'ombrage flou | `drawing/painted-wash/`, `renderRegion()` |
| `riverWater` | Eau des rivières, de la couleur de la mer au bord de la côte | `drawing/rivers/river-water.ts` |
| `outlinesDistricts` | Quartiers de ville cernés d'un trait de couleur, au lieu d'être teintés | `drawing/city-ground/city-district-wash.ts` |
| `mono` | Tout en niveaux de gris (écran, aperçus et exports) | `drawing/style-filter.ts` |
| `offersWhitePaper` | Propose l'option « papier blanc » de la carte (`lay.whitePaper`) : encre noire, sans couleur | `drawing/style-filter.ts` |
| `textLight` | Titres en blanc cerné de noir, écritures à la plume en noir | `drawText()` |
| `dottedBorders` | Frontières en pointillés blancs, automatiques si aucune n'est tracée | `paths.drawing.ts`, `autoBorders()` |
| `borderMark` | Frontières à l'encre : points, ou tirets à hachures ; automatiques si aucune n'est tracée | `drawing/border-marks.ts` |
| `accent` | Couleur des routes et trajets maritimes | `drawPath()` |
| `vignette` | Bords roussis | `vignette()` |
| `ships`, `grain` | Navires décoratifs, grain de papier | `drawing/brigandine-extras.drawing.ts` |

Le choix d'un thème peut aussi régler la mise en page (cadre, cartouche) : voir `setStyle()` dans `services/style.service.ts`.

## Ajouter un thème

1. Ajoutez une entrée dans `STYLES` et son identifiant dans `STYLE_IDS` (`models/style.model.ts`).
2. Choisissez un mode d'icône existant ; n'en créez un nouveau que si aucun ne convient (`fillShapeInMapStyle()` doit alors consommer deux tirages `iconRandom()` pour garder les variations identiques d'un thème à l'autre).
3. Si le terrain a besoin de ses propres dessins, dessinez-les dans le dossier du terrain (`drawing/mountains/`, `drawing/forest/trees/`, `drawing/world-fields/`…), où chaque style a déjà son fichier ou ses couleurs. Pour les prairies et les plages, créez `drawing/<theme>-decor.ts` sur le modèle de `dnd-decor.ts` et branchez-le dans `drawWorldCellDecor()`.
4. Le sélecteur (`components/dialogs/style-dialog`) dessine un aperçu avec les fonctions de la carte (`drawWorldCellDecor()`, `drawPath()`, icône de ville) : il suit le thème sans retouche.
5. Écrivez sa fiche ici, sur le modèle des autres.
