// De zeven werelddelen voor de kleine wereldkaart (plan E1 par. 5, E1-e; eu01: "Welk werelddeel is oranje?"). Alleen bouwomgeving.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik: node maak-werelddelen.mjs <map met de Natural Earth-bestanden> <uitvoermap>   (schrijft items/werelddelen.js)
// - de indeling: zeven werelddelen (keuze Dick 01-12-2026): Europa, Azie, Afrika, Noord-Amerika, Zuid-Amerika, Oceanie, Antarctica;
// - de vlakken: Natural Earth ne_50m_admin_0_map_units (overzeese gebieden zijn daar eigen eenheden, met hun eigen werelddeel),
//   per eenheid het veld CONTINENT; een eenheid in de open oceaan ("Seven seas") hoort bij het werelddeel van REGION_UN
//   (Amerika: SUBREGION South America = Zuid-Amerika, anders Noord-Amerika); zonder werelddeel (Franse Zuidelijke Gebieden, Heard)
//   valt hij weg;
// - Europa en Azie volgen de grens van besluit E1-b, zoals eu11: een eenheid in Europa of Azie van een land uit de ligging
//   (afgeleid/europa-ligging.js) is helemaal Europa ("europa"), helemaal Azie ("azie") of wordt gesneden met het vlak Azie
//   (grens-europa.mjs, "deels": Rusland, Kazachstan, Turkije, Georgie, Azerbeidzjan);
// - per werelddeel de vereniging (Clipper, gehele getallen: 1 eenheid = 1e-6 graad); de ringen in de volgorde die d3-geo vraagt.

import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import ClipperLib from "clipper-lib";
import { openBron } from "./bronnen/bron.mjs";
import { oostelijk, HYB_SHP, HYB_DBF } from "./grens-europa.mjs";

var HIER = path.dirname(fileURLToPath(import.meta.url));
var ROOT = path.resolve(HIER, "..", "..");
var BRONNEN = JSON.parse(fs.readFileSync(path.join(HIER, "bronnen.json"), "utf8"));
var NEB = BRONNEN.register.ids.NE.bestanden, HYBB = BRONNEN.register.ids.HYB.bestanden;
export var EENHEDEN = "ne_50m_admin_0_map_units.geojson";
var RIVIEREN = "ne_10m_rivers_lake_centerlines.geojson", LANDEN_NLD = "ne_10m_admin_0_countries_nld.geojson";
var SCHAAL = 1e6;
// in de volgorde van de vraag; continent = de waarde van CONTINENT in Natural Earth
export var WERELDDELEN = [
  { id: "werelddeel-europa", naam: "Europa", continent: "Europe" },
  { id: "werelddeel-azie", naam: "Azië", continent: "Asia" },
  { id: "werelddeel-afrika", naam: "Afrika", continent: "Africa" },
  { id: "werelddeel-noord-amerika", naam: "Noord-Amerika", continent: "North America" },
  { id: "werelddeel-zuid-amerika", naam: "Zuid-Amerika", continent: "South America" },
  { id: "werelddeel-oceanie", naam: "Oceanië", continent: "Oceania" },
  { id: "werelddeel-antarctica", naam: "Antarctica", continent: "Antarctica" }
];
var BESLUIT_NAAM = "Dick 01-12-2026: zeven werelddelen (Europa, Azie, Afrika, Noord-Amerika, Zuid-Amerika, Oceanie, Antarctica), zoals op school en in de atlas; de gangbare Nederlandse namen";
var REGEL = "per eenheid van ne_50m_admin_0_map_units het veld CONTINENT (open oceaan: REGION_UN, Amerika gesplitst met SUBREGION); Europa en Azie volgens de grens van besluit E1-b, zoals eu11 (afgeleid/europa-ligging.js en het vlak Azie van grens-europa.mjs)";

function fout(t) { throw new Error(t); }

// het werelddeel (CONTINENT-waarde) van een eenheid, zonder de grens Europa-Azie
export function deelVan(p) {
  if (p.CONTINENT !== "Seven seas (open ocean)") return p.CONTINENT;
  if (p.REGION_UN === "Americas") return p.SUBREGION === "South America" ? "South America" : "North America";
  return ["Europe", "Asia", "Africa", "Oceania"].indexOf(p.REGION_UN) >= 0 ? p.REGION_UN : null;
}

