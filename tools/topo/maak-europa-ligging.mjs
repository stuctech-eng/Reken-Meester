// De ligging van de 50 landen van de modus Europa ten opzichte van de grens Europa-Azie (plan E1 par. 2.2, eu11). Alleen bouwomgeving.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik: node maak-europa-ligging.mjs <map met de Natural Earth-bestanden> <map met HydroBASINS niveau 6> <uitvoermap>
// - de grens volgens E1-b (grens-europa.mjs): het vlak Azie uit de waterscheidingen (HydroBASINS), de rivier de Oeral (Natural Earth)
//   en punten op zee;
// - per land (ne_10m_admin_0_countries_nld, het standpunt van Nederland) het deel van het oppervlak in Azie, in een vlaktrouwe projectie
//   (azimutaal, midden 40 graden oost, 50 graden noord), met Clipper (gehele getallen, 1 eenheid = 1 meter bij de schaal 6371000);
// - waarde: "europa" (deel Azie < DREMPEL), "azie" (deel Europa < DREMPEL) of "deels"; tussen DREMPEL / 2 en 2 x DREMPEL aan de
//   kleine kant: twijfel (geen vraag; gemeld);
// - schrijft afgeleid/europa-ligging.js; twee keer draaien geeft een byte-gelijk bestand.

import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import ClipperLib from "clipper-lib";
import { geoAzimuthalEqualArea } from "d3-geo";
import { openBron } from "./bronnen/bron.mjs";
import { leesHyb, oeralLijn, kaukasusLijn, rivierKeten, azieVlak, oostelijk, HYB_SHP, HYB_DBF, DREMPEL } from "./grens-europa.mjs";

var HIER = path.dirname(fileURLToPath(import.meta.url));
var ROOT = path.resolve(HIER, "..", "..");
var LANDEN_NLD = "ne_10m_admin_0_countries_nld.geojson", RIVIEREN = "ne_10m_rivers_lake_centerlines.geojson";
export var BRON_OERAL = [59.448416, 54.703233];

export function grens(neMap, hybMap) {
  var shp = openBron(path.join(hybMap, HYB_SHP), "HYB", HYB_SHP), dbf = openBron(path.join(hybMap, HYB_DBF), "HYB", HYB_DBF);
  var rv = openBron(path.join(neMap, RIVIEREN), "NE", RIVIEREN);
  var hyb = leesHyb(shp.buf, dbf.buf), lijnen = [];
  JSON.parse(rv.buf.toString("utf8")).features.filter(function(f) { return f.properties.name === "Ural"; }).forEach(function(f) {
    var g = f.geometry; lijnen = lijnen.concat(g.type === "LineString" ? [g.coordinates] : g.coordinates);
  });
  if (lijnen.length !== 3) throw new Error("de Oeral in Natural Earth: 3 lijnstukken verwacht, kreeg " + lijnen.length);
  var oe = oeralLijn(hyb, BRON_OERAL), ka = kaukasusLijn(hyb), ri = rivierKeten(lijnen, BRON_OERAL);
  return { oeral: oe, kaukasus: ka, rivier: ri, azie: azieVlak(oe, ri, ka), sha: { shp: shp.sha256, dbf: dbf.sha256, rivieren: rv.sha256 } };
}

