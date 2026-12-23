# Cartographe JDR

Éditeur de cartes pour le jeu de rôle : cartes du monde (terrains, reliefs, rivières, royaumes) et plans de ville (quartiers, rues, bâtiments). Rendu aquarelle sur Canvas 2D, sans framework ni dépendance d'exécution.

**Version en ligne : <https://paulth72.github.io/cartographe-jdr/>**

## Ce que fait l'application

- **Cartes du monde**, construites en quatre étapes, choisies au milieu de la barre du haut : *Terres* (terres et mer, au pinceau ou au lasso), *Relief* (forêts, montagnes, déserts…, lacs, fonds marins), *Rivières* (rivières, canaux et courants marins, à la main ou automatiques) et *Lieux et routes* (villes, villages, routes, textes). Dans chaque outil, la génération automatique est rangée à part, en bas du panneau, dans un cadre « Faire automatiquement » qui se déplie. Les rivières se tracent avec l'outil *Rivières* de l'étape 3, les routes et frontières avec l'outil *Routes* de l'étape 4 ; la *Gomme*, seule gomme de l'application, efface ce qui appartient à l'étape en cours. Les outils du MJ (règle de voyage, notes) sont rangés à part dans la barre.
- **Forme d'un monde généré**, au choix dans la fenêtre « Nouvelle carte » : *Grande île* (une terre au milieu de la mer), *Îlots* (un archipel), *Continents* (deux ou trois grandes terres séparées par l'océan) ou *Région* (des terres jusqu'aux bords de la carte, avec la mer d'un seul côté). Le nom de la carte suit : royaume (ou île, dans un monde sans royaume), archipel, terres ou région.
- **Quantité de montagnes d'un monde généré**, au choix dans la même fenêtre : *Montagnes rares*, *Quelques montagnes* (au départ), *Beaucoup de montagnes* ou *Montagnes partout*. Le curseur *Montagnes* de l'étape Relief règle plus finement « Remplir le relief ».
- **Campagne générée** autour des lieux habités : des champs cultivés en proportion de la taille de chaque lieu, traversés par les routes et les chemins entre deux parcelles (même tracés à la main), des moulins (à eau au bord d'une rivière, à vent sinon) et des fermes dans ces champs. Environ un lieu sur dix ne cultive rien et dépend de son voisin, qui a plus de champs. Sur une carte dessinée à la main, *Placer villages et villes* (étape *Lieux et routes*) sème la même campagne autour des lieux qu'il pose, avec l'option *Semer des champs autour*. Et depuis la fiche d'un seul lieu habité (cadre « Faire automatiquement »), deux boutons sèment ses champs et le relient par la route aux villes et aux bourgs voisins.
- **Lieux habités** : chaque style de carte a ses propres architectures (trois, ou quatre pour *DnD · peint*), dessinées pour le hameau, le village, la petite ville, la ville, la grande ville, la capitale, le château et la tour. Chaque lieu en reçoit une au hasard, et le bouton *Aspect* les montre toutes en vignettes : on touche celle qu'on veut.
- **Blasons et bannières** : chaque style de carte a quatre écus et quatre bannières, aux couleurs du royaume. Dans les réglages d'un lieu, on choisit son emblème (le signe du lieu, 21 animaux ou 12 figures) et sa bannière. Une bannière flotte d'elle-même sur les capitales, les grandes villes et les châteaux d'un royaume. Les écus remplacent les icônes quand on choisit *Blasons* dans la fenêtre *Apparence*.
- **Bateaux des villes et villages** : en mer ou sur un lac, des navires selon la taille de la ville, et une courte jetée sur la rive ; sur une rivière, une barque dans le lit, tout près des maisons, à l'écart des moulins à eau et des ponts. Sans eau tout près des maisons, pas de bateau ni de long chemin jusqu'à la côte (sauf si *Port et bateaux* est réglé sur *Toujours*). Pour une ville au bord de l'eau sans port ni bateau : la choisir, puis *Port et bateaux* sur *Jamais*.
- **Ports** à poser à la main (*Lieux et routes*, *Mer et littoral*) : comptoir marchand, port de pêche, chantier naval ou capitainerie, dans les cinq styles de carte ; le bouton *Aspect* montre les quatre. Le port se tourne tout seul vers l'eau et son navire mouille dessus, au bout de la jetée ou un peu au large ; sur une rivière, c'est une barque, et loin de l'eau il n'y a pas de navire. En version emblème, le port est un écu à l'ancre.
- **Phares** : un seul bouton *Phare*. Posé sur l'eau, il devient un phare de mer (sur un récif, tour de granit battue par les vagues, ou sur pilotis) ; posé sur la terre, un phare terrestre (avec la maison du gardien, tour à feu antique, ou à colombages). Il change tout seul quand on le déplace, et le bouton *Aspect* montre les autres.
- **Grottes, mines et campements** : cinq grottes (falaise, rocher du crâne, porte de donjon, tanière, cascade), cinq mines (galerie boisée, chevalement, porte naine, carrière, roue à eau) et cinq campements (armée, caravane, chasseurs, nomades, brigands), dessinés à la main de chaque style de carte. Chaque lieu en reçoit un au hasard, et le bouton *Aspect* les montre tous, dessinés et nommés.
- **Balises, bouées et arches rocheuses** : six balises et bouées (bouée à cloche, tonneau flottant, balise à lanterne, perches de chenal, tourelle à feu, mât au crâne) et six arches (grande arche, falaise et aiguille, double arche, arche brisée, arche runique, rocher de l'éléphant), dans les couleurs de chaque style de carte. Le bouton *Aspect* les montre toutes, dessinées et nommées.
- **Dangers de la mer** : quatre épaves (proue dressée, carcasse échouée, mâts engloutis, navire brisé), quatre tourbillons (grand gouffre, avaleur de navires, gueule de Charybde, trombe marine), quatre serpents de mer (anneaux, cou dressé, hydre, gardien du rocher) et quatre créatures des abysses (tentacules, broyeur de navires, tête de kraken, baudroie géante), dans les couleurs de chaque style de carte. Le bouton *Aspect* les montre toutes, dessinées et nommées.
- **Glaces et grand large** : icebergs, glaces flottantes, phoques et morses sur la glace, bancs de poissons, forêts de varech, volcans sous-marins et bancs de brume, avec quatre modèles de chacun (un iceberg peut être un grand pic, une table, une arche ou une épave prise dans la glace), dans les couleurs de chaque style de carte. Le bouton *Aspect* les montre tous, dessinés et nommés.
- **Plans de ville** générés (forme au hasard, organique, ronde, ville-rue le long de la grande route, ville des deux rives, croissant autour d'une baie ou d'un lac, ou ville qui a débordé de sa vieille muraille ; le château, le temple et les quartiers changent de côté d'une ville à l'autre ; au bord d'une rivière, de la mer ou d'un lac, plus ou moins peuplés : de dépeuplée à surpeuplée, avec des maisons plus serrées et des faubourgs plus grands hors des murs ; bâtis au choix ou au hasard en maisons séparées, desservies par des rues, des ruelles et des sentes de terre plus étroites, ou en îlots serrés entre des ruelles : toits mitoyens, îlots gravés comme sur un vieux plan, ou maisons autour d'une cour) puis modifiables : quartiers, rues, bâtiments, port. Les quartiers sont teintés par pâtés de maisons, avec des limites qui passent au milieu des rues et s'arrêtent sur le rempart ; l'herbe est peinte en lavis, sans cases, et l'eau, le sable et la terre battue ont des bords lisses, sans marches d'escalier. La rivière a l'eau et le contour de celles de la carte du monde, avec des berges irrégulières. Le rempart est un mur de pierre crénelé avec son chemin de ronde, ses tours rondes et ses portes à deux tours ; la palissade des bourgs est une rangée de pieux, avec des tours de guet et des portes en bois là où passent les grandes rues. Toutes les villes n'ont pas d'enceinte : une capitale a toujours la sienne entière, une grande ville presque toujours ; pour les autres, environ une sur trois en est privée, environ une sur quatre a une muraille en ruine, ouverte par des brèches, et une petite ville qui a débordé ne garde que sa vieille muraille. Au bord de l'eau, seules les grandes villes et les capitales ont une muraille. Le port a un quai et des jetées (droites, en T, en L ou coudées) dans une même matière, tirée au hasard selon la taille du lieu parmi douze : six pierres (pierre de taille, calcaire blond, pavés de basalte, galets moussus, brique, vieux quai ébréché) et six bois (chêne, bois grisé, pin goudronné, rondins, bois rouge, caissons de pierres), le bois dans les petits lieux et surtout la pierre dans les grands ; on la change dans les réglages du quai sélectionné, pour lui seul ou pour tout le port, et on la choisit avant d'en tracer un à la main. Il a aussi, des navires à quai (cogue, caravelle, caraque), des barques à rames ou de pêche serrées au pied des pontons, d'autres au mouillage dans le vent ou échouées sur la plage, et une grue sur le quai des grands ports. Une ville sur trois est plate ; les autres ont du relief (option *Terrain*, ou d'après les collines et montagnes autour du lieu sur la carte du monde) : colline avec le château au sommet, pente vers l'eau, falaise qui sépare la ville haute de la ville basse (les rues la descendent par des escaliers, posés d'eux-mêmes au bout des chemins), ou ravin qui borde un côté de la ville, là où il n'y a pas de muraille, franchi par des ponts. Le relief est ombré, avec de légères courbes de niveau, sous les rues et les maisons.
- **Un plan de ville en quatre étapes**, choisies au milieu de la barre du haut comme sur une carte du monde : *Terrain* (herbe, eau, sable, roche, rivières), *Rues et rempart* (rues, murailles, portes, ponts, places et leurs pavages), *Quartiers* (à peindre, et leurs noms) et *Bâtiments* (monuments, maisons, port, champs, arbres, textes, outils du MJ). Chaque étape ne montre que ses outils. Un plan vierge s'ouvre à l'étape 1.
- **Terrain automatique** : à l'étape 1, dans l'outil *Peindre*, le cadre « Faire automatiquement » met de l'eau (rivière, mer avec sa plage, ou lac) du côté choisi, et donne du relief (colline, pente, falaise ou ravin), ou tire le tout au hasard. L'eau ne recouvre que l'herbe et s'écarte de ce qui est déjà bâti ; les rues automatiques s'arrêtent à son bord, les ponts sont posés et le port automatique est rebâti sur la nouvelle rive. *Effacer* remet le sol d'avant ou aplanit la ville.
- **Rues et rempart automatiques** sur un plan de ville existant, vierge ou commencé : dans l'outil *Rues* de l'étape 2, le cadre « Faire automatiquement » construit l'enceinte (rempart ou palissade, entière ou en ruine), trace les rues, aménage les places et pose les ponts, partie par partie ou toute l'étape d'un coup. Chaque partie a ses réglages et son bouton *Effacer*. L'eau est évitée, ce qui est fait à la main est gardé ; refaire les rues refait les places, les portes, les ponts et les faubourgs automatiques, et ôte les maisons automatiques qui gênent. Les villes générées en entier peuvent être refaites de la même façon.
- **Style de la muraille** : toucher un rempart ou une palissade, une de ses tours ou une de ses portes, ouvre un menu de neuf styles, six en pierre (pierre taillée, pierre brute, calcaire blond, basalte, brique, vieille muraille) et trois en bois (rondins, bois et fer, bois et terre). Les tours et les portes suivent le style du mur où elles sont posées. *D'origine* rend le dessin de départ.
- **Quartiers automatiques** : à l'étape 3, le même cadre crée de deux à sept quartiers et leur donne un nom. Le quartier noble entoure le château s'il y en a un, le quartier religieux le temple ou l'église, le port est du côté de l'eau, le marchand au centre. Les quartiers peints à la main et les noms écrits ou changés à la main sont gardés.
- **Bâtiments automatiques** : à l'étape 4, dans l'outil *Placer*, le même cadre place le château (dans le quartier noble), l'église (au bord d'une place) et le temple (dans le quartier religieux), bâtit les maisons le long des rues et dans les îlots, avec les sentes qui y mènent, ou des îlots serrés, selon le bâti et la population choisis, et leur donne des métiers. Il bâtit aussi un port le long de la rive (petit, moyen ou grand, dans la matière choisie pour l'outil Quai), des faubourgs à la sortie des grandes rues, et sème la campagne : moulin, champs, granges et arbres. Effacer un faubourg ou des champs remet l'herbe d'avant. Un monument déjà posé à la main n'est pas doublé, et un métier choisi à la main est gardé. Les toits des îlots serrés prennent une couleur au choix (variée, rouge, brun, ocre, ardoise, bleu ou vert), pour toute la ville, ou pour un seul îlot quand on le sélectionne.
- **Maisons des plans de ville** : masures, maisons, maisons longues et demeures ont trois modèles propres à chaque style de carte (maisons de bourg en aquarelle, pignons à redents en Brigandine, poutres croisées en DnD encre, tourelles en DnD peint, terrasses et voiles en pirate). Leur toit est en pierre, en tuile ou en foin, et aussi en bois en DnD encre et en pirate. Il suit le quartier : surtout de la pierre chez les nobles, les religieux et les militaires, de la tuile chez les marchands, un mélange chez les artisans et au port, du foin dans le quartier populaire et hors des murs. On le change pour une maison, pour un quartier ou pour toute la ville ; le choix le plus précis l'emporte.
- **Châteaux des plans de ville** : quinze modèles, du château dans ses douves au repaire des forbans, dessinés avec les matières de chaque style de carte. Une ville générée en reçoit un au hasard. Le bouton *Aspect* du château sélectionné les montre tous, dessinés et nommés, pour en choisir un autre.
- **Tavernes et forges des plans de ville** : cinq tavernes (terrasse, relais aux chevaux, tourelle, brasserie, grand tonneau) et cinq forges (foyer ouvert, forge dans la cour, haut fourneau, maréchal-ferrant, grande forge), dessinées avec les matières de chaque style de carte. Chaque bâtiment en reçoit une au hasard. Le bouton *Aspect* du bâtiment sélectionné les montre toutes, dessinées et nommées, pour en choisir une autre.
- **Entrepôts et grues des ports** : cinq entrepôts (grand magasin, trois nefs, cour de chargement, halle et dépôt, entrepôt des douanes) et cinq grues de quai (à roue, à deux roues, tour-grue, à contrepoids, à cabestan), dessinés avec les matières de chaque style de carte. Le modèle est tiré au hasard ; le bouton *Aspect* le change, comme pour une taverne.
- **Marchandises et tentes des plans de ville** : cinq tas de marchandises (caisses empilées, tonneaux, pile de fûts, denrées, sous la bâche) et cinq tentes (tente de voyage, pavillon rond, grand pavillon, tente de peaux, bivouac), dessinés dans chaque style de carte. Le bouton *Aspect* change le modèle, comme pour une taverne.
- **Cimetières des plans de ville** : cinq modèles (clos du calvaire, cercle de l'arbre, mausolée, vieux cimetière, champ des croix), avec les stèles, les fleurs et les arbres de chaque style de carte. Le bouton *Aspect* change le modèle, comme pour une taverne.
- **Granges et moulins des plans de ville** : cinq granges (grande grange, fenil ouvert, grange aux silos, bergerie, grange dîmière) et cinq moulins à vent (moulin-tour, à pivot, à galerie, à six voiles, du meunier), dessinés avec les matières de chaque style de carte. Chaque bâtiment reçoit un modèle au hasard ; le bouton *Aspect* le change, comme pour une taverne.
- **Puits, fontaines, statues et étals des plans de ville** : cinq puits (au treuil, à auvent, à balancier, de rondins, vieux puits moussu), cinq fontaines (à deux vasques, aux quatre gueules, au poisson, abreuvoir, de rocaille), quatre statues (chevalier, cavalier, mage, lion) et cinq marchés (auvents rayés, parasols, charrettes, tentes pointues, tapis), dessinés avec les matières de chaque style de carte. Le bouton *Aspect* change le modèle, comme pour une taverne.
- **Églises et temples des plans de ville** : trois églises et trois temples propres à chaque style de carte (gothique, romane ou à bas-côtés en aquarelle ; fortifiées en Brigandine ; en bois à têtes de dragon ou en chaume en DnD encre ; à coupoles en DnD peint ; coque de navire retournée en pirate…). Chaque bâtiment posé garde son modèle, tiré au hasard.
- **Arbres et buissons des plans de ville** : chaque style de carte a ses feuillus, ses conifères, ses arbres à fruits ou en fleurs, ses buissons, et un arbre bien à lui (bouleau vert ou doré en aquarelle, arbre nu en Brigandine, saule en DnD encre, érable d'automne en DnD peint, palmier en pirate). Chaque plante posée garde son modèle, tiré au hasard ; le bouton *Aspect* montre les autres.
- **Éléments de place**, à poser un par un sur un plan de ville : fontaines, miroir d'eau, puits couvert, obélisque, cadran solaire, kiosque, jardin de fleurs, tilleuls, estrade, pierres levées (rubrique *Grandes places*), et le marché stand par stand (fruits, poisson, étoffes, pain, poteries, armes, étal sous parasol, charrette, tonneaux, halle).
- **Remplir une zone** sur un plan de ville (outil *Peindre*) : un sol change seulement dans le quartier coloré qu'on touche, ou seulement hors des murs, et s'arrête à un autre sol. La couleur d'un quartier s'arrête aux autres quartiers et à la muraille, même ouverte par une rivière ou des brèches.
- **Pavages de place** à peindre sur un plan de ville (outil *Peindre*) : grandes dalles irrégulières, pavés en éventail, briques en chevrons, damier de losanges, rosace centrée sur sa place, galets. Les villes générées s'en servent : chaque place a son sol, sa pièce du milieu et ses stands ou ses arbres.
- **Métier d'un bâtiment** : une maison ou un bâtiment sélectionné sur un plan de ville peut recevoir un métier (forgeron, boulangerie, taverne…, liste *Métier*) ; son logo est peint au milieu du toit et reste droit quand le bâtiment tourne. Les plans générés ont déjà leurs commerces, plus nombreux et plus variés dans une grande ville, et leurs auberges et tavernes ont chacune un nom différent.
- **Poser un élément** : un lieu, un bâtiment ou un texte qu'on vient de poser est aussitôt sélectionné avec l'outil *Choisir*, pour le faire glisser s'il n'est pas à la bonne place. Pour garder l'outil *Placer*, cochez *En poser plusieurs à la suite* dans son panneau.
- **Sélection** : l'élément ou le tracé touché s'affiche en haut du panneau de droite, avec son nom et ses actions (plan de ville, tourner, miroir, autre aspect, dupliquer, mettre devant, supprimer), les curseurs *Rotation* et *Taille* juste en dessous, puis ses autres réglages, quel que soit l'outil choisi. Le bouton *Miroir* retourne de gauche à droite le dessin d'un lieu, d'un monstre, d'un navire ou d'un bâtiment (pas les textes ni la rose des vents, qui deviendraient faux) ; le port d'une ville reste du côté de l'eau. Sur téléphone, les actions restent dans la barre en bas de la carte.
- **Routes automatiques sinueuses** : dans l'outil *Routes*, le cadre « Faire automatiquement » relie les lieux habités par des routes et des chemins, plus ou moins sinueux selon le curseur *Sinuosité*, sans jamais entrer dans l'eau ; bouger le curseur retrace les routes automatiques déjà posées.
- **Routes dégagées** sur la carte du monde : les arbres, les collines, les montagnes et les autres reliefs se décalent au bord des routes et des sentiers, générés ou tracés à la main, et reprennent leur place quand la route est effacée ou déplacée. Les décors posés au pinceau restent où ils sont.
- **Traversées en bateau** entre les îles, à tracer à la main avec la *Route maritime* de l'outil *Routes* : quatre modèles au choix (tirets à la plume, points et ancres, barque en route, vaguelettes), aux couleurs de chaque style de carte. Le modèle se change aussi sur une route maritime déjà tracée, ou sur toutes à la fois. La génération automatique n'en pose jamais.
- **Tracés remodelables** : une rivière, une route ou une rue sélectionnée se remodèle en tirant ses points (bouton *Modifier la forme*), avec plus ou moins de points selon la finesse voulue ; ses affluents, ses ponts et les routes raccordées suivent ; les routes qui arrivent à un lieu y restent.
- **Carte de région** : un cadre tracé sur le monde en fait une carte détaillée, liée à la carte du monde.
- **Royaumes** dessinés au *fil de fer* (on pose des points autour du territoire, le fil suit de lui-même fleuves, crêtes et frontières voisines), au pinceau ou par remplissage, avec leurs frontières et leurs noms. Une frontière se modifie en tirant un de ses points ; la mer n'est jamais comptée, et les bouts de côte oubliés par le pinceau se remplissent ; **annotations MJ** privées ; **règle de voyage** (distances et temps de trajet).
- **Royaumes automatiques** : dans l'outil *Royaumes*, le cadre « Faire automatiquement » partage les terres d'une carte, dessinée ou générée, en deux à huit royaumes. Chacun s'étend autour d'une ville ; les frontières suivent si possible les fleuves et les montagnes, avec des postes là où les routes les passent. Chaque royaume a son nom, sa couleur et sa culture. Les royaumes peints ou retouchés à la main sont gardés, et *Effacer* n'ôte que les automatiques. La fenêtre « Nouvelle carte » propose aussi un monde généré sans aucun royaume, ou déjà partagé en plusieurs.
- **Fiche de chaque lieu** (notes, plan de la ville), **mode présentation** plein écran pour montrer la carte aux joueurs, **recherche d'un lieu**.
- **Décors** (étape Relief, et plans de ville) : vingt et un décors à poser un par un ou à semer au pinceau, dans le style de la carte : arbres isolés de chaque essence, arbres morts, buissons, rochers, pierres levées, souches, ossements, dunes, coraux…
- **Monstres marins gravés** à poser sur la mer (baleine, serpent de mer, pieuvre, dauphin, crabe, tortue…), à la manière des cartes du XVIe siècle, avec une humeur au choix : féroce, joyeux ou triste. Chaque monstre se dessine aussi dans d'autres styles : détaillé, encre de Chine, horrifique, bestiaire enluminé ou ombre sous l'eau. Le style se règle pour toute la carte dans la mise en page, et chaque monstre peut en prendre un autre quand on le sélectionne.
- **Monstres terrestres** à poser à la main sur la carte du monde (dragon, dragon héraldique, dragon chinois, griffon, hydre, loup géant, ver des sables, araignée géante, troll, minotaure), aux couleurs du style de la carte : en couleurs pour l'aquarelle et l'atlas, à l'encre sur parchemin pour le pirate et l'encre, en gris pour la brigandine. Chaque monstre se dessine aussi dans d'autres styles : naïf, encre de Chine, horrifique, bestiaire enluminé ou ombre dans la brume. Comme pour les monstres marins, le style se règle pour toute la carte dans la mise en page, ou pour un seul monstre quand on le sélectionne. Ils regardent à gauche ou à droite selon l'aspect tiré.
- **Couleur des monstres** : un monstre sélectionné, marin ou terrestre, peut prendre une des huit couleurs proposées ou une couleur libre. Le ventre, les ailes et les ombres s'y accordent, dans tous les styles de dessin. Sur les cartes à l'encre, la couleur des monstres terrestres est un lavis léger ; sur la brigandine, elle devient un gris. *Couleur d'origine* revient en arrière.
- **Navires** à poser à la main sur la mer, du plus petit au plus grand : barque de pêche, cogue, drakkar, galère, caravelle, caraque, galion, jonque, navire pirate et vaisseau fantôme. Leurs couleurs et leur trait suivent le style de la carte, et *Miroir* les fait naviguer dans l'autre sens. Ils sont posés sans nom ; on peut leur en donner un au hasard ou l'écrire (*Nom du navire*). Les villes côtières d'un monde généré ont une cogue au large. Les mêmes modèles sont amarrés aux lieux habités au bord de l'eau : barque pour les villages, cogue, caravelle, puis galion ou caraque pour une capitale de bord de mer.
- **Plusieurs styles de carte** (aquarelle, brigandine, encre, atlas, pirate…), chacun avec sa propre écriture des noms, qu'on peut remplacer par une autre dans l'onglet *Écriture* de la fenêtre *Apparence* (bouton de la barre du haut) (13 écritures, polices livrées avec le site, utilisables hors ligne), **versions** d'une carte, **export** en image, en JSON et en version imprimable.
- **Noms affichés au choix** (menu *Affichage* de la barre du haut, entrée *Noms affichés*, sur la carte du monde) : mers, golfes et détroits, fleuves, forêts, montagnes, royaumes, villes, autres lieux. On masque une famille pour une carte moins chargée ; le choix est gardé avec la carte, à l'export et à l'impression.
- **Cartouche de titre et échelle graduée** (fenêtre *Apparence*, onglet *Cadre et papier*), dessinés selon le style : rouleau lavé pour l'aquarelle, ruban pour la brigandine, cadre gravé pour l'encre, plaque de bois dorée pour le peint, parchemin roussi et règle au compas pour le pirate. Ils sont écrits dans l'écriture des noms de la carte.
- **Cadres dessinés** au choix dans la même fenêtre, en plus des cadres simples : frise lavée, filet et laurier, damier gradué, filet hachuré, gradué gravé, torsade, baguette de bois, rouge et or à fleurons, bords brûlés (la partie brûlée est transparente à l'export) et cordage.
- **Papier qui a vécu**, en option (fenêtre *Apparence*, onglet *Cadre et papier*), en deux réglages. *État de la feuille* (neuve par défaut, pliée, usée, abîmée ou en lambeaux) : grain de fibres, plis de la carte pliée, plis fendus, bord roussi et rongé, déchirures, coin corné et coin arraché, chacun au coin choisi (transparents à l'export en image). *Taches et accidents* (aucune, quelques taches, tachée ou très tachée) : taches d'eau, piqûres de rouille, verre de vin, pâté d'encre, cire de bougie, brûlure, traces de doigts, moisissure, trous de vers et gouttes de sang. Le niveau les pose sur la carte comme des éléments : on les déplace, les tourne, les agrandit, en change l'aspect ou les supprime, et on en ajoute depuis la rubrique *Usure du papier* des éléments. Une feuille abîmée ou en lambeaux a aussi ses trous de punaise, déplaçables de la même façon. Changer de niveau remplace les marques qu'on n'a pas touchées et garde celles qu'on a déplacées. *Papier jauni* (aucun, un peu jauni ou très jauni) : toute la feuille jaunit et ses couleurs passent, un peu plus vers les bords. Les couleurs suivent le style de la carte, et une même carte s'use toujours de la même façon ; une carte faite avec l'ancienne usure légère ou forte garde son aspect.
- **Rose des vents selon le style** : trois roses dessinées pour chaque style (lavée pour l'aquarelle, en damier pour la brigandine, gravée pour l'encre, bois et or pour le peint, portulan pour le pirate). La première est mise par défaut ; le bouton *Aspect* de la rose sélectionnée montre les trois.
- **Herbes des plaines** (fenêtre *Apparence*, onglet *Style*) : un curseur de 0 (aucune herbe) à 10 (beaucoup), réglé sur 3 au départ et enregistré avec la carte. Il règle aussi l'herbe rase des marais (pas leurs grandes plantes).
- **Couleurs** (onglet *Couleurs* de la fenêtre *Apparence*) : teinte de toute la carte (naturelle, sépia ou vive), couleur des noms selon ce qu'ils désignent (mers et rivières, forêts, montagnes, royaumes, lieux d'intérêt) à la place de celle du style, couleur de chaque royaume, et transparence de ces couleurs (un curseur pour le fond des pays, un pour leur bord). Un nom recoloré un par un garde sa couleur.
- **Légende** en bas à droite de la carte (onglet *Légende* de la fenêtre *Apparence*) : terrains, tracés et lieux présents, dessinés dans le style de la carte. On choisit ses lignes (une partie entière ou ligne par ligne) ; la rose des vents passe dans le coin bas gauche. À l'export en image et à l'impression, on choisit avec ou sans légende.

Comment les mondes, les villes et les rivières sont générés, étape par étape : [docs/generation.md](docs/generation.md).

## Démarrer

Il faut Node.js 20 ou plus récent.

```bash
npm install        # installe TypeScript (seule dépendance, de développement)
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
l'app à chaque `git push` sur `main`. À activer une seule fois dans le dépôt :
*Settings → Pages → Source : GitHub Actions*. L'adresse est
<https://paulth72.github.io/cartographe-jdr/> (sur un fork : `https://<votre-compte>.github.io/cartographe-jdr/`),
utilisable depuis un téléphone.

Les cartes sont enregistrées dans le navigateur (voir [Données](#données)) : elles ne sont pas dans le dépôt.
Pour passer une carte d'une version à l'autre (artefact Claude → votre site), utilisez *Fichier → Sauvegarder la carte (.json)* puis *Charger un fichier (.json)*. *Exporter toutes mes cartes (.json)* les met toutes dans un seul fichier, qui se recharge de la même façon.

## Organisation (façon Angular)

```
index.html               page hôte : <app-root> + dist/main.js
src/
  main.ts                point d'entrée : bootstrap des composants puis démarrage
  styles.css             styles globaux
  assets/fonts/          polices des noms propres à chaque style (licence SIL OFL)
  types/globals.d.ts     API de l'hôte (window.claude), facultative
  app/
    app.component.ts     composant racine, assemble la mise en page
    core/
      component.ts       ComponentDef + bootstrap() (le « mini-Angular »)
      state.ts           store global `appState` (carte courante, vue, sélection…)
      constants.ts
      utils/             dom, math, couleurs
    models/              données et référentiels (terrains, lieux, chemins,
                         royaumes, cultures de noms, carte…)
    services/            logique métier (rendu du terrain, édition, historique,
                         routes, rivières, royaumes, stockage, export…)
      generators/        génération procédurale (voir docs/generation.md)
        world/  city/    les étapes du monde et de la ville
        climate.ts       biomes selon la température et l'humidité
      rivers/            les étapes des rivières automatiques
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
      dialogs/           maps, places, export, layout, output
    shared/              toast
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
| changer ce que propose une étape d'un plan de ville | `models/city-step.model.ts` |
| les rues, remparts, places, ponts, quartiers et bâtiments automatiques d'un plan de ville | `services/city-automation/` |
| modifier les pavages des places de ville | `drawing/pavings/` (un motif par fonction), `drawing/city-ground/city-pavings.ts` (contour lisse et bordure) |
| ajouter un type de lieu / icône         | `models/asset.model.ts`, `drawing/world-assets.ts`, `sea-assets.ts` (marin), `sea-waves/` (grandes vagues), `sea-monsters/` (monstres marins gravés ; leurs autres styles dans `sea-monsters/styles/`, choisis par `monster-styles.ts`), `land-monsters/` (monstres terrestres : une bête par fichier, outils de gravure dans `land-monsters/engraving/` ; leurs autres styles dans `land-monsters/renderings/` et `land-monsters/ink-wash/`, choisis par `land-monster-styles.ts` ; couleur choisie dans `land-monsters/beast-recoloring.ts`), `ship-assets.ts` et `ships/` (navires : un modèle par fichier, ceux des ports des villes choisis dans `ships/port-ships.ts`, pièces communes comme la coque, les voiles ou les étages à côté), `ports/` (les quatre ports : un fichier par sorte de pièce dans `pieces/`, place du navire dans `port-mooring.ts`), `plazas/` (fontaines, monuments, tilleuls et stands des places de ville ; la liste est dans `plaza-assets.ts`) ou `city-assets.ts` |
| modifier le relief des plans de ville (ombrage, falaise, ravin, escaliers) | `drawing/city-relief/`, `services/city-relief/`, `services/generators/city/city-relief.ts` |
| ajouter un type de tracé (canal, courant…) | `models/path.model.ts`, `drawing/paths.drawing.ts` |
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
| modifier le rendu aquarelle             | `drawing/watercolor.ts`, `services/terrain-render.service.ts` |
| la fluidité des gestes (images gardées au lieu de tout redessiner) | `services/scene-snapshot.service.ts` (toute la carte, pour la déplacer et la zoomer), `services/water-layer.service.ts` (les rivières, pendant qu'on déplace un lieu ou étire une route), `services/view-image.ts` , `services/terrain-changes.ts` (la partie du terrain à repeindre quand on annule ou qu'on modifie une route); `requestMapRedraw` quand la carte change, `requestViewRedraw` quand seule la vue bouge |
| modifier les herbes des prairies | `drawing/grass/` (motifs, variantes figées, couleurs, placement) |
| modifier les marais (roselière, tourbière, marécage aux cyprès, mangrove) | `drawing/marshes/` : `marsh-water.ts` (forme de l'eau), `marsh-planting.ts` (quelles plantes, combien, où), `marsh-tones.ts` (couleurs), `marsh-rivers.ts` (raccord avec les rivières), `plants/` et `trees/` (dessins) ; `services/generators/world/world-marsh-sites.ts` (où ils naissent) et `world-marshes.ts` (leur sorte) |
| modifier la banquise (grandes plaques, crêpes, glace craquelée, crêtes et blocs, falaise) | `drawing/pack-ice/` : `ice-levels.ts` (taille des plaques, chenaux, épaisseur), `ice-ridges.ts` (où sont les blocs), `ice-blocks.ts` (leur dessin), `ice-details.ts` (congères, fissures, crevasses), `ice-tones.ts` (couleurs) ; `services/generators/world/world-pack-ice.ts` (où elle naît) |
| modifier les dessins des lieux habités, du château et de la tour | `drawing/settlements/` : `cities/` (les villes dessinées une par une), `families/` (l'architecture des autres lieux), `layouts/` (leur disposition), `buildings/` (maisons, tours, murs…), `settlement-designs.ts` (choix du dessin) |
| modifier les grottes, les mines et les campements | `drawing/wild-places/` : `caves.ts`, `mines.ts`, `camps.ts` (les modèles), `rocks.ts`, `tents.ts`, `mine-gear.ts`, `camp-props.ts` (leurs éléments), `wild-place-looks.ts` (ce qui change d'un style à l'autre) ; `models/wild-place.model.ts` (noms) |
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
| modifier la place que les arbres et les reliefs laissent aux routes du monde | `services/decor-roads.ts` (où passent les routes), `drawing/road-shift.ts` (jusqu'où un arbre se décale), `drawing/forest/roadside-trees.ts`, `BIOME_MODEL_SIZES` dans `drawing/biomes/biome-models.ts`, `HALF_WIDTHS` dans `drawing/forest/forest-decor.ts`, `drawing/mountains/mountain-roads.ts` |
| ce que remplit « Remplir une zone » | `services/bucket-fill.service.ts` ; ses limites sur un plan de ville dans `services/city-fill-zone.ts` et `services/city-wall-gaps.ts` |
| ce que fait un outil quand on touche la carte | `components/map-canvas/gestures/` (`start-gesture.ts` : une fonction par outil), `services/placement.service.ts` |
| les raccourcis clavier                  | `components/map-canvas/keyboard-shortcuts.ts` |
| le contenu du panneau d'options d'un outil | `components/panel/tool-options/`          |
| ce que fait un bouton ou un curseur du panneau | `components/panel/panel-actions/`      |
| une étape de la génération d'un monde, d'une ville ou des rivières | [docs/generation.md](docs/generation.md) |
| ajouter ou régler un style de carte     | `models/style.model.ts` (palettes, côtes, étiquettes), `core/render-style.ts` (rendu des formes) |
| la règle de voyage (vitesses, coûts du terrain) | `services/travel.service.ts`, `components/panel/measure-panel.ts` |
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

Ce test génère 18 cartes (mondes dans chaque style, villes de chaque forme avec chaque type d'eau) avec des graines fixes, une fois avec le code de `origin/main` et une fois avec le code actuel, puis compare les données et les pixels. Il doit dire « identique » partout pour une modification qui ne touche pas au rendu (rangement, renommage, découpage). Si des cartes changent, leurs images « avant » et « après » sont dans `tests/non-regression/ecarts/`.

Il se lance à la main avant de proposer une pull request : il n'y a pas de vérification automatique sur GitHub (seul le déploiement du site, `.github/workflows/pages.yml`, est automatique). La première fois en local, installez Chromium : `npx playwright install chromium`. Pour ajouter une carte au test, complétez `tests/non-regression/cas.js`.

```bash
npm run test:sauvegarde
```

Ce test ouvre l'application dans un navigateur et vérifie qu'aucune carte ne se perd : reprise de l'ancienne sauvegarde, fermeture rapide, deux onglets, navigateur plein, export et import. À lancer quand on touche à la sauvegarde ; il prend environ 30 secondes.

### Conventions de nommage

- `MAJUSCULES` : catalogues et constantes (`WORLD_TERRAINS`, `CITY_ASSETS`, `PATH_LAYER`…).
- Préfixe `w` dans `drawing/` : pièces d'icône peintes dans le style courant (`wTree`, `wwall`, `wpeak`…), toutes construites avec `fillShapeInMapStyle()`. Leur hasard vient de `iconRandom()`, réglé par `seedIconRandom(objet)` pour qu'une icône soit toujours dessinée pareil.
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
| `Q` glace craquelée | `X` crêtes et blocs de glace | `F` falaise de glace | |

Les quatre forêts d'une seule essence se peignent à la main et se comportent comme la forêt `f` : le générateur ne pose que la forêt mélangée.

Les quatre marais (`w`, `T`, `Y`, `M`) se comportent de la même façon pour les rivières, les routes et les royaumes. Le générateur les pose au bas des grands fleuves, et choisit leur sorte : mangrove sur les côtes chaudes, marécage aux cyprès à l'intérieur des pays chauds, tourbière au frais loin des rivières, roselière ailleurs. Leurs chenaux s'ouvrent dans la rivière qui les traverse.

Les cinq banquises (`g`, `K`, `Q`, `X`, `F`) sont de l'eau gelée : on peut y marcher, et la toundra blanchit à côté. Le générateur en pose sur les mers du nord d'un monde sur deux, et change de sorte d'une banquise à l'autre.

Ville : `g` herbe, `d` terre battue, `c` pavés, `q` dalles, `e` eau, `s` sable, `f` champs, `k` jardin, `r` roche.

## Thèmes de carte

Chaque style a sa fiche (intention, palette, éléments, fichiers à modifier) dans [`docs/themes/`](docs/themes/README.md).

## Données

Chaque carte est enregistrée à part dans la base IndexedDB `cartographe` du navigateur, 0,9 seconde après la dernière modification, et seulement si elle a changé.

- **Échec** : si le navigateur refuse d'enregistrer (plus de place, par exemple), une alerte reste affichée, avec un bouton pour tout exporter.
- **Plusieurs onglets** : un onglet reçoit les cartes enregistrées par les autres. Si la même carte est modifiée des deux côtés en même temps, les deux versions sont gardées, l'une avec « (autre onglet) » dans son nom.
- **Fermeture rapide** : ce qui n'est pas encore enregistré est mis dans le `localStorage` (clés `cartographe.maps.v1.unsaved.…`), puis repris au démarrage suivant.
- **Ancienne sauvegarde** : avant, toutes les cartes étaient dans un seul texte du `localStorage` (clé `cartographe.maps.v1`). Elles sont reprises au premier démarrage, et ce texte n'est jamais effacé.

Effacer les données du navigateur efface les cartes : utilisez *Fichier → Exporter toutes mes cartes (.json)* pour en garder une copie ou changer d'ordinateur.

Lancée comme artefact Claude, l'app synchronise aussi vos cartes avec le stockage de l'hôte (`window.claude`). En local cette API est absente et l'app s'en passe.
