# Charte graphique — les dessins des cartes

Règles pour dessiner un nouvel asset (motif, icône, décor, pinceau, style de trait…), définies le
11 décembre 2026. Le but : que chaque dessin ait l'air fait à la main par un illustrateur de cartes de jeu de rôle,
et non tracé par un programme. Un dessin qui ne respecte pas ces règles n'est pas présenté.

## 1. Le reproche à éviter : « trop simple, trop peu de traits »

Un asset n'est pas un pictogramme. Trois traits droits de même épaisseur (l'ancienne touffe d'herbe), un rond plein,
un triangle avec un contour : c'est trop pauvre, même à petite taille. À la vraie taille de la carte, la richesse
du dessin se voit encore comme une texture vivante, alors qu'un dessin pauvre se voit comme un tampon répété.

**Repère de densité** : un petit motif (touffe, buisson, rocher, fleur) compte **au moins une dizaine de traits ou
de touches** ; un motif moyen (arbre, colline, vague) en compte plusieurs dizaines, avec des hachures.
L'ancienne touffe à 3 traits est l'exemple de ce qu'il ne faut plus faire.

## 2. Chaque dessin se construit en couches

Dans cet ordre, comme le fait un illustrateur :

1. **Le fond** : une forme pleine, teintée, qui donne la masse (le corps de la vague, la motte de la touffe).
2. **L'ombre**, toujours **douce** : la lumière vient d'en haut à gauche, donc la droite et le dessous sont un peu
   plus foncés, avec un passage progressif et sans bande sombre nette (voir la section 3, « L'ombre douce »).
3. **Le contour** à la plume, **effilé** : épais au milieu, fin aux bouts (`taperedStroke` dans
   `drawing/sea-waves/wave-brush.ts`). Jamais un contour d'épaisseur constante.
4. **Les détails intérieurs** : nervures, brins, plis, écailles, poils, et quelques hachures dans les creux.
   Ils sont posés par endroits, pas partout avec la même densité.
5. **Les rehauts** : quelques touches à peine plus claires sur le côté éclairé, jamais un reflet brillant.

**Ce qui est devant passe par-dessus.** Un membre posé sur le corps couvre ce qu'il y a derrière : la patte d'un
dragon passe devant la couleur de son ventre, qui ne se voit jamais à travers.

**Exception : l'encre de Chine** a ses propres règles (section 9), avec peu de coups de pinceau et sans contour fermé.

Un dessin peut sauter une couche si son style le veut (le pirate n'a pas de couleurs vives), mais jamais se
réduire au seul contour.

## 3. Le trait

- **Épaisseur variable** : chaque trait s'affine à ses bouts, et les traits n'ont pas tous la même épaisseur
  (les plus proches et les plus à l'ombre sont plus épais).
- **Courbe, pas droit** : un brin, une hachure, un contour suit une petite courbe (`smoothCurve`,
  `quadraticCurveTo`). Une ligne parfaitement droite se repère tout de suite.
- **Hachures** : peu nombreuses, irrégulières (longueurs, écarts et trous variables), et seulement dans les creux.
  Pas de trame régulière sur tout un côté, pas de hachures croisées.

### L'ombre douce

Règle choisie le 21 décembre 2026 sur le dragon : les ombres étaient trop régulières et l'écart entre le
clair et le foncé trop violent.

- **Peu d'écart** : l'ombre fonce la couleur d'environ un quart, et le rehaut l'éclaircit d'environ un dixième.
- **Pas d'ombre mécanique** : elle ne suit pas tout le bord droit avec la même largeur, elle se perd par endroits.
- **Les parties éloignées** (pattes du fond, seconde aile) sont à peine plus foncées que celles de devant.
- **Le trait et les détails font le dessin**, pas le contraste : sans ses ombres, le dessin doit rester lisible.

Cette règle vaut pour les nouveaux dessins. Ceux qui sont déjà validés ne sont pas redessinés pour autant.

## 4. Des variantes fixes, pas de dessin au hasard

- Chaque motif existe en **3 à 5 variantes dessinées une fois pour toutes** (par exemple trois formes de touffe).
  Ce sont elles qui sont validées sur la planche : ce qu'on y voit est exactement ce qui apparaîtra sur la carte.
- Sur la carte, un exemplaire **choisit une variante**, et ne change que sa **taille** (légèrement) et son **sens**
  (dessin retourné en miroir). On ne redessine pas les brins, angles ou longueurs au hasard.
- Le choix de la variante, de la taille et du miroir passe par le hasard de l'icône (`iconRandom`), pour qu'une
  même carte se dessine toujours pareil.
- Rien n'est parfaitement symétrique dans une variante.

## 5. Les couleurs

- Une couleur vient **du style de la carte** (`inkColor`, `paintColor`, `celColor`, `fillShapeInMapStyle`) ou
  **du fond sous le dessin** (comme les tons des vagues, `wave-tones.ts`). Jamais une couleur fixe qui jure avec
  le style.
- Au moins **trois tons** par dessin : clair (rehaut), moyen (fond), foncé (ombre). Ils restent **proches** les uns
  des autres ; seul le contour est nettement plus foncé.
- L'écart avec le fond reste doux : le dessin « imite ce qui est en dessous » et s'en détache par le trait et
  l'ombre, pas par une couleur criarde.

## 6. Selon le style de la carte

- **Aquarelle** : lavis transparents en couches, bords un peu fondus, contour léger plus foncé que le fond.
- **Pirate** : encre brune sur parchemin, pas de couleurs vives ; l'ombre se fait par un lavis
  brun léger et quelques hachures irrégulières.
- **Brigandine** : gris, contours nets, quelques hachures, ombre légère à droite.
- **DnD peint** : touches de peinture pleines, ombre et rehaut visibles mais proches du ton moyen, peu de contour.
- **DnD encre** : comme le pirate, à l'encre noire.

## 7. Références

**Dessins validés** (à prendre comme modèles de finesse) :

- la vague gravée, la vague à volutes retravaillée et les deux vagues (`drawing/sea-waves/engraved-waves.ts`) :
  contour effilé, une vingtaine de hachures, creux plus serré ;
- les vagues peintes (`drawing/sea-waves/painted-waves.ts`) : dégradé du clair au foncé, ombre sous la tête,
  lèvre claire, langue d'écume ;
- les coraux (`drawing/coral-cluster.ts`) : plusieurs formes mélangées dans un amas, lagon en couches fondues ;
- le décor de la toundra (`drawing/tundra/`) : laîche couchée, linaigrette, pierres à lichens et saule nain,
  rares et seulement sur le sol vert ; la neige est dans la couleur du sol, pas dans un dessin posé ;
- les phares de mer et de terre (`drawing/lighthouses/`) : ombre qui tourne avec la tour, assises de pierre, lanterne vitrée ;
- les marais (`drawing/marshes/`) : terre sombre en deux teintes, eau aux rives sinueuses avec un trait épais sous la
  berge du haut, vase fondue autour, et **peu de plantes**, groupées en bouquets : la terre et l'eau se lisent d'abord ;
- les arbres des forêts (`drawing/forest/trees/`) : chêne, pin, bouleau et peuplier ont un dessin **propre à chaque
  style**, reconnaissable d'un style à l'autre. Pin en petits coups de pinceau et bouleaux jaunes ou verts en aquarelle,
  épicéa étroit et bouleau nu en Brigandine, branches frangées d'aiguilles en DnD encre, sapin en jupes en DnD peint,
  bouleau dentelé et peuplier penché par le vent en pirate. La taïga reprend les pins de la pinède.
- les arbres de la jungle (`drawing/forest/trees/jungle/`), propres à chaque style aussi : palmier (à éventails en
  Brigandine, couché par le vent en pirate), grand feuillu (à lianes, banian, en fleurs ou palétuvier) et fougère
  arborescente. Trois silhouettes chacun, dont une à deux troncs pour le palmier et la fougère.
- les montagnes (`drawing/mountains/models/`) : vingt modèles (six petits, neuf moyens, cinq grands), propres à chaque
  style par leurs couleurs et leurs traits : arêtes ramifiées, versant à l'ombre, neige en doigts ou posée sur tout un
  côté, grotte, cascade, glacier. Cinq montagnes sources en plus, d'où descend un ruisseau qui rejoint le fleuve.
  Les grandes sont au cœur des chaînes, les petites au bord, et un sommet dépasse parfois les autres.
  Trois styles ont leurs propres groupes de pics, un par modèle, de la même taille : pains de sucre au pinceau en pirate,
  encre de Chine au pied perdu dans la brume en Brigandine, longs traits de gravure qui suivent la pente en DnD encre.
- les champs de la carte du monde (`drawing/world-fields/`) : des parcelles **simples**, de formes variées, aux teintes
  proches de la prairie du style ; les routes et les chemins passent entre elles, sur une bande d'herbe.
  Les parcelles ont la même forme partout, mais trois styles ont leur propre dessin : lavis d'encre et trait clair en
  Brigandine, longues lanières gravées en DnD encre, sillons courbes et piquets en pirate.
- les congères de l'aquarelle (`drawing/snow-field/`), sur la neige au sol.
- les éléments de place vus du dessus (`drawing/plazas/`) : fontaines, monuments, tilleuls en bouquets de feuilles
  dentelés, halle, et chaque stand du marché séparé (comptoir devant, auvent derrière). Ombre portée douce, contour
  effilé plus appuyé en bas à droite. Les deux fontaines et les stands changent de forme en Brigandine, les deux fontaines
  en pirate (voir `drawing/street-furniture/style-sets/`).
- les quais et jetées vus du dessus (`drawing/quays/`) : douze matières, pierres et planches dessinées une par une, mur ou
  pieux dans l'eau, bittes, cordages et escaliers.
- les trois jardins des plans de ville (`drawing/city-gardens/`) : parcelles fleuries sur le même maillage que les champs, jardin
  clos à la haie irrégulière, pré fleuri sans bord ; des fleurs dessinées une par une, avec feuilles, pétales et cœur ;
- les quatre brèches d'une muraille en ruine (`drawing/wall-breaches/`) : mur écroulé, tour éventrée, vieille brèche envahie par le
  lierre, brèche barricadée ; bouts de mur dans le style de la muraille, remplage, pierres tombées une par une et poussière ;
- les neuf styles de muraille (`drawing/wall-styles/`) : mur, tour et porte de la même matière, créneaux posés un par un avec
  leur ombre, pieux taillés à facettes. La forme change aussi : tours rondes, carrées ou à huit pans.
- les neuf sols de place (`drawing/pavings/`) : grandes dalles irrégulières, pavés en éventail, briques en chevrons,
  damier de losanges, rosace et galets. Chaque pierre a sa teinte, un joint appuyé en bas à droite et un liseré clair.
  Trois places en terre : taches douces, cailloux, puis fentes ou ornières selon le modèle.
- les collines, volcans, canyons, savanes et déserts (`drawing/biomes/`) : 22 modèles, posés **rarement**. C'est la
  couleur du sol qui fait le biome ; une petite zone de désert n'a que des cactus, une grande des chaînes de dunes.
- les dix navires (`drawing/ships/`) : une silhouette reconnaissable par modèle, coque presque droite au milieu bas,
  bordages et veinage qui suivent la surface, voiles gonflées en laizes, trois quarts arrière sur les grands navires.
  Les lieux habités au bord de l'eau reprennent les mêmes modèles, en plus petit.
- les ports de la carte du monde (`drawing/ports/`) : comptoir marchand, port de pêche, chantier naval et capitainerie,
  dans les matières de chaque style. On les reconnaît à leurs objets : grue et caisses, filets et poissons, coque en
  construction, tour et grande ancre. Le navire est toujours sur l'eau, jamais dessiné sur la terre.
- les lieux habités de la carte du monde (`drawing/settlements/`) : trois ou quatre architectures par style, du hameau
  à la capitale, au château et à la tour. Maisons serrées aux toits en deux pans, façade à l'ombre, murs qui suivent
  le terrain, un monument qui domine et se reconnaît de loin. Pour la cité des dômes, une vraie mosquée : coupole en
  bulbe sur tambour, minarets fins à balcons et croissant.
- les îlots serrés des plans de ville (`drawing/city-blocks/`) : toits mitoyens coupés par un faîte, masse gravée aux
  hachures irrégulières, et couronne de maisons autour d'un jardin. Traits fins, ombre du même côté pour tous. En
  pirate, c'est le lavis brun qui porte le dessin : traits encore plus fins, hachures courtes du seul côté à l'ombre.
- la sente des plans de ville (`drawing/footpaths/`) : ruban de terre aux bords irréguliers, contour effilé interrompu,
  milieu tassé plus clair, cailloux et touffes d'herbe qui mordent sur les bords.
- les rues et les ruelles des plans de ville (`drawing/streets/`) : cinq modèles de chacune, tous dans les cinq styles. Chaque
  pierre, brique, rondin ou grain de gravier est posé un par un et suit la courbe de la rue ; bordures sous les chaussées,
  pour que les carrefours restent ouverts ; passage des roues fondu, à peine plus foncé.
- les maisons des plans de ville (`drawing/city-houses/`), vues du dessus et propres à chaque style : pignons à redents
  en Brigandine, poutres croisées en DnD encre, tourelles en DnD peint, terrasses et voiles en pirate. Quatre matières de
  toit : lauzes irrégulières, tuiles posées une par une, chaume cousu sous le faîte (palmes en pirate), et bois en DnD
  encre et en pirate. La lumière reste en haut à gauche de la carte, quel que soit le sens de la maison.
- les châteaux des plans de ville (`drawing/city-castles/`) : quinze plans très différents (douves, donjon carré, triangle,
  motte, nid d'aigle, palais, fort en étoile…), tous dans les cinq styles ; ce sont les matières qui font le style. Créneaux
  posés un par un, cour vivante (puits, chapelle, dépendances), et une ombre plus longue pour le donjon.
- les tavernes et les forges des plans de ville (`drawing/trade-houses/`) : cinq modèles de chacune, tous dans les cinq
  styles. On les reconnaît à ce qui se passe dehors : tables et chopes, cuves de cuivre, tonneau géant, vigne ; foyer et
  braises, enclume, haut fourneau, travail à ferrer. Fumée ourlée, poussée par le même vent partout, et le milieu du toit
  laissé calme pour l'emblème du métier.
- les granges et les moulins à vent des plans de ville (`drawing/trade-houses/`) : cinq modèles de chacun, tous dans les cinq
  styles. La grange se reconnaît à ses portes ouvertes et à son foin (bottes, meule, fenil sans couverture), ou à ses
  moutons ; le moulin à ses ailes de lattes et de toile, dont l'ombre se détache au sol. Toile à demi roulée, bandes de
  couleur ou voiles triangulaires, et pièces cousues en pirate.
- les entrepôts et les grues des ports (`drawing/trade-houses/`) : cinq modèles de chacun, tous dans les cinq styles.
  L'entrepôt se reconnaît à ses marchandises (caisses empilées, ballots cordés, amphores, tas bâchés, balance) et à sa
  silhouette ; la grue à sa flèche et à sa charge, assez grosse pour se voir à la taille réelle, dont l'ombre se détache.
- les tas de marchandises et les tentes des plans de ville (`drawing/trade-houses/`) : cinq modèles de chacun, tous dans
  les cinq styles. Caisses aux planches et barres clouées une par une, tonneaux cerclés de fer, denrées bien visibles,
  bâche soulevée par ce qu'elle cache. Toile des tentes en pans, avec ses plis, l'ourlet cousu, les haubans et leurs
  piquets ; rayures de deux couleurs, et pièces cousues en pirate.
- les ponts des plans de ville (`drawing/city-bridges/`) : huit modèles, tous dans les cinq styles. On les reconnaît à leur
  silhouette : pieux et rambardes, parapets évasés et lanternes, maisons en surplomb, long toit, tours crénelées, chaînes
  du pont-levis. Deux sont délabrés : l'un de pierre, rompu et réparé de planches dépareillées ; l'autre de
  bois, avec des planches manquantes et une corde pour rambarde. Un pont allongé gagne des
  piles, des maisons ou des lanternes : on ne l'étire pas. En Brigandine, le pont de pierre est gothique (flèches et
  rosace de pavés) et le pont de bois est fortifié (palissades de pieux, cerclages de fer, croisillons sur les rives).
- les cimetières des plans de ville (`drawing/graveyards/`) : cinq modèles, tous dans les cinq styles. Ce sont les stèles
  qui font le style : arrondies et croix latines en aquarelle, ogives et croix celtiques en Brigandine, runes en DnD encre,
  planches et têtes de mort en pirate. Elles sont dessinées de face, couchées vers le haut, pour qu'on les reconnaisse.
  Contour plus fin que celui des maisons, parce que les pièces sont petites.
- les puits, les fontaines, les statues et les étals des plans de ville (`drawing/street-furniture/`) : cinq modèles de
  chacun, quatre pour les statues, tous dans les cinq styles. Pierres de margelle posées une par une, eau ridée à l'ombre
  de son bord, filets d'eau aux éclaboussures en petits arcs ; statues de bronze (de bois en pirate) au trait plus fin que
  les bâtiments, parce qu'elles sont petites ; étals garnis de marchandises reconnaissables.
  Un style peut avoir ses propres pièces (`style-sets/`) : fontaines gothiques et étals à toit d'ardoise en Brigandine,
  fontaines en coquille et au canon en pirate.
- les églises et les temples des plans de ville (`drawing/sacred-buildings/`), vus du dessus, trois de chaque par style :
  toits de la même main que les maisons, clochers et flèches dont l'ombre finit en pointe et tombe sur la nef, absides à
  pans, coupoles à côtes, colonnades, brasiers. La silhouette suffit à reconnaître le style : redents et créneaux en
  Brigandine, têtes de dragon en DnD encre, coupoles dorées en DnD peint, coque retournée et totems à bec en pirate.
- les arbres et les buissons des plans de ville (`drawing/city-plants/`), vus du dessus : couronnes faites de touffes
  peintes à la manière du style, conifères en étoile à plusieurs étages, et un arbre propre à chaque style. En aquarelle,
  trois feuillus mélangés, avec leurs branches visibles au milieu. Ils restent droits quand on les tourne, pour garder
  la lumière en haut à gauche.
- les décors à poser à la main (`drawing/decorations/`) : buissons, rochers, souches, arbres morts, pierres levées et
  ossements, trois modèles de chacun, tous dans les cinq styles. Rochers à facettes, face de droite à l'ombre ; branchettes
  fines au bout des arbres morts ; contour plus fin sur les petites pièces ; crânes sans hachures, pour garder l'expression.
- les blasons, les bannières et leurs emblèmes (`drawing/heraldry/`) : quatre écus et quatre bannières par style, avec des
  objets du style (lauriers, rivets, peau tendue, cristaux, roue de barre…). Toiles qui ondulent avec leurs plis, bord en
  relief, un seul emblème bien centré. Les 21 animaux sont surtout des têtes, de face ou de profil, reconnaissables en tout
  petit ; en gris et à l'encre, leur pelage est éclairci pour se détacher de l'écu. Seule la capitale porte une coiffe.
- les routes et les sentiers de la carte du monde (`drawing/world-roads/`) : ruban de terre **simple**, parce qu'il est petit sur la carte :
  contour d'épaisseur irrégulière, longues touches d'ombre à droite et de lumière à gauche, sans herbe, cailloux ni bornes.
- les traversées en bateau de la carte du monde (`drawing/sea-crossings/`) : quatre modèles, tous dans les cinq styles. Chaque
  tiret, point ou vaguelette a son creux, son rehaut et un voile pâle qui le détache de la mer ; aux deux bouts, un anneau,
  une ancre ou un ponton de planches.
- les ponts de la carte du monde (`drawing/world-bridges/`) : onze modèles, tous dans les cinq styles, vus en 3/4 quel que soit
  l'angle de la route. La silhouette suffit à les distinguer, même petits : dos d'âne, tours, toit, cordes, barques, côtes
  de dragon. Un pont plus long gagne des arches, des pieux ou des barques : on ne l'étire pas.
  En Brigandine, « Grandes arches » a des ogives et des flèches, et « Bois sur chevalets » un porche d'ardoise à chaque
  bout (`style-bridge-designs.ts`).
  La route et ses pointillés passent sur le tablier, dans la suite de ceux du sol. Quatre gués s'y ajoutent : pierres brutes,
  dalles taillées, haut-fond de galets, et haut-fond entre deux rangs de piquets.
- les grottes, les mines et les campements de la carte du monde (`drawing/wild-places/`) : cinq modèles de chacun, tous dans les
  cinq styles, reconnaissables à leur silhouette. Roche à arêtes, un pan clair à gauche et un pan à l'ombre à droite, contour
  cassé et pied qui ondule ; bouches sombres aux bords irréguliers. Toile des tentes en pans, avec haubans et piquets ;
  palmiers, toiles rapiécées et pavillon à tête de mort en pirate.
- les temples et les ruines de la carte du monde (`drawing/ancient-places/`) : cinq modèles de chacun, tous dans les cinq styles,
  reconnaissables à leur silhouette. Colonnes, toits et coiffes font le style, et surtout la statue : déesse au soleil, chevalier,
  guerrier à cornes, masque d'or ou dieu-pieuvre. Les pans de mur rompus ont une épaisseur, leurs arches laissent voir la carte.
  Le temple à colonnes est vu **de face** : de trois quarts, son toit paraissait décalé.
- les postes-frontière de la carte du monde (`drawing/border-posts/`) : cinq modèles, tous dans les cinq styles, de la même
  main que les lieux habités. La barrière rayée à contrepoids et la guérite disent la frontière. Chaque style a sa porte et sa
  tour : châtelet à piques en Brigandine, portique à têtes de dragon en DnD encre, coupoles dorées en DnD peint, côtes de
  baleine et mât de vigie en pirate.
- les balises, les bouées et les arches rocheuses de la carte du monde (`drawing/seamarks/`) : six modèles de chacune, tous
  dans les cinq styles. Ce qui flotte penche avec la houle ; la mer se voit par l'ouverture des arches, dont l'épaisseur est
  à l'ombre à droite. Écume en bourrelets ronds et inégaux au pied, jamais en dents de scie.
- les épaves, tourbillons, serpents de mer et créatures des abysses (`drawing/sea-perils/`) : quatre modèles de chacun, tous
  dans les cinq styles. Corps souples dont la lumière tourne avec la rondeur, écailles semées par endroits, ventouses qui
  rapetissent jusqu'au bout enroulé ; bois délavé, brèches et voiles en lambeaux ; entonnoir en anneaux de plus en plus
  sombres. Un liseré d'écume et une ombre fondue les posent sur l'eau.
- la banquise de la carte du monde (`drawing/pack-ice/`) : cinq modèles, tous dans les cinq styles, reconnaissables à la
  forme des plaques : grandes plaques cassées, crêpes à bourrelet, dalles craquelées, crêtes de blocs dressés, falaise
  cannelée. On voit l'épaisseur de la glace en bas de chaque plaque, et l'eau plus sombre autour la détache de la mer.
- les terres inconnues de la carte du monde (`drawing/unknown-lands/`) : un parchemin vierge à fibres et taches pâles, aux
  couleurs du papier de chaque style, et cinq bords : fondu, coups de pinceau secs, déchirure à lèvre claire, nuages à
  volutes, pointillé et lignes de visée. Le bord ne suit jamais les cases, et aucune côte n'en fait le tour.
- les glaces et le grand large de la carte du monde (`drawing/open-sea/`) : icebergs, glaces flottantes, phoques, poissons, varech,
  volcans sous-marins et brume, quatre modèles de chacun, tous dans les cinq styles. La glace a une encre et une ombre bleues dans
  les styles en couleurs, et sa partie immergée se devine sous l'eau. Bêtes et poissons assez gros pour se lire à la taille
  réelle ; fumée en touffes bosselées ; brume festonnée aux volutes enroulées, dont le pied se perd dans la mer. Pas de
  vaguelettes autour : la mer reste unie.
- les récifs et les écueils de la carte du monde (`drawing/reefs/`) : huit modèles, tous dans les cinq styles, chacun avec sa
  silhouette. Les coraux sont **sous l'eau**, vus d'en haut : traits plus fins, voile d'eau qui pâlit l'encre, contours qui
  ondulent un peu et reflets par-dessus. Seuls la roche, le sable et les épaves sortent de la mer, avec un pied mouillé.
- le brouillard à lever (`drawing/fog/`) : trois aspects, dans les couleurs de chaque style. Bancs de brume fondus, avec des
  filets à la plume qui s'enroulent au bout ; rouleaux de fumée sombre qui se recouvrent, à la plume claire ; ciel étoilé à
  constellations. À l'encre et en pirate, la brume est grise ou couleur de fumée, jamais couleur de parchemin : on ne doit
  pas la confondre avec les terres inconnues.
- le pion du groupe et son chemin (`drawing/party/`) : cinq pions sur un socle rond au liseré de la couleur du groupe, qui dit que
  c'est un pion et pas un décor ; les coiffes font le style (heaume, casque à cornes, turban, tricorne). Cinq chemins aux marques
  cernées d'un voile clair, chacun avec son signe d'étape.
- les enseignes de métier des plans de ville (`drawing/trade-signs/`) : vingt métiers, avec un support et un objet propres à
  chaque style : médaillon doré, écu riveté, cadre de pierre à six pans, cadre d'or, planches clouées. Contours forts et un
  seul objet bien connu, clair sur un fond foncé, pour qu'on le reconnaisse sur un toit.

**Refusés** (à ne pas refaire) :

- les piques à l'ancienne, les déferlantes, les houles, les vagues en écailles, le rouleau long et bas ;
- les ombres régulières et trop contrastées (premier dragon terrestre) : bord droit sombre tout du long, hachures
  croisées en trame, reflets brillants ;
- les petites particules et petits ronds blancs ajoutés « pour faire de l'écume » ;
- les dessins à trois ou quatre traits droits (l'ancienne touffe d'herbe) ;
- pour l'herbe : la touffe gravée tout à l'encre, les hautes herbes au vent et l'herbe rase en coussinet ;
- pour la toundra : les amas et plaques de neige dessinés par-dessus le sol (ils font des nuages ou des coussins) ;
- pour la taïga : les anciens sapins en simples triangles, propres à chaque style.
- pour les arbres des forêts : le même pin dans tous les styles, le pin au tronc courbé, et le bouleau pirate en grappes.
- pour la jungle : le fromager, haut tronc nu et feuillage en parasol.
- pour les montagnes de Brigandine et de DnD encre : la roche taillée à facettes et les dalles redressées.
- pour les montagnes : le massif arrondi (trop proche d'une colline), les aiguilles à trois dents,
  la petite table rocheuse et la corne crochue.
- pour la cité des dômes : les minarets en simples colonnes, qui dépareillent avec la mosquée.
- pour les arbres des plans de ville : le feuillu aquarelle en grosses touffes pointues, le conifère Brigandine en étoile
  de lames dentelées, et les conifères DnD encre trop noirs (branches frangées, pompons d'aiguilles, traits en rayons).
- pour les ruelles : le gravier tenu par une bordure de briques.
- pour les places : le tilleul en boule festonnée, et le marché dessiné d'un seul bloc.
- pour les ponts de la carte du monde : le pont habité, réservé aux plans de ville.
- pour les récifs : des coraux posés au-dessus de l'eau, sur un socle entouré d'écume.
- pour les enseignes de métier en DnD encre : l'univers viking (runes, casque à cornes, corne à boire), une épée derrière
  le cadre, et les objets à l'air occulte ; en DnD peint : les gemmes et les petites étoiles.
- pour les statues des plans de ville : le dragon aux ailes ouvertes.
- pour les collines, volcans et canyons : beaucoup de modèles à la suite ; pour le désert et la savane, un semis serré.
- pour la neige au sol : les taches d'eau bleutées à bord sec (lavis par plaques).
- pour les navires : les coques trop courbées « en sourire » ou ovales, et les châteaux en boîtes posées sur la coque.

## 8. La planche de présentation

Avant tout placement dans les cartes (voir `CLAUDE.md`, section 5), chaque proposition est montrée sur une
planche :

- en grand, pour juger le dessin trait par trait ;
- à sa vraie taille, en plusieurs exemplaires, sur le fond d'au moins deux styles (aquarelle et pirate).

La planche montre les modèles seuls, sur un fond uni de la couleur du style : pas de carte générée, ni d'ancien
dessin à côté. L'élément n'est placé sur une carte que si on le demande explicitement.

Avant d'envoyer la planche, l'auteur vérifie chaque proposition avec les sections 1 à 6 ci-dessus.

## 9. Les styles de dessin des monstres

Règles fixées le 22 décembre 2026 : une première encre de Chine des monstres terrestres reprenait le dessin
détaillé avec un corps noir et des écailles blanches. Ce n'était pas une encre de Chine.

### Reprendre un style qui existe déjà

- **Partir du dessin de référence.** Avant de dessiner, on affiche en grand le modèle validé dans ce style, et on lit
  le code qui le dessine. On réutilise ses outils et ses encres au lieu d'en refaire.
- **Redessiner, pas recolorier.** Changer les couleurs d'un dessin détaillé ne donne pas un autre style : c'est la façon
  de poser les traits qui le fait. Si le geste est différent, la bête a son propre dessin.
- **Comparer avant de montrer.** On regarde le nouveau dessin et le modèle l'un après l'autre. S'ils n'ont pas l'air de la même
  main, on recommence avant de présenter la planche.

### Encre de Chine : le modèle est la baleine

Référence : `drawing/sea-monsters/styles/ink/ink-whale.ts`. Pour les bêtes terrestres : `drawing/land-monsters/ink-wash/`. Les autres monstres marins ont les mêmes coups, avec les poils du pinceau visibles : `ink-bristle-brush.ts`, à côté.

- **Peu de grands coups de pinceau** : un seul fait la queue, le dos et le cou ; un par patte, un par corne.
- **Du lavis gris et transparent**, qui laisse voir la carte. Un second coup plus chargé suit le dos. Jamais un corps noir plein.
- **Le noir est rare** : l'œil, la bouche, les griffes, les cornes, la crinière.
- **Pas d'écailles, pas de pelage dessiné poil par poil, pas de contour fermé.** Le poil se suggère par quelques touches sèches au bord.
- **Les traces du pinceau** : voile pâle autour du coup, encre accumulée aux bords, traînées claires du pinceau sec, bouts
  arrondis ou effilés, jamais coupés net.
- **Un membre posé devant le corps dilue l'encre du dessous** : les gris ne s'additionnent pas jusqu'au noir.
- **Le sol** : trois longs traits couchés et quelques gouttes. Pas d'herbe ni de cailloux.
