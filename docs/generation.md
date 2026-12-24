# Comment les cartes sont générées

Cette page explique, étape par étape, ce que fait l'application quand elle génère un monde, une ville
ou des rivières. Chaque étape est une fonction qui porte son nom : on lit la recette ici, puis on ouvre
la fonction qui nous intéresse.

Toutes les générations suivent la même organisation (voir la [charte](../CLAUDE.md), section 2) :

- une fonction courte, le **chef d'orchestre**, appelle les étapes dans l'ordre ;
- les étapes sont rangées dans un dossier, un fichier par famille d'étapes ;
- elles se passent un **objet de contexte** typé et documenté (`WorldGen`, `CityGen`, `RiverGen`) :
  chacune y lit ce dont elle a besoin et y ajoute ce qu'elle a construit.

**L'ordre des étapes compte.** Chaque étape tire des nombres au hasard, à la suite. Une même graine donne
toujours la même carte, et le test `npm run test:rendu` le vérifie au pixel près. Ajouter, retirer ou
déplacer un tirage change toutes les cartes générées : une PR qui le fait le dit et montre des images
du résultat (pas d'image « avant »).

## Un monde

Chef d'orchestre : `genWorld` dans `services/generators/world-generator.service.ts`.
Étapes : dossier `services/generators/world/`. Contexte : `WorldGen` (`world-context.ts`).

| # | Étape | Fichier | Ce qu'elle fait |
|---|---|---|---|
| 1 | `raiseLand` | `world-terrain.ts` | Le relief : un bruit fractal, abaissé là où la forme des terres veut de la mer (voir plus bas). Selon l'altitude, chaque case devient océan, eaux côtières, plage ou terre. |
| 1 bis | `shapeCoastElevation`, `sinkSingleCellIslets` | `world-coast.ts` | La côte à plusieurs échelles : près du niveau de la mer, un second bruit creuse de grandes baies et avance des caps. La côte alterne des passages calmes (plage large, côte lisse) et des passages déchiquetés (criques, pointes rocheuses, îlots, pas de plage). Un îlot d'une seule case retourne à la mer. Au dessin (`contour.service.ts`, pour toutes les cartes, aussi celles peintes à la main), le trait de côte est presque lisse le long d'une plage, plus découpé au pied du relief, et ailleurs tantôt calme, tantôt découpé. |
| 2 | `fillInlandWaters` | `world-terrain.ts` | Les flaques enclavées deviennent de la terre, les mares plus grandes des lacs. Sinon, les rivières les prendraient pour la mer. |
| 3 | `nameKingdom` | `world-generator.service.ts` | Le nom du royaume, qui devient aussi le nom de la carte. Dans un monde sans royaume (« Aucun royaume » dans la fenêtre « Nouvelle carte »), il ne nomme que les terres : une grande île s'appelle « Île de… ». |
| 4 | `applyFirstClimate` | `world-terrain.ts` | Premiers biomes (forêt, désert, neige…) selon la température (latitude et altitude) et l'humidité (`generators/climate.ts`). |
| 5 | `listLandCells` | `world-places.ts` | Les cases de terre où l'on peut poser un lieu, loin du bord, dans un ordre tiré au hasard. |
| 6 | `placeCapital` | `world-places.ts` | La capitale, près du centre, à l'intérieur des terres. |
| 7 | `placeTownsAndVillages` | `world-places.ts` | Les villes (avec un navire si elles sont au bord de l'eau), puis les villages, espacés. |
| 8 | `placeLandmarks` | `world-places.ts` | Château, ruines, tour, antre, temple et campement, chacun sur son terrain. |
| 9 | `writeKingdomName` | `world-labels.ts` | Le nom du royaume en grand, au-dessus du centre des terres (entre des continents : de celui de la capitale). Étape sautée dans un monde sans royaume. |
| 10 | `writeSeaName` | `world-water-names.ts` | Le nom de la mer, au point d'eau le plus loin de toute terre (il passe au large à l'étape 18). |
| 11 | `writeMountainRangeName` | `world-labels.ts` | Le nom d'une chaîne de montagnes. |
| 12 | `writeForestName` | `world-labels.ts` | Le nom d'une forêt, au cœur d'un bois. |
| 13 | `addCompassRose` | `world-labels.ts` | La rose des vents, en bas à droite. |
| 14 | `addRiversAndRoads` | `world-finishing.ts` | Les rivières automatiques (voir plus bas), les vallées qu'elles creusent, les biomes définitifs, puis les routes automatiques entre les lieux. |
| 15 | `addSeaDepths` | `world-finishing.ts` | Les fonds marins : haute mer et abysses au large. |
| 16 | `addSeaWaves` | `world-waves.ts` | Quelques grandes vagues au large, loin des côtes, du bord et des autres éléments. Une seule famille par carte (gravées ou peintes), comme un même dessinateur ; on peut en poser d'autres à la main. |
| 17 | `addSeaMonsters` | `world-monsters.ts` | Sur les cartes aux vagues gravées seulement : deux ou trois monstres marins gravés d'espèces différentes, au grand large, loin des côtes, du bord et des autres éléments. |
| 18 | `writeWaterNames` | `world-water-names.ts` | Les noms de l'eau : le nom de la mer passe au milieu du large (ni collé à la côte, ni dans un coin) ; une seconde mer s'il reste une grande étendue loin de la première ; jusqu'à deux détroits (passage étroit entre deux terres plus grandes qu'un îlot, nom le long du chenal) et deux golfes ou baies (eau que la terre ferme presque tout autour), en lettres espacées. Un nom n'est écrit que s'il tient tout entier sur l'eau. Ses tirages viennent après tous les autres : le reste de la carte ne change pas. |
| 19 | `sowFarmland` | `world-farmland.ts` | La campagne qui nourrit les villes. Chaque lieu habité cultive des champs (case « Champs cultivés ») selon son rang, peu pour un hameau, beaucoup pour une capitale. Les champs gagnent de proche en proche depuis le lieu, d'abord le long des rivières et des routes, ensuite sur la prairie, puis sur les collines, la savane, le marais drainé, la forêt, la taïga ou la jungle défrichées et la toundra. Ils s'arrêtent au pied des montagnes (une bande sans champ, plus large derrière elles), à l'eau et au marais des embouchures. Environ un lieu sur dix ne cultive rien : le lieu voisin le plus proche cultive davantage pour lui, ce qui montre qu'il en dépend. Chaque lieu qui cultive assez a un moulin : à eau sur une rivière qui traverse ses champs, à vent sinon (`world-mills.ts`). Des fermes sans nom sont semées au bord des champs, loin des routes et des autres lieux. Seuls les moulins et les fermes tirent au hasard (leur dessin) ; la forme des champs suit un bruit fixé par la graine. Leur dessin (`drawing/world-fields/`) les découpe en parcelles et les coupe le long des routes et des chemins, qui passent ainsi entre deux champs. |
| 20 | `settleMarshes` | `world-marshes.ts`, `world-marsh-sites.ts` | Les marais. Les bandes étroites que le climat pose le long des berges sont asséchées ; à la place, des plaines inondées naissent au bas de trois grands fleuves au plus (de plus en plus larges vers la mer) et à un confluent ou une entrée de lac, et une tourbière dans un creux libre du nord. Puis chaque marais prend sa sorte : mangrove sur les côtes chaudes, marécage aux cyprès à l'intérieur des pays chauds, tourbière au frais loin des rivières, roselière ailleurs. Ils évitent les champs, les lieux et les reliefs. Sans tirage au hasard. |
| 21 | `spreadNamesApart` | `services/label-spacing.service.ts` | Les noms écrits (royaume, mers, golfes, détroits, montagnes, forêt, fleuves) s'écartent des icônes, de la place des noms de lieux et des autres noms, du plus petit pas possible, de préférence le long de leur axe. Sans tirage au hasard. |
| 22 | `spreadPackIce` | `world-pack-ice.ts` | La banquise. Un monde sur deux a de la glace sur ses mers du nord, depuis le bord de la carte jusqu'à une limite qui ondule. Elle s'arrête devant les vagues, les navires, les noms écrits et les routes maritimes, et ne gèle ni les lacs ni les récifs. Chaque banquise d'un seul tenant prend une des cinq sortes. Sans tirage au hasard : le reste du monde ne change pas. |

