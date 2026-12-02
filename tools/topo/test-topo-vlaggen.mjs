// Test van de modus Vlaggen, deel V1 (vl01, vl02: de vlaggen van Europa; plan T1 deel 4, par. 4.1). Alleen bouwomgeving.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik: node tools/topo/test-topo-vlaggen.mjs [map van het pakket flag-icons 7.6.0]
// Controles:
//   - de lijsten: vl01 = West- en Noord-Europa (19), vl02 = Zuid- en Oost-Europa en de grenslanden (31); samen de 50 landen van de
//     modus Europa, geen dubbele;
//   - het vlaggenbestand: 50 vlaggen, een SVG zonder script, 4:3 en Zwitserland en Vaticaanstad 1:1; elk bronbestand in het
//     register (FI); met de map van het pakket: byte-gelijk opnieuw te maken;
//   - elke combinatie (onderdeel, land) geeft een goede vraag: vier verschillende keuzes met het antwoord, de foute keuzes uit
//     dezelfde lijst; vlag -> land: de tekening is de vlag van het land; land -> vlag: de vier knoppen tonen de vlaggen van hun
//     namen; een verwarring (LIJKT_OP) als foute keuze als die er is; de kennisitems (id|v);
//   - mutanten: een verwisselde vlag, en een foute keuze buiten de lijst, worden gevangen.

import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

var HIER = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HIER, "..", "..");
function laad(p) { return import(pathToFileURL(path.join(ROOT, p)).href); }
var FI = process.argv[2] || null;
var n = 0, fouten = [];
function eis(ok, t) { n++; if (!ok) fouten.push(t); }

var LANDEN = (await laad("src/core/topo/items/landen.js")).LANDEN;
var V = await laad("src/core/topo/vaardigheden-vlaggen.js");
var E = await laad("src/core/topo/vaardigheden-europa.js");
var S = await laad("src/core/topo/sjablonen/vlag.js");
var D = await (await laad("src/core/topo/laden.js")).laadTopo(V.TOPO_VLAGGEN_KAARTEN);
var VL = (await laad("src/core/topo/vlaggen/vlaggen-europa.js")).default;
var REG = JSON.parse(fs.readFileSync(path.join(HIER, "bronnen.json"), "utf8")).register.ids.FI;
var naam = {}, idVan = {};
LANDEN.forEach(function(l) { naam[l.id] = l.naam.waarde; idVan[l.naam.waarde] = l.id; });
var europa = LANDEN.filter(function(l) { return l.feiten.werelddeel.waarde === "Europa" || l.feiten.modusEuropa.waarde === true; }).map(function(l) { return l.id; }).sort();

// de lijsten
var l1 = V.VLAG_LIJSTEN.vl01, l2 = V.VLAG_LIJSTEN.vl02;
eis(l1.slice().sort().join() === E.REGIO.west.concat(E.REGIO.noord).sort().join() && l1.length === 19, "vl01: de 19 landen van West- en Noord-Europa");
eis(l2.length === 31 && l2.slice().sort().join() === E.REGIO.zuid.concat(E.REGIO.oost, ["ARM", "AZE", "CYP", "GEO", "KAZ", "TUR"]).sort().join(), "vl02: de 25 landen van Zuid- en Oost-Europa en de 6 grenslanden");
eis(l1.concat(l2).sort().join() === europa.join() && new Set(l1.concat(l2)).size === 50, "samen de 50 landen van de modus Europa, geen dubbele");

// het vlaggenbestand
var ids = Object.keys(VL.vlaggen).sort();
eis(VL.bron === "FI" && VL.versie === "7.6.0" && ids.join() === europa.join(), "het vlaggenbestand: de 50 landen, bron FI 7.6.0");
var slecht = ids.filter(function(id) { var v = VL.vlaggen[id]; var vk = id === "CHE" || id === "VAT"; return v.svg.indexOf("<svg") !== 0 || /<script|\son[a-z]+=|javascript:/i.test(v.svg) || (vk ? v.b !== 1 || v.h !== 1 : v.b !== 4 || v.h !== 3); });
eis(slecht.length === 0, "elke vlag een SVG zonder script, 4:3 (Zwitserland en Vaticaanstad 1:1) (" + slecht.join(", ") + ")");
var A2 = {}; LANDEN.forEach(function(l) { if (l.feiten.iso.alpha2.waarde) A2[l.id] = l.feiten.iso.alpha2.waarde.toLowerCase(); });
var nietIn = ids.filter(function(id) { var vk = id === "CHE" || id === "VAT"; return !REG.bestanden["flags/" + (vk ? "1x1" : "4x3") + "/" + A2[id] + ".svg"]; });
eis(nietIn.length === 0 && Object.keys(REG.bestanden).length === 52, "elk bronbestand in het register FI (" + nietIn.join(", ") + ")");
eis(new Set(ids.map(function(id) { return VL.vlaggen[id].svg; })).size === 50, "50 verschillende vlaggen");
if (FI) {
  var MV = await import(pathToFileURL(path.join(HIER, "maak-vlaggen.mjs")).href);
  eis(Buffer.from(MV.tekst(await MV.bouw(FI))).equals(fs.readFileSync(path.join(ROOT, "src/core/topo/vlaggen/vlaggen-europa.js"))), "byte-gelijk: vlaggen/vlaggen-europa.js");
}