function padVan(r, schuif) { var u = r.map(function(q) { var p = schuif ? oostelijk(q) : q; return { X: Math.round(p[0] * SCHAAL), Y: Math.round(p[1] * SCHAAL) }; }); if (u.length > 1 && u[0].X === u[u.length - 1].X && u[0].Y === u[u.length - 1].Y) u.pop(); return u; }
function voer(onderwerp, knip, soort) {
  var c = new ClipperLib.Clipper(), uit = new ClipperLib.Paths();
  c.AddPaths(onderwerp, ClipperLib.PolyType.ptSubject, true);
  if (knip) c.AddPaths(knip, ClipperLib.PolyType.ptClip, true);
  if (!c.Execute(soort, uit, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero)) fout("werelddelen: Clipper kon de vlakbewerking niet uitvoeren");
  return uit;
}
// een stuk ten oosten van 180 graden (oostelijk) terug naar het westen
function terug(paden) { return paden.map(function(p) { return p.every(function(q) { return q.X >= 180 * SCHAAL; }) ? p.map(function(q) { return { X: q.X - 360 * SCHAAL, Y: q.Y }; }) : p; }); }
// de vereniging als polygonen met gaten (lon/lat), de buitenring met de klok mee en de gaten tegen de klok in (d3-geo)
function verenig(paden) {
  var c = new ClipperLib.Clipper(), boom = new ClipperLib.PolyTree();
  c.AddPaths(paden, ClipperLib.PolyType.ptSubject, true);
  if (!c.Execute(ClipperLib.ClipType.ctUnion, boom, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero)) fout("werelddelen: Clipper kon de vereniging niet uitvoeren");
  function ring(p, buiten) {
    var r = p.map(function(q) { return [q.X / SCHAAL, q.Y / SCHAAL]; }), a = 0;
    for (var i = 0; i < r.length; i++) { var j = (i + 1) % r.length; a += r[i][0] * r[j][1] - r[j][0] * r[i][1]; }
    if (buiten ? a > 0 : a < 0) r.reverse();
    r.push(r[0].slice());
    return r;
  }
  var uit = [];
  (function loop(n) { n.Childs().forEach(function(k) { if (!k.IsHole()) uit.push([ring(k.Contour(), true)].concat(k.Childs().map(function(h) { return ring(h.Contour(), false); }))); k.Childs().forEach(loop); }); })(boom);
  return uit;
}

// vlakken(eenheden, azie, ligging): per CONTINENT-waarde de polygonen (lon/lat); eenheden = de features van EENHEDEN,
// azie = de ring van het vlak Azie (grens-europa.mjs, lon tot 200), ligging = LIGGING_EUROPA
export function vlakken(eenheden, azie, ligging) {
  var per = {}, lg = {}, AZ = [padVan(azie, false)];
  ligging.forEach(function(x) { lg[x.id] = x.waarde; });
  WERELDDELEN.forEach(function(w) { per[w.continent] = []; });
  eenheden.forEach(function(f) {
    var p = f.properties, deel = deelVan(p);
    if (!deel) return;
    if (!per[deel]) fout("werelddelen: onbekend werelddeel " + deel + " bij " + p.GU_A3);
    var g = f.geometry, polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
    var w = (deel === "Europe" || deel === "Asia") ? lg[p.ADM0_A3] : undefined;
    polys.forEach(function(pl) {
      if (w !== "deels") {
        var naar = w === "europa" ? "Europe" : w === "azie" ? "Asia" : deel;
        pl.forEach(function(r) { per[naar].push(padVan(r, false)); });
        return;
      }
      var stuk = voer(pl.map(function(r) { return padVan(r, true); }), null, ClipperLib.ClipType.ctUnion);
      per.Asia = per.Asia.concat(terug(voer(stuk, AZ, ClipperLib.ClipType.ctIntersection)));
      per.Europe = per.Europe.concat(terug(voer(stuk, AZ, ClipperLib.ClipType.ctDifference)));
    });
  });
  var uit = {};
  WERELDDELEN.forEach(function(w) { uit[w.continent] = verenig(per[w.continent]); if (!uit[w.continent].length) fout("werelddelen: leeg werelddeel " + w.continent); });
  return uit;
}

// de kennisbank-items (geometrie.bron: de GEOREF naar de eenheden, met de afleiding)
export function bouw(neMap) {
  var e = openBron(path.join(neMap, EENHEDEN), "NE", EENHEDEN);
  var fs2 = JSON.parse(e.buf.toString("utf8")).features;
  WERELDDELEN.forEach(function(w) { if (!fs2.some(function(f) { return f.properties.CONTINENT === w.continent; })) fout("NE: geen eenheid met CONTINENT " + w.continent); });
  return WERELDDELEN.map(function(w) {
    return {
      id: w.id, soort: "werelddeel",
      naam: { waarde: w.naam, varianten: [], herkomst: "besluit", status: "vastgesteld", besluit: BESLUIT_NAAM },
      feiten: {},
      geometrie: { bron: { bronId: "NE", bestand: EENHEDEN, sha256: NEB[EENHEDEN], sleutel: "CONTINENT", waarde: w.continent, crs: "EPSG:4326",
        afleiding: { script: "tools/topo/maak-werelddelen.mjs", invoer: [{ bronId: "NE", sha256: NEB[EENHEDEN] }, { bronId: "HYB", sha256: HYBB[HYB_SHP] }, { bronId: "HYB", sha256: HYBB[HYB_DBF] }, { bronId: "NE", sha256: NEB[RIVIEREN] }, { bronId: "NE", sha256: NEB[LANDEN_NLD] }], regel: REGEL } }, kaart: {} },
      relaties: []
    };
  });
}

export function tekst(items) {
  return "// GEGENEREERD door tools/topo/maak-werelddelen.mjs (Natural Earth, SHA-256 in tools/topo/bronnen.json); niet met de hand bewerken.\n" +
    "// De zeven werelddelen van de kleine wereldkaart (plan E1, E1-e; keuze Dick 01-12-2026), Europa en Azie volgens besluit E1-b.\n" +
    "// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.\n" +
    "export var WERELDDELEN = " + JSON.stringify(items) + ";\n";
}

export async function ligging() { return (await import(pathToFileURL(path.join(ROOT, "src/core/topo/afgeleid/europa-ligging.js")).href)).LIGGING_EUROPA; }

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  var items = bouw(process.argv[2]);
  var uitMap = path.join(process.argv[3], "items");
  fs.mkdirSync(uitMap, { recursive: true });
  fs.writeFileSync(path.join(uitMap, "werelddelen.js"), tekst(items));
  console.log("werelddelen: " + items.length + " items");
}