**La forme des terres** (champ `landform`, fichier `world-landforms.ts`) se choisit dans la fenêtre « Nouvelle carte ».
Elle ne change que l'altitude de départ : toutes les étapes suivantes sont les mêmes. Elle ne dépend que de la graine
du relief, sans tirage au hasard en plus.

| Forme | Valeur | Comment |
|---|---|---|
| Grande île | `ile` (par défaut) | Le relief s'abaisse en s'éloignant du centre de la carte. |
| Îlots | `ilots` | Un bruit plus fin, dont seuls les sommets sortent de l'eau. |
| Continents | `continents` | Fichier `world-continents.ts` : deux ou trois emplacements de tailles différentes, retournés d'une carte à l'autre. Chaque continent est fait d'un cœur et de plusieurs avancées, tordus par un bruit : cela donne des péninsules et des golfes. L'océan se creuse entre deux continents. |
| Région | `region` | Des terres jusqu'aux bords, sauf du côté de la mer, dont la direction et la distance changent d'une carte à l'autre. Il y a toujours une mer : les rivières s'y jettent. |

**La quantité de montagnes** (`models/mountain-amount.model.ts`, de 1 à 10, 4 au départ) se choisit dans la fenêtre
« Nouvelle carte » : rares, quelques-unes, beaucoup ou partout. Elle décale les seuils d'altitude du relief dans
`generators/climate.ts`, sans tirage au hasard en plus. Le curseur « Montagnes » de l'étape Relief prend la même valeur,
et sert ensuite à « Remplir le relief ».

Les distances sont réglées pour des cases de 16 pixels. Le champ `scale` du contexte (2 pour des cases
de 8 pixels) les adapte à la taille des cases du monde.