// de vragen
function controleer(o, id, q, lijst) {
  var f = [];
  if (q.answer !== naam[id]) f.push("antwoord");
  if (q.choices.length !== 4 || new Set(q.choices).size !== 4 || q.choices.indexOf(q.answer) < 0) f.push("keuzes");
  if (q.choices.some(function(c) { return lijst.indexOf(idVan[c]) < 0; })) f.push("keuze buiten de lijst");
  if (o.richting === "land") {
    if (q.question !== "Van welk land is deze vlag?") f.push("vraagtekst");
    if (!q.figuur || q.figuur.soort !== "vlag" || q.figuur.svg !== VL.vlaggen[id].svg) f.push("de tekening is niet de vlag van " + id);
    if (q.keuzeVlaggen) f.push("vlaggen als keuze");
  } else {
    if (q.question !== "Welke vlag hoort bij " + naam[id] + "?") f.push("vraagtekst");
    if (q.figuur) f.push("tekening");
    if (!q.keuzeVlaggen || Object.keys(q.keuzeVlaggen).sort().join() !== q.choices.slice().sort().join()) f.push("de knoppen");
    else if (q.choices.some(function(c) { return q.keuzeVlaggen[c].svg !== VL.vlaggen[idVan[c]].svg; })) f.push("een knop met de verkeerde vlag");
  }
  return f;
}
V.TOPO_VLAGGEN_DEFS.forEach(function(def) {
  var lijst = V.VLAG_LIJSTEN[def.id], combos = D.combinaties(def), mis = [], verwar = 0, kans = 0;
  eis(combos.length === 2 * lijst.length && def.minCorrect === combos.length, def.id + ": " + 2 * lijst.length + " combinaties, minCorrect gelijk");
  combos.forEach(function(c) {
    var o = def.onderdelen[c.o];
    for (var k = 0; k < 5; k++) {
      var q = D.maakMet(def, o, c.id), f = controleer(o, c.id, q, lijst);
      if (f.length) mis.push(def.id + "/" + o.richting + "/" + c.id + ": " + f.join(", "));
      var groep = S.lijktOp(c.id).filter(function(x) { return lijst.indexOf(x) >= 0; });
      if (groep.length) { kans++; if (q.choices.some(function(ch) { return groep.indexOf(idVan[ch]) >= 0; })) verwar++; }
    }
  });
  eis(mis.length === 0, def.id + ": elke combinatie een goede vraag (" + mis.slice(0, 5).join(" | ") + ")");
  eis(kans === 0 || verwar === kans, def.id + ": een vlag die erop lijkt als foute keuze, als die er is (" + verwar + " van " + kans + ")");
  var sl = D.sleutelsVanDef(def);
  eis(sl.length === lijst.length && sl.every(function(s) { return /^[A-Z]{3}\|v$/.test(s); }), def.id + ": per land een kennisitem (id|v)");
});

// mutanten
var def1 = V.TOPO_VLAGGEN_DEFS[0], o1 = def1.onderdelen[0], q1 = D.maakMet(def1, o1, "NLD");
var qm = JSON.parse(JSON.stringify(q1)); qm.figuur.svg = VL.vlaggen.LUX.svg;
eis(controleer(o1, "NLD", qm, l1).length > 0, "mutant: de vlag van Luxemburg bij Nederland wordt gevangen");
var q2 = D.maakMet(def1, def1.onderdelen[1], "NLD"), qm2 = JSON.parse(JSON.stringify(q2));
var fout2 = qm2.choices.filter(function(c) { return c !== qm2.answer; })[0];
qm2.choices[qm2.choices.indexOf(fout2)] = "Polen"; qm2.keuzeVlaggen.Polen = qm2.keuzeVlaggen[fout2]; delete qm2.keuzeVlaggen[fout2];
eis(controleer(def1.onderdelen[1], "NLD", qm2, l1).length > 0, "mutant: een foute keuze buiten de lijst (Polen in vl01) wordt gevangen");

console.log("test-topo-vlaggen: " + (fouten.length ? "FOUT" : "GOED") + ": " + (n - fouten.length) + " controles geslaagd, " + fouten.length + " mislukt");
fouten.forEach(function(f) { console.log("  - " + f); });
if (fouten.length) process.exit(1);
