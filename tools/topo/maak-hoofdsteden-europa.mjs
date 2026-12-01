// De hoofdsteden van de modus Europa (plan E1 par. 4): 47 stad-items met de relatie hoofdstad-van. Alleen bouwomgeving, niet in de app.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik: node maak-hoofdsteden-europa.mjs <map met de Natural Earth-bestanden> <uitvoermap>
// - de 50 landen van de modus Europa: de 44 van Europa (M49) en de 6 grensgevallen (modusEuropa), uit items/landen.js;
// - niet Nederland (bijzonder geval, T1 par. 3.6; Amsterdam staat in nb05) en niet Belgie (Brussel is al een item, stad-be-brussel, met
//   hoofdstad-van uit de Belgische Grondwet, art. 194);
// - naam en varianten van de hoofdstad uit de Taalunie (het feit hoofdstad van het land, met dezelfde bron);
// - het punt: de enige "Admin-0 capital" van het land in Natural Earth v5.1.2 (populated_places_simple, sleutel adm0_a3); het punt moet
//   in het eigen land liggen (ne_10m_admin_0_countries_nld, het standpunt van Nederland, plan E1 par. 1);
// - schrijft items/hoofdsteden-europa.js; twee keer draaien geeft een byte-gelijk bestand.

import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { openBron } from "./bronnen/bron.mjs";

var HIER = path.dirname(fileURLToPath(import.meta.url));
var ROOT = path.resolve(HIER, "..", "..");
var BRONNEN = JSON.parse(fs.readFileSync(path.join(HIER, "bronnen.json"), "utf8"));
var NEB = BRONNEN.naturalEarth.bestanden;
var PLAATSEN = "ne_10m_populated_places_simple.geojson", LANDEN_NLD = "ne_10m_admin_0_countries_nld.geojson";
export var NIET = ["NLD", "BEL"];

function fout(t) { throw new Error(t); }

// Het id: stad-eu- en de naam in kleine letters, zonder accenten, met streepjes
export function slug(naam) {
  return "stad-eu-" + naam.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function binnenRing(p, r) {
  var c = false;
  for (var i = 0, j = r.length - 1; i < r.length; j = i++) {
    var a = r[i], b = r[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
export function binnenLand(p, geometrie) {
  var delen = geometrie.type === "Polygon" ? [geometrie.coordinates] : geometrie.coordinates;
  return delen.some(function(d) { return binnenRing(p, d[0]) && !d.slice(1).some(function(gat) { return binnenRing(p, gat); }); });
}

export async function bouw(neMap) {
  var L = (await import(pathToFileURL(path.join(ROOT, "src/core/topo/items/landen.js")).href)).LANDEN;
  var pl = openBron(path.join(neMap, PLAATSEN), "NE", PLAATSEN), ln = openBron(path.join(neMap, LANDEN_NLD), "NE", LANDEN_NLD);
  if (pl.sha256 !== NEB[PLAATSEN] || ln.sha256 !== NEB[LANDEN_NLD]) fout("SHA-256 van de Natural Earth-bestanden wijkt af van bronnen.json");
  var plaatsen = JSON.parse(pl.buf.toString("utf8")).features, landen = JSON.parse(ln.buf.toString("utf8")).features;
  var europa = L.filter(function(l) { return l.feiten.werelddeel.waarde === "Europa" || l.feiten.modusEuropa.waarde === true; });
  if (europa.length !== 50) fout("geen 50 landen voor de modus Europa: " + europa.length);
  var items = [], gezien = {};
  europa.filter(function(l) { return NIET.indexOf(l.id) < 0; }).sort(function(a, b) { return a.id < b.id ? -1 : 1; }).forEach(function(l) {
    var h = l.feiten.hoofdstad;
    if (!h || h.bijzonder || !h.waarde || h.status !== "vastgesteld") fout("geen gewone hoofdstad voor " + l.id);
    var kandidaten = plaatsen.filter(function(f) { return f.properties.adm0_a3 === l.id && /^Admin-0 capital/.test(f.properties.featurecla); });
    if (kandidaten.length !== 1) fout(l.id + ": " + kandidaten.length + " hoofdsteden in Natural Earth");
    var f = kandidaten[0], p = f.geometry.coordinates;
    var land = landen.filter(function(x) { return x.properties.ADM0_A3 === l.id; });
    if (land.length !== 1 || !binnenLand(p, land[0].geometry)) fout(l.id + ": het punt van " + f.properties.name + " ligt niet in het land");
    var id = slug(h.waarde);
    if (gezien[id]) fout("dubbele id " + id);
    gezien[id] = 1;
    var neBron = { id: "NE", bestand: PLAATSEN, sha256: NEB[PLAATSEN], sleutel: "ne_id", waarde: f.properties.ne_id, veld: "geometrie" };
    items.push({
      id: id, soort: "stad",
      naam: { waarde: h.waarde, varianten: (h.varianten || []).slice(), herkomst: "bron", status: "vastgesteld", bron: h.bron },
      feiten: { land: { waarde: l.id, herkomst: "bron", status: "vastgesteld", bron: h.bron } },
      geometrie: {
        punt: { lon: p[0], lat: p[1], herkomst: "bron", status: "vastgesteld", bron: neBron },
        bron: { bronId: "NE", bestand: PLAATSEN, sha256: NEB[PLAATSEN], sleutel: "ne_id", waarde: f.properties.ne_id, crs: "EPSG:4326" },
        kaart: {}
      },
      relaties: [{ type: "hoofdstad-van", naar: l.id, kwalificaties: {}, herkomst: "bron", status: "vastgesteld", bron: h.bron }]
    });
  });
  return items;
}

export function tekst(items) {
  return "// GEGENEREERD door tools/topo/maak-hoofdsteden-europa.mjs uit items/landen.js (Taalunie) en Natural Earth (SHA-256 in tools/topo/bronnen.json); niet met de hand bewerken.\n" +
    "// De hoofdsteden van de modus Europa (plan E1 par. 4), zonder Nederland en Belgie; per item de relatie hoofdstad-van naar het land.\n" +
    "// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.\n" +
    "export var STEDEN_EUROPA = " + JSON.stringify(items) + ";\n";
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  var items = await bouw(process.argv[2]);
  var uit = path.join(process.argv[3], "items");
  fs.mkdirSync(uit, { recursive: true });
  fs.writeFileSync(path.join(uit, "hoofdsteden-europa.js"), tekst(items));
  console.log("hoofdsteden-europa: " + items.length + " items");
}
