# Patatos • Mission Champignons V5.7

[Ouvrir le jeu](https://matouillant.github.io/Patatos/?v=5.7)
 
[Découvrir les commandes, les bonus et les boss](V5.md)

Toutes les recettes sont visibles ensemble. Les chiffres indiquent les quantités manquantes et une coche verte confirme que la quantité est dans le panier. Touche un portrait pour lui donner la priorité si plusieurs clients veulent la même variété. Chaque champignon est compté une seule fois. La pause permet de comparer les récompenses.

Le panier contient 8 champignons (7 en Expert) avant bonus. En Facile et en Normal, marche simplement sur les champignons au halo doré : Patatos ne prend que ce que les commandes demandent. En Expert et en Rush, touche **Cueillir**. En Normal, saute par-dessus les crânes : les toucher coûte un cœur. Les ronces à pointes rouges blessent partout. Reviens à la boutique à pied ou par un portail violet : toutes les commandes prêtes partent d’un coup et les ingrédients des commandes partielles sont déposés, en commençant par le client prioritaire. En Expert et en Rush, il faut toucher **Livrer**. Touche le panier pour trier les surplus.

En mode Expert, un seul retard suffit à perdre. Rush dure 150 secondes. Au clavier, utilise les flèches, E pour cueillir et livrer, F pour frapper, 1 à 3 pour choisir un client et Échap pour la pause.

Sur téléphone, le bouton en haut à droite de l’accueil passe en **plein écran**. Sur iPhone, Safari ne le permet pas aux jeux : le bouton explique comment ajouter Patatos à l’écran d’accueil, d’où il s’ouvre sans barre de navigateur. La progression y est alors séparée de celle de Safari. Le pouce peut glisser d’une flèche à l’autre, et un appui très bref sur **Sauter** donne un petit saut (sauf en Facile).

Trois difficultés se choisissent sur l’écran des commandes, dans les cinq mondes :

| | Facile | Normal | Expert |
|---|---|---|---|
| Délais | aucun | 2 retards maximum | délais raccourcis, 1 retard élimine |
| Cœurs | 5 | 3 | 3 |
| Essais | illimités | 3 défaites | 1 défaite |
| Panier | 12 | 8 | 7 |
| Cueillette | en marchant | en marchant, seulement les champignons demandés | au bouton |
| Crânes | aucun | blessent au contact | blessent si on les cueille |
| Livraison à la boutique | automatique | automatique | au bouton |
| Poids des champignons | non | dès le monde 2 | oui |
| Météo | non | dès le monde 3 | oui |
| Invités | non | dès le monde 4, Rocky au monde 5 | oui |
| Fanage et coffre | non | non | oui |
| Boss | 2 coups, plus lent | 3 coups, furieux au dernier | 3 coups, furieux au dernier |
| Étoiles | 2 maximum | 3 | 3 |

En Facile, il n’y a ni crânes, ni voleurs, ni météo, ni commandes surprises. En Normal, chaque nouvelle règle est annoncée en rouge sur l’écran des commandes. Le mode Rush garde les mêmes règles pour tous : livraison au bouton, poids, météo, fanage et coffre.

## Développement

La racine du dépôt contient la version compilée que GitHub Pages publie. Les sources sont dans `sources/`. Les anciennes versions restent accessibles dans l’historique git.

Avec Node 22.12+ ou Node 24, depuis `sources/` :

- `npm ci` puis `npm run dev` pour travailler ;
- `npm test` pour les simulations de service (dont 60 en Facile), les règles par monde, les combats et le saut dosé ;
- `npm run build` puis `node outils/parcours.cjs` pour un parcours réel au doigt dans Chromium (nécessite Playwright) ;
- `npm run publier` pour compiler et remplacer les fichiers publiés à la racine, à valider ensuite avec git.

Dans `sources/` :

- src/stage.ts pilote la scène Phaser, les textures, le recyclage des sprites et les effets.
- src/main.ts orchestre la simulation, les entrées, la caméra et l'interface Canvas 2D, redessinée seulement quand elle change.
- src/sound.ts synthétise les huit musiques et les bruitages, sans fichier audio.
- src/rig.ts contient les squelettes et les poses des cinq gardiens.
- src/campaign.ts définit les parcours, les contrats et les ennemis de chaque monde.
- outils/creatures.mjs modélise les ennemis ; creatures-rendu.cjs et creatures-planche.py en tirent public/foes.webp.
- outils/patatos.mjs modélise Patatos et ses expressions ; patatos-rendu.cjs et patatos-planche.py en tirent public/hero.webp et public/portrait.webp.
- outils/decors.mjs modélise les objets des mondes ; decors-rendu.cjs et decors-planche.py en tirent public/objets.webp et public/props1.webp à props4.webp.
- outils/sdf.cjs est le moteur de rendu 3D commun à ces deux outils.
- cache.mjs génère le service worker à partir des fichiers compilés.
- public contient les illustrations, les atlas, les polices et les licences.

Le rendu utilise WebGL quand disponible et Canvas en secours. La netteté s’adapte à l’appareil : elle baisse d’un cran si le jeu passe sous 55 images par seconde et ne remonte qu’entre deux parties. Sur un écran 120 Hz, le jeu vise 60 images régulières. La pause affiche la mesure. La progression locale utilise la clé patatos3. Le jeu fonctionne hors connexion après une première installation complète du cache sur HTTPS. Les simulations de livraison placent directement Patatos sur les objets pour tester les règles indépendamment des déplacements.