## Une ville

Chef d'orchestre : `genCity` dans `services/generators/city-generator.service.ts`.
Étapes : dossier `services/generators/city/`. Contexte : `CityGen` (`city-context.ts`).

| # | Étape | Fichier | Ce qu'elle fait |
|---|---|---|---|
| 1 | `chooseCityBasics` | `city-context.ts`, `city-layouts.ts` | Réglages du type de lieu (voir plus bas), eau (rivière, mer, lac ou aucune) et forme, choisies ou tirées. La forme est ronde, ou un des plans de la ville organique : la tache autour de la place, la ville-rue étirée le long de la grande route, la ville des deux rives, le croissant autour d'une baie ou d'un lac, ou la ville qui a débordé de sa vieille muraille. « Forme au hasard » tire un plan qui va avec l'eau. Un plan choisi qui demande une eau la prend si l'eau est au hasard. |
| 1 bis | `prepareTurn` | `city-orientation.ts` | Plan créé depuis la carte du monde : agrandit la carte de travail pour pouvoir tourner le plan vers l'eau à la fin. |
| 2 | `startCityMap` | `city-context.ts`, `city-main-plaza.ts` | La carte vide, le nom de la ville et la grande place du marché : petite, ordinaire, vaste ou immense selon le tirage, sans dépasser une part du rayon de la ville, avec un pavage tiré au hasard (ville organique : un peu décalée du centre, coins rognés). |
| 3 | `layOutWater` | `city-water.ts` | Le tracé de la rivière, du bord de mer ou du lac, et la distance au rivage. Deux rives : la rivière passe près du centre. Croissant : la côte se creuse en baie devant la ville, ou le lac est plus près et plus petit. |
| 4 | `chooseMainAxes` | `city-streets.ts` | Les directions des grandes rues qui partent du centre (l'une descend toujours vers la mer ou le lac). Ville-rue : les deux premières forment la grande route, le long de l'eau s'il y en a. Deux rives : l'une passe toujours la rivière. |
| 4 bis | `chooseSides` | `city-layouts.ts` | Les côtés de la ville : le château loin de l'eau (au bout de la grande route dans une ville-rue), le temple ailleurs, et la direction de chaque quartier. Les quartiers, leurs noms et le sommet de la colline suivent ces côtés. Ville-rue : les commerces bordent la grande route. Deux rives : le port et les commerces bordent la rivière. Ville débordée : la vieille ville est le quartier du centre. |
| 5 | `addPond` | `city-water.ts` | Ville organique : parfois un étang bordé de roseaux entre deux grandes rues. |
| 5 bis | `chooseRelief` | `city-relief.ts` | Le relief sous la ville (champ `cityRelief` de la carte) : choisi dans la fenêtre « Nouvelle carte » (option *Terrain*), dit par la carte du monde (collines ou montagnes autour du lieu), ou au hasard : une ville sur trois reste plate, les autres sont sur une colline (sommet du côté du château), une pente (qui descend vers l'eau), coupées par une falaise (ville haute et ville basse, jamais avec une rivière) ou bordées d'un ravin. |
| 6 | `shapeOutline` | `city-streets.ts` | Le contour : rayon du rempart et des faubourgs selon la direction, étiré selon le plan (le long de la route, de la rivière ou de la côte). Deux rives : le rempart passe la rivière, avec une tour sur chaque berge. |
| 6 bis | `chooseWallState` | `city-wall-variety.ts` | L'état de l'enceinte : une capitale l'a toujours entière, une grande ville 9 fois sur 10 (sinon en ruine). Pour les autres, environ 1 sur 3 n'a pas de muraille, environ 1 sur 4 l'a en ruine (1 à 3 brèches), les autres l'ont entière. Une petite ville qui a débordé garde seulement sa vieille muraille au milieu ; une grande ville ou une capitale débordée a aussi une enceinte autour de la ville neuve. |
| 7 | `buildRamparts` | `city-streets.ts` | Le rempart autour de la ville. |
| 7 bis | `traceRavine` | `city-ravine.ts` | Ville bordée d'un ravin : le ravin longe le rempart d'un seul côté, à l'opposé de l'eau ; il part du bord de la carte et se referme en pointe. |
| 8 | `traceStreets` | `city-streets.ts`, `city-street-network.ts` | Ville organique : grandes routes sinueuses en fourches, puis rues secondaires qui poussent en branches et se raccordent entre elles. Ville ronde : grandes rues droites, rue circulaire et ruelles. |
| 8 bis | `cutStreetsAtCliff` | `city-cliff-streets.ts` | Ville à falaise : les rues s'arrêtent en haut et au pied de la paroi, un escalier les relie (dessiné de lui-même, voir plus bas). Les grandes rues passent toujours ; une autre rue ne descend que s'il n'y a pas déjà un escalier tout près, sinon elle s'arrête avant la paroi. |
| 8 ter | `buildOldWall` | `city-old-wall.ts` | Ville qui a débordé (avec un rempart de pierre) : la vieille enceinte au milieu de la ville, ouverte là où passent les rues, une petite tour de chaque côté de ses anciennes portes. Les ruelles s'arrêtent contre le vieux mur. |
| 9 | `definePlacementRules` | `city-buildings.ts` | Les règles de pose : où un bâtiment trouve une place libre (d'après la vraie forme de son dessin, rectangles tournés de `city-building-footprints.ts` : aucun toit sur un autre ni sur une rue), et à quel quartier appartient un point. |
| 9 bis | `addSquares` | `city-squares.ts`, `city-square-pavings.ts`, `city-square-streets.ts` | Parvis de l'église, autres grandes places et petites places de quartier, aux carrefours ou le long des rues, chacune avec sa taille, sa forme, son sol et son aménagement (`city-plaza.ts`) : une pièce au milieu (fontaine, obélisque, kiosque, tilleul, halle…), des stands de marché en rangées ou des arbres et des jardins. Un sol ou une pièce du milieu ne revient que quand ceux qui conviennent ont tous servi. Les rues s'arrêtent ensuite au bord de toutes les places. |
| 10 | `placeLandmarks` | `city-buildings.ts` | Les monuments : l'aménagement de la grande place (comme les autres places), église, château et temple. |
| 11 | `placeGatesAndTowers` | `city-buildings.ts` | Les portes là où les grandes rues franchissent l'enceinte, et les tours : de pierre pour le rempart, tours de guet et portes en bois pour la palissade. |
| 11 bis | `breakWalls` | `city-wall-variety.ts` | L'enceinte s'ouvre aux brèches d'une palissade en ruine (jamais près d'une porte) et, sauf pour une grande ville ou une capitale, au bord de l'eau. Murs, tours et portes y sont ôtés, une tour ferme chaque bout. |
| 11 ter | `openWallAlongRavine` | `city-ravine.ts` | Le long du ravin, pas de muraille : le rempart (ou la palissade) s'ouvre, ses tours et portes y sont ôtées, une tour ferme chaque bout du mur. Un mur déjà ouvert au bord de l'eau ou en ruine garde ses autres ouvertures. |
| 11 quater | `openBreaches` | `city-breaches.ts` | Les brèches d'un rempart de pierre en ruine : chacune se pose sur le bout de mur presque droit le plus proche de sa direction, loin des portes et des monuments. Le mur y est coupé net, les tours voisines tombent, et un des quatre modèles de brèche (`drawing/wall-breaches/`) dessine les bouts cassés. Deux brèches de suite n'ont pas le même modèle. |
| 11 quinquies | `thinPondPlants` | `city-pond-plants.ts` | Les plantes de l'étang : celles qu'une muraille recouvrirait sont ôtées, et les quenouilles trop serrées sont éclaircies (sans tirage). |
| 12 | `addBridges` | `city-harbor.ts` | Les ponts là où les rues franchissent la rivière. |
| 13 | `buildHarbor` | `city-harbor.ts`, `city-piers.ts`, `city-vessels.ts` | Le port : quai, pontons droits, en T, en L ou coudés, navires à quai le long des pontons (cogue, caravelle, caraque), barques serrées au pied des pontons, grue sur le quai d'un grand port, entrepôts (petit port fluvial, port lacustre ou grand port de mer). Un bateau n'est posé que s'il est tout entier dans l'eau et ne touche ni ponton, ni quai, ni pont, ni autre bateau. |
| 14 | `addBoatsAndCrates` | `city-harbor.ts` | Les barques au mouillage, toutes tournées dans le même vent, les barques échouées sur la plage (mer), les barques sur la rivière, et les caisses de marchandises près de l'eau. |
| 15 | `placeMill` | `city-outskirts.ts` | Un moulin hors les murs, du côté opposé à l'eau. |
| 16 | `buildFabric` | `city-houses.ts`, `city-footpaths.ts`, `footpath-distances.ts`, `blocks/` | Le bâti, choisi dans la fenêtre « Nouvelle carte ». Maisons séparées : d'abord les sentes (tracé `sente`), petits chemins de terre tracés tant qu'un terrain dans les murs est à plus de 27 unités d'un chemin, du point le plus éloigné vers le chemin le plus proche et, le plus souvent, jusqu'à un autre de l'autre côté ; elles ont la marque des maisons, et sont refaites ou effacées avec elles. Puis maisons, tavernes, forges et demeures le long des rues et des sentes (en long, sinon pignon sur rue), puis maisons pour remplir les îlots. Îlots serrés (toits, gravés ou à cour) : voir plus bas. |
| 17 | `buildFaubourgs` | `city-outskirts.ts` | Les faubourgs hors les murs : masures devant les portes, le long des routes, desservies par des sentes de terre (`city-footpaths.ts`). Hors des murs, seules les grandes routes sont en pierre. |
| 18 | `addFieldsAndTrees` | `city-outskirts.ts` | Champs, jardins et granges autour de la ville, et les arbres. |
| 18 bis | `finishRelief` | `city-relief.ts`, `city-cliff-streets.ts`, `city-ravine.ts` | La fin du relief : chemins des faubourgs coupés à la falaise, ponts sur le ravin là où passent les rues et les routes (les ruelles qui le coupent disparaissent), plus rien sur la paroi ni dans le ravin, et quelques escaliers sans chemin le long de la falaise, dans la ville, loin des murs. |
| 19 | `paintDistricts` | `city-finishing.ts` | Les quartiers (noble, marchand, artisans…) à l'intérieur du rempart. |
| 20 | `addLabels` | `city-finishing.ts` | Les noms : la ville, ses quartiers, ses faubourgs et le marché. |
| 20 bis | `markGeneratedParts`, `rememberGroundAndCenter` | `city-automatic-marks.ts` | Sans tirage : marque ce qui vient du générateur (champ `auto`), et retient à la toute fin le sol sous l'eau, les places, les faubourgs et les champs, et le centre de la ville, pour que les boutons automatiques puissent les remplacer. `rememberGeneratedDecor` (`pirate-city-decor.service.ts`) retient de même le dessin des murs, du port, des rues et des places, que le style Pirate remplace par du bois et de la terre. |
| 21 | `maybeMirror` | `city-finishing.ts` | Une fois sur deux, le plan est retourné de gauche à droite : l'eau n'est pas toujours à l'est. |
| 21 bis | `turnTowardWater` | `city-orientation.ts` | À la place de l'étape 21 pour un plan créé depuis la carte du monde : le plan tourne pour que la mer, le lac ou la rivière soient dans la même direction que sur le monde, puis il est découpé à la taille de la carte. |
| 21 ter | `assignTrades` | `city-trades.ts` | Les métiers, après tout ce qui place quelque chose (leurs tirages ne déplacent aucune maison) : logo sur les tavernes et forges, puis des commerces selon la taille du lieu (une taverne au hameau, forgeron, magasin et boulangerie au village… jusqu'à l'orfèvre, le changeur et le mage de la capitale). Chacun prend la maison la mieux placée : quartier qui aime ce métier, près du marché (écurie et auberge près des portes, poissonnier au bord de l'eau), loin d'un commerce du même métier. Auberges et tavernes ont un nom, jamais deux fois le même dans une ville. |
| 21 quater | `chooseQuayKind` | `city-quay-kinds.ts` | La matière du port, tirée après tout ce qui place quelque chose : une seule pour le quai et ses jetées, en bois dans un hameau ou un village, surtout en pierre dans une ville, une grande ville ou une capitale. Le quai est tourné pour que sa bordure soit du côté de l'eau, et les jetées partent de son bord. |
| 21 quinquies | `chooseStreetKinds` | `city-street-kinds.ts` | Le modèle des rues et celui des ruelles, les deux derniers tirages de la ville (ils ne déplacent rien) : les mêmes dans toute la ville, rondins, galets, terre ou gravier dans les petits lieux, dalles, pavés ou briques dans les grands. |
| 22 | `spreadNamesApart` | `services/label-spacing.service.ts` | Les noms des quartiers, des faubourgs et du marché s'écartent des lieux nommés, de leurs noms et des autres noms, comme sur le monde. |

Les **îlots serrés** (`city/blocks/`) remplacent les maisons séparées. `block-ground.ts` quadrille la ville et garde les
cases libres : dans les murs ou au bord d'une grande route, hors de l'eau, des places, des rues et des monuments.
`block-cutting.ts` coupe chaque morceau entre les rues en deux par une ruelle, puis chaque moitié, jusqu'à la taille d'un
îlot. `block-outline.ts` trace le contour de chacun, et `city-blocks.ts` les pose : un îlot est un élément `ilot`, avec son
contour (`outline`) et sa façon d'être dessiné (`blockKind`), qu'on déplace ou qu'on efface comme une maison. Une ville peu
peuplée laisse des îlots vides, une ville très peuplée en a de plus petits. Le tirage « bâti au hasard » n'a lieu que si on le
demande : une ville en maisons séparées garde ses tirages d'avant. Dessins : `drawing/city-blocks/`.
La couleur des toits se choisit après coup, sans tirage : celle de l'îlot (`roofColor`), sinon celle de la carte
(`blockRoofColor`), sinon les tons du style.

Le **toit des maisons séparées** (pierre, tuile, foin ou bois) se choisit au dessin, sans tirage : celui de la maison
(`houseRoof`), sinon celui de son quartier (`districtRoofs`), sinon celui de la carte (`houseRoof`), sinon un toit
automatique d'après le quartier et le nombre `v` de la maison. Le toit automatique n'est pas enregistré : repeindre un
quartier change ses toits. Dessins : `drawing/city-houses/` ; parts de chaque quartier : `models/house-roof.model.ts`.

Le **modèle du château** (quinze, les mêmes dans tous les styles) vient du nombre `v` que la génération tirait déjà : aucun
tirage ni champ de plus. Dessins : `drawing/city-castles/` ; noms et ordre : `models/castle.model.ts`.
Il en va de même des cinq **modèles** de la taverne, de la forge, de la grange, du moulin, de l'entrepôt, de la grue, du
tas de marchandises et de la tente : `drawing/trade-houses/`, `models/trade-house.model.ts` ; et de ceux du puits, de la
fontaine, de la statue et des étals : `drawing/street-furniture/`, `models/street-furniture.model.ts`. Le
cimetière a aussi cinq modèles, choisis de la même façon : `drawing/graveyards/`, `models/trade-house.model.ts`.
De même pour les huit modèles de pont : `drawing/city-bridges/`, `models/city-bridge.model.ts`.

Le **terrain automatique** (`city-ground-automation.service.ts`, même dossier que la suite) : le générateur met toujours
l'eau à l'est ; `turned-draft.ts` lui montre donc la ville tournée, et remet ses points dans le sens de la carte.
`city-water-automation.ts` prend la forme de `shapeWater` et l'écarte de la ville tant qu'elle noierait un bâtiment ou une
rue ; `terrainUnderWater` retient le sol recouvert. `city-relief-automation.ts` tire plusieurs reliefs et garde celui qui
gêne le moins de bâtiments. Une ville a un seul relief (`cityRelief`) : en donner un autre le remplace.

Les **rues et le rempart automatiques** (`services/city-automation/`) reprennent ces étapes sur un plan existant, une
partie à la fois : `city-draft.ts` lit la carte (eau, ravin, centre, enceinte et rues déjà là) et prépare un brouillon,
les étapes du générateur y travaillent, puis `city-streets-automation.service.ts` pose le résultat sur la carte avec sa
marque. Ce qui n'a pas de marque est fait à la main et n'est jamais changé ; les tracés automatiques s'interrompent
devant un bâtiment posé à la main ou un monument.

Les **quartiers automatiques** (`city-districts-automation.service.ts`, même dossier) lisent la ville de la même façon.
`district-plan.ts` choisit les quartiers et leur côté : d'abord ceux qu'un monument ou l'eau attire, puis les autres
dans les plus grands vides. `automaticDistricts` retient ce qui a été peint case par case : une case repeinte à la main
n'est plus automatique. `district-names.ts` écrit un nom au milieu de chaque quartier qui n'en a pas.

Les **bâtiments automatiques** (`city-buildings-automation.service.ts`, même dossier) : `building-draft.ts` prépare un
brouillon qui connaît l'emprise de tout ce qui reste en place et les quartiers peints ; `city-monuments.ts` y pose les
monuments, puis coupe les petites rues et ôte les maisons automatiques qu'ils recouvrent ; les maisons, ou les îlots serrés, sont ceux de l'étape `buildFabric` ;
`city-shops.ts` donne les métiers aux seules maisons automatiques. `autoTrade` retient le métier donné : si `trade` est
différent, il a été choisi à la main.

Le **port, les faubourgs et la campagne automatiques** passent par le même brouillon. `city-harbor-spot.ts` cherche une
rive assez large près du quartier du port et y trace le quai, puis `furnishHarbor` et `buildPiers` le meublent comme
dans une ville générée. `city-suburbs.ts` et `city-countryside.ts` reprennent `buildFaubourgs`, `placeMill` et
`addFieldsAndTrees`. `painted-ground.ts` ne peint que sur l'herbe sans quartier, et retient ce qu'il recouvre dans
`terrainUnderFields`. Refaire les rues ou l'enceinte refait les faubourgs, qui les bordent.

Les **noms des lieux** (villes, châteaux, auberges…) ne sont pas placés par la génération : au dessin de la carte
(`drawing/labels/place-label-layout.ts`), chaque nom s'écrit sous son lieu, et s'il y touche un autre nom, un texte ou
une icône, il passe à la place libre la plus proche (dessus, à côté, en biais, puis un peu plus loin). Les plus grands
noms se placent d'abord. Rien n'est enregistré : les cartes d'avant en profitent aussi.

Le **relief d'un plan de ville** est enregistré en peu de mots (`cityRelief` : sorte, ligne, taille), et dessiné à partir
d'eux, sans tirage (`services/city-relief/relief-geometry.ts` donne la hauteur en chaque point) : ombrage et courbes
de niveau sous les rues et les maisons, paroi de la falaise ou ravin (`drawing/city-relief/`), peints dans le canevas du
terrain. Les **escaliers** de la falaise ne sont pas enregistrés : au dessin, partout où une rue, une ruelle, une route ou
un chemin passe sur la paroi ou s'arrête au bord, un escalier la descend (`services/city-relief/cliff-stairs.ts`), loin
des murailles. Cela vaut aussi pour les chemins tracés à la main. L'élément *Escalier* (Places et rues) se pose où l'on veut.
Une carte d'avant, sans ce champ, reste plate.

**Plan d'un lieu de la carte du monde** (bouton « Générer le plan de cette ville », `cityMapOf` dans
`services/region.service.ts`) : le type du lieu choisit un profil dans `city/city-profiles.ts`.

| Type | Carte | Enceinte | Monuments | Quartiers |
|---|---|---|---|---|
| Hameau | 40 × 30 | aucune | un puits | aucun |
| Village | 48 × 36 | aucune | puits, marché, église | populaires, marchand au centre |
| Bourg | 60 × 45 | palissade | fontaine, marché, église | populaires, artisans, marchand, port |
| Ville | 72 × 54 | rempart | tous (château, temple…) | noble, marchand, artisans, populaire, port |
| Grande ville | 96 × 72 | rempart | tous | un quartier des temples à la place du populaire |
| Capitale | 112 × 84 | rempart | palais et cathédrale plus grands | deux quartiers nobles |

L'eau du plan vient de la carte du monde : rivière qui passe à moins de 6 cases, mer ou lac à moins de 3 cases,
sinon « sans eau ». Sa direction (moyenne des cases d'eau proches, ou côté et sens de la rivière) donne l'angle
dont le plan est tourné. Le plan d'une ville créée depuis « Nouvelle carte » ne change pas (profil « ville »).

**Population** (`city/city-population.ts`) : en plus de sa taille, on choisit à quel point la ville est peuplée,
dans la fiche du lieu (gardé avec le lieu, champ `population`) ou dans « Nouvelle carte ». La population change :

| Population | Maisons dans les murs | Hors des murs |
|---|---|---|
| Dépeuplée | un cinquième des essais, très espacées | rien le long des routes, aucun faubourg |
| Clairsemée | moitié moins, espacées | peu de maisons le long des routes, un faubourg de moins, plus petits |
| Normale | comme avant | comme avant |
| Peuplée | trois fois plus d'essais, serrées | maisons le long des routes, deux faubourgs de plus, une fois et demie plus grands |
| Surpeuplée | encore plus serrées | faubourgs sur presque toutes les routes, deux fois plus grands, et même autour d'un village |

Un grand faubourg qui ne tient pas (bord de la carte, eau, nom de la ville, autre faubourg) rapetisse jusqu'à la
taille normale avant d'être abandonné. « Normale » donne exactement les villes d'avant ; les autres niveaux tirent
plus ou moins de nombres, donc la place des faubourgs peut changer d'un niveau à l'autre.

## Les rivières automatiques

Chef d'orchestre : `autoRivers` dans `services/rivers.service.ts` (son en-tête liste les règles suivies).
Étapes : dossier `services/rivers/`. Contexte : `RiverGen` (`river-context.ts`).
Elles servent à la génération d'un monde (étape 14) et au bouton « Rivières automatiques » de l'étape Terrain.

| # | Étape | Fichier | Ce qu'elle fait |
|---|---|---|---|
| 1 | `computeRelief` | `river-flow.ts` | L'altitude de chaque case, d'après le terrain posé (pics, montagnes, collines…). Les villes creusent un peu le relief pour attirer les rivières. S'il n'y a pas assez de terres, rien n'est tracé. |
| 2 | `computeFlowDirections` | `river-flow.ts` | Depuis la mer, chaque case apprend vers quelle voisine son eau s'écoule : toujours vers le bas, par les vallées. |
| 3 | `accumulateFlow` | `river-flow.ts` | Le débit : chaque case reçoit la pluie de toutes les cases en amont. |
| 4 | `mergeCloseRivers` | `river-flow.ts` | Deux rivières trop voisines : la plus petite est détournée vers la plus grande (réglage du panneau). |
| 5 | `measureIslands` | `river-flow.ts` | La taille de chaque île : une petite île n'a qu'un ruisseau. |
| 6 | `chooseRiverMouths` | `river-tracing.ts` | Quelles rivières garder : seuils de débit, embouchures espacées. |
| 7 | `traceRivers` | `river-tracing.ts`, puis `river-course.ts` (les cases suivies), `river-line.ts` (la ligne) et `river-meanders.ts` (les méandres) | Chaque rivière remonte de son embouchure vers sa source avec ses affluents, en méandres de plus en plus amples en plaine. Une rivière ne remonte jamais de la plaine dans les collines ou les montagnes : si elle sortait d'une cuvette fermée par le relief, elle naît plutôt dans ce relief ; et son dessin (décalage, méandres) ne déborde pas de la plaine sur le relief voisin. |
| 7 bis | `cutTributariesAtCrossings` | `river-crossings.ts` | Deux rivières ne se croisent pas : un affluent qui touche son fleuve (ou un autre affluent) avant d'y arriver s'y jette dès ce premier contact, sans faire de crochet de l'autre côté. Sauf s'il longe le fleuve et le rejoint plus en aval en laissant une terre assez large : on garde alors l'île. |
| 8 | `snapTributaries` | `river-tracing.ts` | Les affluents rejoignent la rivière principale en Y, dans le sens du courant. |
| 9 | `addDeltaOrMarsh` | `river-finishing.ts` | Un delta ou un marais pour le plus grand fleuve, s'il finit en plaine. Un bras de delta qui recouperait le fleuve ou un affluent n'est pas tracé. |
| 10 | `nameGreatRivers` | `river-finishing.ts` | Les noms des grands fleuves, écrits le long de leur cours. |
| 11 | `finishRivers` | `river-finishing.ts` | Les ponts là où les routes traversent les nouvelles rivières, puis le message de bilan. |

## Les royaumes automatiques

Chef d'orchestre : `generateRealms` dans `services/generators/realm-generator.service.ts`.
Étapes : dossier `services/generators/realms/`. Contexte : `RealmGen` (`realm-context.ts`).
Lancée par l'outil *Royaumes* ou, sur un monde qu'on vient de générer, par la fenêtre « Nouvelle carte ».

| # | Étape | Fichier | Ce qu'elle fait |
|---|---|---|---|
| 0 | `clearAutomaticRealms` | `realm-generator.service.ts` | Ôte les royaumes automatiques d'avant (champ `auto` du royaume). Un royaume peint à la main n'a pas ce champ ; un royaume généré le perd dès qu'on change son nom, sa couleur, sa culture ou son territoire. |
| 1 | `chooseSeats` | `realm-seats.ts` | Partage les terres libres en zones de tailles proches. Le siège de chaque zone est son lieu habité le plus important. Pas de siège sur un îlot. |
| 2 | `growTerritories` | `realm-growth.ts` | Les territoires s'étendent tous en même temps. Les montagnes ralentissent, passer un fleuve ou embarquer coûte cher : les frontières tombent souvent là. |
| 2 bis | `absorbCrumbs` | `realm-fragments.ts` | Un petit bout de territoire coupé du reste revient au royaume qui le touche le plus. |
| 3 | `createRealms` | `realm-identity.ts` | Un nom, une couleur et une culture par royaume. Celui de la plus grande ville garde la culture de la carte, et reprend le grand nom de royaume d'un monde généré. |
| 4 | `paintTerritories` | `realm-generator.service.ts` | Écrit le royaume de chaque case de terre. |
| 5 | `drawBordersAndNames` | `realm-generator.service.ts` | Frontières, postes sur les routes, noms écartés des icônes. |

## Les autres générations

- **Routes automatiques** : `autoRoads` (`services/roads.service.ts`), entre les villes, et des chemins vers les villages.
  Une fois le réseau tracé, `windAutomaticRoads` (`services/road-windiness.service.ts`) les fait serpenter selon le
  curseur *Sinuosité* (0 à 5, 3 par défaut) : les bouts, les carrefours et les ponts posés à la main restent en place,
  et là où une route entrerait dans la mer, un lac ou une rivière, elle ondule moins. Les méandres ne tirent pas au
  hasard : ils dépendent de la place de la route, donc une même graine donne la même carte.
  Un pont franchit au plus 16 pixels d'eau environ (`MAX_BRIDGE_CELLS`, dans `road-tracing.service.ts`) : au-delà, les
  deux rives ne sont pas reliées. Un lieu dont toutes les liaisons sont ainsi abandonnées est relié à un autre lieu de la
  même terre (`services/roadless-settlements.service.ts`) ; seul sur son île, il reste sans route.
- **Modèle des ponts** : `chooseBridgeKind` (`services/bridge-choice.service.ts`) prend un des onze ponts selon l'endroit
  (sentier, montagne, forêt ou froid, grande rivière, grande ville proche) avec le nombre `v` du pont, sans autre tirage.
  Un modèle déjà présent sur la carte a beaucoup moins de chances de revenir ; la ruine et les ossements sont rares.
  Les quatre gués ne viennent jamais tout seuls : on les choisit avec le bouton *Aspect*.
- **Peupler une carte** : `autoSettlements` (`services/settlements.service.ts`), villages et villes sur une carte existante.
  Avec l'option *Semer des champs autour*, `sowFieldsAround` (`services/settlement-fields.service.ts`) sème ensuite
  leurs champs, moulins et fermes avec la même étape `sowFarmland` que les mondes générés. Seuls les lieux posés
  par l'outil en reçoivent. Le terrain recouvert est gardé dans le champ `terrainUnderFields` de la carte : relancer
  ou effacer les lieux automatiques le remet, sauf sur les cases repeintes depuis.
- **Autour d'un seul lieu** : `addFieldsAroundPlace` et `linkPlaceByRoad` (`services/place-surroundings.service.ts`),
  les deux boutons « Faire automatiquement » de la fiche d'un lieu habité. Les champs ne sont semés que si le lieu
  n'en a pas déjà assez. La route rejoint le bourg ou la ville le plus proche, et un second s'il n'est pas beaucoup
  plus loin ; un village rejoint le lieu plus grand le plus proche. Elle se raccorde aux routes déjà là, même tracées
  à la main. Le tracé d'une liaison (`services/road-tracing.service.ts`) est le même que pour les routes automatiques.
- **Fonds marins** : `autoDepths` (`services/sea.service.ts`).
- **Hauts-fonds** au hasard le long des côtes : `autoShoals` (`services/shoals.service.ts`).
- **Climat et biomes** : `applyClimate` (`services/generators/climate.ts`).
