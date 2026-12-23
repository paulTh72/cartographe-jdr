# Charte de code — Cartographe JDR

Règles choisies le 9 décembre 2026, pour garder le code lisible et ne plus avoir à le refactoriser.
Elles s'appliquent à tout code nouveau et à toute fonction qu'on modifie. Le code existant qui ne les respecte
pas encore n'est pas réécrit d'un coup : on le remet aux règles quand on y touche, dans une PR à part si c'est
plus qu'une retouche.

Organisation des dossiers et commandes : voir le [README](README.md).

## 1. Les noms

- **Langue** : les noms dans le code (fonctions, variables, types, fichiers) sont **en anglais**.
  Les commentaires, la documentation, les textes affichés, les messages de commit et les PR sont **en français**.
- **Jamais d'abréviation.** Un nom écrit les mots en entier : `cellSize` et pas `CS`, `pointInPolygon` et pas `pip`,
  `button` et pas `btn`, `index` et pas `idx`, `width` / `height` et pas `W` / `H`.
  Seules tolérances, parce que ce ne sont pas des abréviations : `x` et `y` pour des coordonnées
  (et `dx`, `dy` pour un écart), `i` pour le compteur d'une boucle courte.
- **Jamais de nom vague.** `state`, `options`, `data`, `info`, `item`, `value`, `result`, `temp`, `helper`, `manager`,
  `handle`, `process`… ne sont pas acceptés seuls : le nom dit **de quoi** il s'agit (`appState`, `toolOptions`,
  `cityMap`). Un nom de fonction commence par un verbe et dit précisément ce qu'elle fait (`placeHouses`,
  `traceRivers`) ; `paintIconShape` ou `doHouses` ne disent pas assez.
- **Ce qui est enregistré dans les cartes ne se renomme jamais** : lettres des terrains (`'m'`, `'a'`…),
  valeurs comme `'organique'`, noms des champs sauvegardés. Sinon les cartes déjà enregistrées ne s'ouvrent plus.
  Pour la rendre lisible, on lui donne un nom à côté (par exemple `const MOUNTAINS = 'm'`) sans toucher à la valeur.

## 2. La taille et la forme

- **Une fonction fait 40 lignes au plus.** Au-delà, on la découpe en étapes qui ont chacune un nom.
- **Un fichier fait 400 lignes au plus.** Au-delà, on en fait un dossier avec un fichier par étape,
  comme `services/generators/city/` ou `services/rivers/`.
- **Une grosse tâche a un « chef d'orchestre ».** Une fonction courte appelle les étapes dans l'ordre, comme
  `genCity` dans `city-generator.service.ts` : on lit la recette en une vingtaine de lignes, puis on ouvre l'étape
  qui nous intéresse. Les étapes se passent un objet de contexte typé et documenté (`CityGen`, `RiverGen`).

## 3. Types, hasard et nombres réglables

- **Pas de `any` dans le code nouveau.** On donne un vrai type. Quand on touche un fichier qui en contient,
  on en retire ce qu'on peut.
- **Le hasard des générateurs passe par le tirage de la génération.** Une carte générée avec la même graine doit
  rester identique. Une étape de génération tire ses nombres avec le tirage qu'on lui passe (par exemple `c.rand`
  dans la génération de ville, ou `randomAt(x, y, seed)` pour un bruit), jamais avec `Math.random` directement.
- **Ajouter, retirer ou déplacer un tirage change toutes les cartes générées.** Une PR qui le fait le dit
  clairement dans sa description.
- **Pas de nombre magique.** Un nombre réglable (taille, quantité, seuil, largeur…) devient une constante nommée
  en haut du fichier, avec un commentaire qui dit son effet :

  ```ts
  /** Au-delà, l'île paraît bosselée. */
  const MAX_HILLS_PER_ISLAND = 6;
  ```

  Restent permis tels quels : `0`, `1`, `2` dans un calcul évident (moitié, double…) et les indices.

## 4. Commentaires

