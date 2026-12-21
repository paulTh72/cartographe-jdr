# Charte graphique — les dessins des cartes

Règles pour dessiner un nouvel asset (motif, icône, décor, pinceau, style de trait…), définies avec Paul le
11 décembre 2026. Le but : que chaque dessin ait l'air fait à la main par un illustrateur de cartes de jeu de rôle,
et non tracé par un programme. Un dessin qui ne respecte pas ces règles n'est pas présenté à Paul.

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
2. **L'ombre** : le côté **droit** et le dessous sont plus sombres, la lumière vient **d'en haut à gauche**
   (comme pour les montagnes et les vagues déjà dessinées).
3. **Le contour** à la plume, **effilé** : épais au milieu, fin aux bouts (`taperedStroke` dans
   `drawing/sea-waves/wave-brush.ts`). Jamais un contour d'épaisseur constante.
4. **Les détails intérieurs** : hachures qui suivent la forme, nervures, brins, plis. Plus serrés dans les creux
   et à l'ombre.
5. **Les rehauts** : quelques touches claires sur le côté éclairé (lèvre claire, écume, reflet).

Un dessin peut sauter une couche si son style le veut (le pirate n'a pas de couleurs vives), mais jamais se
réduire au seul contour.

## 3. Le trait

- **Épaisseur variable** : chaque trait s'affine à ses bouts, et les traits n'ont pas tous la même épaisseur
  (les plus proches et les plus à l'ombre sont plus épais).
- **Courbe, pas droit** : un brin, une hachure, un contour suit une petite courbe (`smoothCurve`,
  `quadraticCurveTo`). Une ligne parfaitement droite se repère tout de suite.
- **Hachures** : parallèles à la forme qu'elles ombrent, plus serrées là où c'est sombre (voir la vague gravée).

## 4. Des variantes fixes, pas de dessin au hasard

- Chaque motif existe en **3 à 5 variantes dessinées une fois pour toutes** (par exemple trois formes de touffe).
  Ce sont elles que Paul valide sur la planche : ce qu'il voit est exactement ce qui apparaîtra sur la carte.
- Sur la carte, un exemplaire **choisit une variante**, et ne change que sa **taille** (légèrement) et son **sens**
  (dessin retourné en miroir). On ne redessine pas les brins, angles ou longueurs au hasard.
- Le choix de la variante, de la taille et du miroir passe par le hasard de l'icône (`iconRandom`), pour qu'une
  même carte se dessine toujours pareil.
- Rien n'est parfaitement symétrique dans une variante.

## 5. Les couleurs

- Une couleur vient **du style de la carte** (`inkColor`, `paintColor`, `celColor`, `fillShapeInMapStyle`) ou
  **du fond sous le dessin** (comme les tons des vagues, `wave-tones.ts`). Jamais une couleur fixe qui jure avec
  le style.
- Au moins **trois tons** par dessin : clair (rehaut), moyen (fond), foncé (ombre et contour).
- L'écart avec le fond reste doux : le dessin « imite ce qui est en dessous » et s'en détache par le trait et
  l'ombre, pas par une couleur criarde.

## 6. Selon le style de la carte

- **Aquarelle** : lavis transparents en couches, bords un peu fondus, contour léger plus foncé que le fond.
- **Pirate** : encre brune sur parchemin, hachures, pas de couleurs vives ; l'ombre se fait par les hachures.
- **Brigandine** : gris, contours nets et hachures, côté droit ombré.
- **DnD peint** : touches de peinture pleines, ombre et rehaut marqués, peu de contour.
- **DnD encre** : comme le pirate, à l'encre noire.

## 7. Références

**Validés par Paul** (à prendre comme modèles de finesse) :

- la vague gravée, la vague à volutes retravaillée et les deux vagues (`drawing/sea-waves/engraved-waves.ts`) :
  contour effilé, une vingtaine de hachures, creux plus serré ;
- les vagues peintes (`drawing/sea-waves/painted-waves.ts`) : dégradé du clair au foncé, ombre sous la tête,
  lèvre claire, langue d'écume ;
- les coraux (`drawing/coral-cluster.ts`) : plusieurs formes mélangées dans un amas, lagon en couches fondues ;
- les montagnes à l'encre (`drawing/ink-mountains.ts`) : versant à l'ombre teinté et hachuré ;
- le décor de la toundra (`drawing/tundra/`) : laîche couchée, linaigrette, pierres à lichens et saule nain,
  rares et seulement sur le sol vert ; la neige est dans la couleur du sol, pas dans un dessin posé ;
- les phares de mer et de terre (`drawing/lighthouses/`) : ombre qui tourne avec la tour, assises de pierre, lanterne vitrée ;
- les arbres des forêts (`drawing/forest/`) : une essence par silhouette, couronne en couches ; la taïga reprend
  les pins de la pinède.
- les montagnes des styles aquarelle, brigandine et atlas (`drawing/mountains/`) : le dessin classique plus trois
  silhouettes fixes (pic, double sommet, épaulée), retournées ou non, jamais la même que la voisine.
- la neige de l'aquarelle (`drawing/mountains/watercolor-snow.ts`, `drawing/snow-field/`) : manteau en doigts sur
  les pics enneigés, calotte sur les grands pics, congères sur la neige au sol.

**Refusés** (à ne pas refaire) :

- les piques à l'ancienne, les déferlantes, les houles, les vagues en écailles, le rouleau long et bas ;
- les petites particules et petits ronds blancs ajoutés « pour faire de l'écume » ;
- les dessins à trois ou quatre traits droits (l'ancienne touffe d'herbe) ;
- pour l'herbe : la touffe gravée tout à l'encre, les hautes herbes au vent et l'herbe rase en coussinet ;
- pour la toundra : les amas et plaques de neige dessinés par-dessus le sol (ils font des nuages ou des coussins) ;
- pour la taïga : les anciens sapins en simples triangles, propres à chaque style.
- pour les montagnes : le massif arrondi (trop proche d'une colline) et les aiguilles à trois dents.
- pour la neige au sol : les taches d'eau bleutées à bord sec (lavis par plaques).

## 8. La planche de présentation

Avant tout placement dans les cartes (voir `CLAUDE.md`, section 5), chaque proposition est montrée sur une
planche :

- en grand, pour juger le dessin trait par trait ;
- à sa vraie taille, en plusieurs exemplaires, sur le fond d'au moins deux styles (aquarelle et pirate).

La planche montre les modèles seuls, sur un fond uni de la couleur du style : pas de carte générée, ni d'ancien
dessin à côté. L'élément n'est placé sur une carte que si Paul le demande.

Avant d'envoyer la planche, l'auteur vérifie chaque proposition avec les sections 1 à 6 ci-dessus.
