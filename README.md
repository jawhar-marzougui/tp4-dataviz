<p align="center">
  <img src="img/logo.jpg" alt="Game of Thrones" width="480">
</p>

# TP4 – Matrice d'adjacence interactive (Game of Thrones)

Visualisation D3.js (v7) du réseau relationnel entre les 107 personnages de Game of Thrones.

Projet réalisé par **Jawhar Marzougui** et **Wajdi Hamdoun**.

**🔗 Démo en ligne : [jawhar-marzougui.github.io/tp4-dataviz](https://jawhar-marzougui.github.io/tp4-dataviz/)**

## Aperçu

![Aperçu de la matrice d'adjacence](img/screenshot.png)

## Fonctionnalités
- Matrice d'adjacence **symétrique** (`createAdjacencyMatrix(nodes, links, undefined, true)`).
- Positionnement des cellules et des étiquettes via `d3.scaleBand()`. Les étiquettes des colonnes sont tournées de -90°.
- Deux modes de couleur :
  - **Zones** : la cellule prend la couleur de la zone (`d3.schemeCategory10`) quand les deux personnages partagent la même zone, et du gris sinon. L'opacité dépend du poids de l'interaction.
  - **Intensité** : `d3.scaleQuantize()` sur `d3.schemeBlues[9]`.
- Réordonnancement animé (`update(newPositions)`, transitions de 800 ms) selon : ordre d'apparition, zones géographiques ou influence.
- Au survol : infobulle (poids, zones, influence, degré pondéré) et mise en évidence de la ligne et de la colonne.

## Lancer en local
`d3.json` a besoin d'un serveur HTTP :
```
python -m http.server 8000
```
puis ouvrir http://localhost:8000.

## Fichiers
- `index.html`, `style.css`, `main.js` : la visualisation
- `js/matrixManagement.js` : script d'aide fourni (ordres + `createAdjacencyMatrix`)
- `data/got_social_graph.json` : données fournies
