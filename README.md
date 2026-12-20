# Patatos • Mission Champignons V5.1

[Ouvrir le jeu](https://matouillant.github.io/Patatos/?v=5.1)
 
[Découvrir les commandes, les bonus et les boss](V5.md)

Touche un portrait pour choisir le client à servir. Son anneau indique sa patience et sa recette affiche ce qui manque. Touche la recette pour suspendre le chrono et comparer toutes les commandes. Repère les halos dorés, approche-toi et touche **Cueillir**. Évite les crânes. Reviens à la boutique ou emprunte une porte qui s’illumine en violet pour livrer. Une livraison partielle laisse les autres variétés dans ton panier. Touche le panier pour trier le surplus.

En mode Expert, un seul retard suffit à perdre. Rush dure 150 secondes. Au clavier, utilise les flèches, E pour cueillir et livrer, F pour frapper, 1 à 3 pour choisir un client et Échap pour la pause.

## Développement

Le dépôt publie la compilation statique à la racine. Décompresser Patatos-V5.1.zip dans un répertoire vide pour obtenir les sources et les ressources. Avec Node 22.12+ ou Node 24, exécuter `npm ci`, puis `npm run dev`. Lancer `npm test` pour les 200 simulations de service, puis `npm run build` et `npm run preview`. Publier le contenu de dist à la racine de GitHub Pages. Le script cache.mjs génère le service worker à partir des fichiers compilés.

- src/stage.ts pilote la scène Phaser, les textures, le recyclage des sprites et les effets.
- src/main.ts orchestre la simulation, les entrées, la caméra, le son et l'interface Canvas 2D.
- src/campaign.ts définit les parcours et les contrats.
- public contient les illustrations, les atlas, les polices et les licences.

Le rendu utilise WebGL quand disponible et Canvas en secours. La progression locale utilise la clé patatos3. Le jeu fonctionne hors connexion après une première installation complète du cache sur HTTPS. Les simulations de livraison placent directement Patatos sur les objets pour tester les règles indépendamment des déplacements.