- En **français**, en mots simples.
- **Chaque fichier commence par un en-tête** qui dit à quoi il sert (et, pour un générateur, l'ordre des étapes).
- **Chaque fonction exportée a un commentaire de documentation** (`/** … */`) d'une ligne au moins qui dit ce qu'elle fait.
- **Dans le code, un commentaire explique pourquoi**, pas ce que le code dit déjà.
- Pas de code commenté laissé « au cas où » : git le garde.

## 5. Vérifications et PR

- **GitHub lance `test:cartes`, `test:sauvegarde` et `test:edition`** sur chaque PR, puis avant chaque mise en
  ligne : un échec bloque la publication. On ne fusionne pas une PR dont ces tests échouent,
  sauf si le responsable dit « push sans tests » : le titre du commit de fusion commence alors par `[sans tests]`.
- **Avant chaque PR**, l'auteur lance lui-même ces vérifications, que GitHub ne fait pas :
  - `npm run typecheck` passe sans erreur ;
  - `npm run test:rendu` passe : les cartes générées avec les mêmes graines sont identiques au pixel près.
- **Tout nouveau visuel est validé par le responsable du projet avant d'être placé.** Pour un nouvel asset
  (motif, icône, décor, pinceau, style de trait…), on commence par une **planche de présentation** : chaque
  proposition dessinée en grand, puis à sa taille réelle sur le fond de plusieurs styles de carte (au moins
  aquarelle et pirate).
  Le responsable choisit, ou demande des retouches, sur cette planche. Le code qui place l'asset dans les cartes
  (générateur, densité, emplacements) ne s'écrit qu'**après** son accord sur les visuels.
  Chaque dessin suit la [charte graphique](docs/charte-graphique.md) : assez de traits, des couches (fond,
  ombre, contour effilé, détails, rehauts), des variantes fixes, les couleurs du style.
- **Par défaut, un nouvel élément n'est pas placé sur une carte.** Quand un nouvel élément est demandé
  (des phares, par exemple), Claude dessine seulement les modèles sur la planche : pas de carte générée avec
  l'élément dessus, pas de code de placement, pas d'image de carte entière. Générer et capturer des cartes coûte
  beaucoup de tokens. Claude ne place l'élément sur une carte que si on le lui demande explicitement.
- **Si le rendu change exprès** (nouvelle fonction, correction visuelle), la PR le dit et montre des images
  du **résultat seulement** : pas d'image « avant », ni de comparaison côte à côte. L'ancien rendu est déjà connu,
  et chaque image en plus coûte cher à produire et à relire.
- **Une PR = un sujet, et petite.** Une PR qui ajoute une fonction ne refait pas le ménage ailleurs :
  le ménage a sa propre PR.
- **Titre et description en français**, en mots simples : ce qui change pour l'utilisateur, puis comment.
- Le responsable du projet fusionne lui-même, en disant « push ».
- Mise en forme : Prettier, avec les réglages du projet (`.prettierrc.json` : guillemets simples, 120 colonnes).

## 6. Économiser les tokens

- **La recherche dans le code passe par l'agent `chercheur`** (`.claude/agents/chercheur.md`), qui tourne sur
  le modèle le moins cher (Haiku). Trouver où une fonction est définie ou appelée, lister les fichiers d'un
  dossier, repérer un nom ou une constante : on le lui demande, au lieu de lire soi-même les fichiers un par un.
  Il rend un résumé court avec les chemins et numéros de ligne ; on ne lit ensuite que les passages utiles.
- Pour un seul nom dont on connaît déjà le fichier, un `grep` direct suffit : pas besoin de l'agent.
- Comprendre, concevoir et écrire le code restent faits par le modèle principal.
- **Une petite retouche n'a pas besoin du plus gros modèle.** Pour changer un texte, une couleur ou une constante,
  Claude propose, au début, de passer sur Sonnet ou de baisser le niveau de réflexion.
- **Des sorties de commande courtes.** On ne garde que le résumé et les erreurs : par exemple
  `npm run test:rendu 2>&1 | tail -30` et `npm run typecheck 2>&1 | head -40`. On relance avec la sortie complète
  seulement si ce résumé ne suffit pas à comprendre.
- **Lire un gros fichier par morceaux.** On cherche d'abord la ligne avec `grep -n`, puis on ne lit que la fonction
  utile (quelques dizaines de lignes autour), pas le fichier entier.
- **Ce fichier reste court**, parce qu'il est relu au début de chaque session. Les détails vont dans le README ou
  dans `docs/`, avec un lien depuis ici.

## 7. Revue avant « push »

Avant de demander la fusion, l'auteur de la PR (humain ou Claude) relit tout le diff, ligne par ligne,
avec cette liste, inspirée de la check-list de Google (_What to look for in a code review_). Ce qui ne va pas se
corrige dans la PR avant de demander « push ».

1. **Conception** : le code est-il à sa place dans le projet (bon dossier, bon service) ? Les morceaux qui se
   parlent le font-ils de façon logique ? Est-ce le bon moment pour ajouter cette fonction ?
2. **Fonctionnement** : le code fait-il ce qui était demandé ? Est-ce mieux pour l'utilisateur, et pour celui qui
   relira le code plus tard ? Les cas limites sont-ils gérés : carte vide, bord de la carte, île minuscule,
   carte enregistrée avec une ancienne version, clic pendant un geste en cours, annuler / refaire ?
3. **Complexité** : le code est-il plus compliqué que nécessaire, ligne par ligne et fonction par fonction ?
   Quelqu'un d'autre le comprendrait-il vite ? Pas de sur-ingénierie : rien de générique « au cas où »
   pour un besoin qui n'existe pas encore.
4. **Nommage** : chaque nom est-il clair et explicite, sans abréviation ni nom vague (section 1) ?
5. **Commentaires** : sont-ils clairs, utiles, en français (section 4) ? Expliquent-ils pourquoi le code existe,
   plutôt que ce qu'il fait ?
6. **Documentation** : si le comportement change, le README et les fiches de `docs/` sont-ils à jour ?
   Une nouvelle fonction se décrit dans [docs/fonctionnalites.md](docs/fonctionnalites.md), pas dans le README,
   qui ne garde qu'une courte liste par grands thèmes.
7. **Charte** : les sections 1 à 5 sont-elles respectées (taille des fonctions et des fichiers, pas de `any`,
   hasard via le tirage de la génération, constantes nommées, `typecheck` et `test:rendu` au vert) ?

La description de la PR se termine par un court **bilan de revue** : une ligne par point ci-dessus
(« OK », ou ce qui a été corrigé, ou ce qui reste à décider).
