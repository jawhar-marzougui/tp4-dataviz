// TP4 – Matrice d'adjacence interactive (Game of Thrones)

// 1. Initialisation du conteneur SVG
const margin = { top: 0, right: 30, bottom: 20, left: 10 },
  width = 960,
  height = 960;

// Espace réservé aux étiquettes des lignes (à gauche) et des colonnes (en haut)
const labelLeft = 70;
const labelTop = 60;
const matrixSize = 800;
const initialOrder = "zones";

const svgRoot = d3
  .select("#visu-tp4")
  .append("svg");
const svg = svgRoot
  .attr("width", width)
  .attr("height", height)
  .append("g")
  .attr("transform", "translate(" + margin.left + "," + margin.top + ")");

// Translation fixée une fois la taille réelle de la grille connue (voir plus bas)
const matrixGroup = svg.append("g");

const tooltip = d3.select("#tooltip");

// Les ordres (appearances, zones, influences) sont définis dans matrixManagement.js
const orders = { appearances, zones, influences };

// 2. Données du graphe social
d3.json("data/got_social_graph.json").then((graph) => {
  const nodes = graph.nodes;
  const nodeById = new Map(nodes.map((n) => [n.id, n]));

  // 6. Matrice symétrique : les arêtes sont considérées comme non orientées
  const adjacencymatrix = createAdjacencyMatrix(nodes, graph.links, undefined, true);

  // Degré pondéré de chaque personnage (pour l'infobulle)
  const strength = d3.rollup(adjacencymatrix, (v) => d3.sum(v, (d) => d.weight), (d) => d.x);

  // 3. Échelle d'intensité
  const maxWeight = d3.max(adjacencymatrix, (d) => d.weight);
  const scale = d3.scaleQuantize().domain([0, maxWeight]).range(d3.schemeBlues[9]);

  // 6. Échelles pour les zones et l'opacité
  const zoneScale = d3.scaleOrdinal(d3.schemeCategory10);
  const zoneIds = [...new Set(nodes.map((n) => n.zone))].sort(d3.ascending);
  zoneScale.domain(zoneIds);
  const opacityScale = d3.scaleSqrt().domain([1, maxWeight]).range([0.25, 1]).clamp(true);

  const EMPTY = "#f1f1f1";
  const OTHER_ZONE = "#555";

  // 5. Échelle discrète pour positionner cellules et étiquettes
  const positionsPersonnages = d3.range(nodes.length);
  const echellexy = d3
    .scaleBand()
    .range([0, matrixSize])
    .domain(positionsPersonnages)
    .paddingInner(0.1)
    .align(0)
    .round(true);

  // Ordre initial : zones géographiques (les communautés apparaissent en blocs)
  echellexy.domain(orders[initialOrder]);

  // Taille réelle de la grille : avec round(true), elle n'occupe pas forcément les 800 px
  const gridSize = echellexy.step() * (nodes.length - 1) + echellexy.bandwidth();

  // Centrage horizontal de l'ensemble (étiquettes + grille) dans le SVG,
  // et hauteur ajustée au contenu pour éviter un grand vide sous la matrice
  const offsetX = Math.max(labelLeft, (width - margin.left - labelLeft - gridSize) / 2 + labelLeft);
  matrixGroup.attr("transform", `translate(${offsetX}, ${labelTop})`);
  svgRoot.attr("height", labelTop + gridSize + margin.bottom);

  // 4. Dessin de la grille
  const matrixViz = matrixGroup
    .append("g")
    .attr("class", "cells")
    .selectAll("rect")
    .data(adjacencymatrix, (d) => d.id)
    .join("rect")
    .attr("class", "cell")
    .attr("width", echellexy.bandwidth())
    .attr("height", echellexy.bandwidth())
    .attr("x", (d) => echellexy(d.x))
    .attr("y", (d) => echellexy(d.y))
    .style("stroke", "#ffffff")
    .style("stroke-width", "0.2px");

  // Mise en couleur selon le mode choisi
  function colorCells(mode) {
    matrixViz
      .transition()
      .duration(500)
      .style("fill", (d) => {
        if (mode === "intensity") return scale(d.weight);
        if (d.weight === 0) return EMPTY;
        return d.zone_s === d.zone_t ? zoneScale(d.zone_s) : OTHER_ZONE;
      })
      .style("opacity", (d) =>
        mode === "intensity" || d.weight === 0 ? 1 : opacityScale(d.weight)
      );
    drawLegend(mode);
  }

  // Surlignage de la ligne et de la colonne survolées
  const highlight = matrixGroup.append("g").attr("pointer-events", "none");
  const hRow = highlight
    .append("rect")
    .attr("width", gridSize)
    .attr("height", echellexy.bandwidth())
    .attr("fill", "none")
    .attr("stroke", "#e6550d")
    .attr("stroke-width", 1)
    .style("opacity", 0);
  const hCol = highlight
    .append("rect")
    .attr("width", echellexy.bandwidth())
    .attr("height", gridSize)
    .attr("fill", "none")
    .attr("stroke", "#e6550d")
    .attr("stroke-width", 1)
    .style("opacity", 0);

  // 5. Étiquettes des lignes
  const rows = matrixGroup
    .append("g")
    .attr("class", "label rows")
    .selectAll("g")
    .data(nodes, (d) => d.id)
    .join("g")
    .attr("transform", (d) => `translate(0, ${echellexy(d.id)})`);
  rows
    .append("text")
    .attr("x", -4)
    .attr("y", echellexy.bandwidth() / 2)
    .attr("dy", "0.35em")
    .attr("text-anchor", "end")
    .text((d) => d.character);

  // 5. Étiquettes des colonnes (rotation -90°)
  const columns = matrixGroup
    .append("g")
    .attr("class", "label columns")
    .selectAll("g")
    .data(nodes, (d) => d.id)
    .join("g")
    .attr("transform", (d) => `translate(${echellexy(d.id)}, 0) rotate(-90)`);
  columns
    .append("text")
    .attr("x", 4)
    .attr("y", echellexy.bandwidth() / 2)
    .attr("dy", "0.35em")
    .attr("text-anchor", "start")
    .text((d) => d.character);

  // Interactions : infobulle + surlignage
  matrixViz
    .on("mouseover", (event, d) => {
      hRow.attr("y", echellexy(d.y)).style("opacity", 1);
      hCol.attr("x", echellexy(d.x)).style("opacity", 1);
      rows.select("text").classed("active", (n) => n.id === d.y);
      columns.select("text").classed("active", (n) => n.id === d.x);

      const s = nodeById.get(d.x),
        t = nodeById.get(d.y);
      tooltip
        .style("opacity", 1)
        .html(
          `<strong>${d.name_s}</strong> ↔ <strong>${d.name_t}</strong><br>` +
            `Poids des interactions : ${d.weight}<br>` +
            `Zones : ${d.zone_s} / ${d.zone_t}` +
            (d.zone_s === d.zone_t ? " (même zone)" : "") +
            `<br>Influence : ${s.influence} / ${t.influence}` +
            `<br>Degré pondéré : ${strength.get(d.x)} / ${strength.get(d.y)}`
        );
    })
    .on("mousemove", (event) => {
      tooltip.style("left", event.pageX + 14 + "px").style("top", event.pageY + 14 + "px");
    })
    .on("mouseout", () => {
      hRow.style("opacity", 0);
      hCol.style("opacity", 0);
      rows.select("text").classed("active", false);
      columns.select("text").classed("active", false);
      tooltip.style("opacity", 0);
    });

  // 7. Réordonnancement animé
  function update(newPositions) {
    echellexy.domain(newPositions);

    rows
      .transition()
      .duration(800)
      .attr("transform", (d) => `translate(0, ${echellexy(d.id)})`);

    columns
      .transition()
      .duration(800)
      .attr("transform", (d) => `translate(${echellexy(d.id)}, 0) rotate(-90)`);

    // matrixViz est déjà la sélection des <rect> : on la transitionne directement
    matrixViz
      .transition()
      .duration(800)
      .delay((d) => echellexy(d.x) * 0.5)
      .attr("x", (d) => echellexy(d.x))
      .attr("y", (d) => echellexy(d.y));
  }

  // Légende
  function drawLegend(mode) {
    const legend = d3.select("#legend");
    legend.selectAll("*").remove();
    let items;
    if (mode === "intensity") {
      items = scale.range().map((c) => {
        const [a, b] = scale.invertExtent(c);
        return { color: c, label: `${Math.round(a)}–${Math.round(b)}` };
      });
    } else {
      items = zoneIds
        .map((z) => ({ color: zoneScale(z), label: `Zone ${z}` }))
        .concat([{ color: OTHER_ZONE, label: "Zones différentes" }]);
    }
    const item = legend
      .selectAll(".legend-item")
      .data(items)
      .join("div")
      .attr("class", "legend-item");
    item
      .append("span")
      .attr("class", "legend-swatch")
      .style("background", (d) => d.color);
    item.append("span").text((d) => d.label);
  }

  d3.select("#order").on("change", function () {
    update(orders[this.value]);
  });
  d3.select("#colorMode").on("change", function () {
    colorCells(this.value);
  });

  colorCells("zones");
});
