# Patatos • Mission Champignons V5.4

[Ouvrir le jeu](https://matouillant.github.io/Patatos/?v=5.4)
 
[Découvrir les commandes, les bonus et les boss](V5.md)

Toutes les recettes sont visibles ensemble. Les chiffres indiquent les quantités manquantes et une coche verte confirme que la quantité est dans le panier. Touche un portrait pour lui donner la priorité si plusieurs clients veulent la même variété. Chaque champignon est compté une seule fois. La pause permet de comparer les récompenses.

Le panier contient 8 champignons (7 en Expert) avant bonus. Suis les halos dorés et touche **Cueillir**. Évite les crânes. Reviens à la boutique à pied ou par un portail violet. Une pression sur **Livrer** valide toutes les commandes prêtes et dépose les ingrédients des commandes partielles. Touche le panier pour trier les surplus.

En mode Expert, un seul retard suffit à perdre. Rush dure 150 secondes. Au clavier, utilise les flèches, E pour cueillir et livrer, F pour frapper, 1 à 3 pour choisir un client et Échap pour la pause.

Trois difficultés se choisissent sur l’écran des commandes, dans les cinq mondes :

| | Facile | Normal | Expert |
|---|---|---|---|
| Délais | aucun | 2 retards maximum | délais raccourcis, 1 retard élimine |
| Cœurs | 5 | 3 | 3 |
| Essais | illimités | 3 défaites | 1 défaite |
| Panier | 12, sans poids | 8 | 7 |
| Cueillette et livraison | automatiques | au bouton | au bouton |
| Boss | 2 coups, plus lent | 3 coups | 3 coups |
| Étoiles | 2 maximum | 3 | 3 |

En Facile, il n’y a ni crânes, ni voleurs, ni météo, ni commandes surprises. Le mode Rush garde les mêmes règles pour tous.

## Développement

Le dépôt publie la compilation statique à la racine. Décompresser Patatos-V5.4.zip dans un répertoire vide pour obtenir les sources et les ressources. Avec Node 22.12+ ou Node 24, exécuter `npm ci`, puis `npm run dev`. Lancer `npm test` pour les 260 simulations de service, dont 60 en Facile, puis `npm run build` et `npm run preview`. Publier le contenu de dist à la racine de GitHub Pages. Le script cache.mjs génère le service worker à partir des fichiers compilés.

- src/stage.ts pilote la scène Phaser, les textures, le recyclage des sprites et les effets.
- src/main.ts orchestre la simulation, les entrées, la caméra, le son et l'interface Canvas 2D.
- src/rig.ts contient les squelettes et les poses des cinq gardiens.
- src/campaign.ts définit les parcours et les contrats.
- public contient les illustrations, les atlas, les polices et les licences.

Le rendu utilise WebGL quand disponible et Canvas en secours. La progression locale utilise la clé patatos3. Le jeu fonctionne hors connexion après une première installation complète du cache sur HTTPS. Les simulations de livraison placent directement Patatos sur les objets pour tester les règles indépendamment des déplacements.