export async function bouw(neMap, hybMap) {
  var L = (await import(pathToFileURL(path.join(ROOT, "src/core/topo/items/landen.js")).href)).LANDEN;
  var ln = openBron(path.join(neMap, LANDEN_NLD), "NE", LANDEN_NLD);
  var G = grens(neMap, hybMap);
  var pr = geoAzimuthalEqualArea().rotate([-40, -50]).scale(6371000).translate([0, 0]);
  function pad(r) { return r.map(function(p) { var q = pr(oostelijk(p)); return { X: Math.round(q[0]), Y: Math.round(q[1]) }; }); }
  function opp(ps) { return ps.reduce(function(s, p) { return s + ClipperLib.Clipper.Area(p); }, 0); }
  var AZ = [pad(G.azie)];
  var features = JSON.parse(ln.buf.toString("utf8")).features;
  var europa = L.filter(function(l) { return l.feiten.werelddeel.waarde === "Europa" || l.feiten.modusEuropa.waarde === true; }).map(function(l) { return l.id; }).sort();
  var uit = [], twijfel = [];
  europa.forEach(function(id) {
    var f = features.filter(function(x) { return x.properties.ADM0_A3 === id; });
    if (f.length !== 1) throw new Error("NE: geen enkel vlak voor " + id);
    var g = f[0].geometry, d = g.type === "Polygon" ? [g.coordinates] : g.coordinates, pol = [];
    d.forEach(function(pl) { pl.forEach(function(r) { pol.push(pad(r)); }); });
    var c = new ClipperLib.Clipper(), doorsnede = new ClipperLib.Paths(), heel = new ClipperLib.Paths();
    c.AddPaths(pol, ClipperLib.PolyType.ptSubject, true); c.AddPaths(AZ, ClipperLib.PolyType.ptClip, true);
    c.Execute(ClipperLib.ClipType.ctIntersection, doorsnede, ClipperLib.PolyFillType.pftEvenOdd, ClipperLib.PolyFillType.pftNonZero);
    var c2 = new ClipperLib.Clipper(); c2.AddPaths(pol, ClipperLib.PolyType.ptSubject, true);
    c2.Execute(ClipperLib.ClipType.ctUnion, heel, ClipperLib.PolyFillType.pftEvenOdd, ClipperLib.PolyFillType.pftEvenOdd);
    var deel = opp(doorsnede) / opp(heel), klein = Math.min(deel, 1 - deel);
    var waarde = deel < DREMPEL ? "europa" : 1 - deel < DREMPEL ? "azie" : "deels";
    var tw = klein >= DREMPEL / 2 && klein <= 2 * DREMPEL;
    if (tw) twijfel.push(id);
    uit.push({ id: id, waarde: waarde, azieDeel: Math.round(deel * 10000) / 10000, twijfel: tw });
  });
  return {
    ligging: uit, twijfel: twijfel,
    bron: { script: "tools/topo/maak-europa-ligging.mjs", conventie: "E1-b", drempel: DREMPEL, invoer: [{ bronId: "HYB", sha256: G.sha.shp }, { bronId: "HYB", sha256: G.sha.dbf }, { bronId: "NE", sha256: G.sha.rivieren }, { bronId: "NE", sha256: ln.sha256 }] }
  };
}

export function tekst(r) {
  return "// GEGENEREERD door tools/topo/maak-europa-ligging.mjs (HydroBASINS en Natural Earth, SHA-256 in tools/topo/bronnen.json); niet met de hand bewerken.\n" +
    "// Per land van de modus Europa: ligt het geheel in Europa (europa), geheel in Azie (azie) of deels; azieDeel = het deel van het oppervlak\n" +
    "// in Azie volgens de grens van besluit E1-b (plan E1 par. 2). Twijfel: geen vraag.\n" +
    "// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.\n" +
    "export var LIGGING_EUROPA = " + JSON.stringify(r.ligging) + ";\n" +
    "export var LIGGING_EUROPA_BRON = " + JSON.stringify(r.bron) + ";\n";
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  var r = await bouw(process.argv[2], process.argv[3]);
  var uit = path.join(process.argv[4], "afgeleid");
  fs.mkdirSync(uit, { recursive: true });
  fs.writeFileSync(path.join(uit, "europa-ligging.js"), tekst(r));
  console.log("europa-ligging: " + r.ligging.filter(function(x) { return x.waarde !== "europa"; }).map(function(x) { return x.id + " " + x.waarde + " " + x.azieDeel; }).join(", ") + "; twijfel: " + (r.twijfel.join(", ") || "geen"));
}
