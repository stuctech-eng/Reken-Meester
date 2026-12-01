// Tests voor de modus Europa, plan E1 (deel E1-1 en eu11). Alleen bouwomgeving, niet in de app.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik (vanuit de hoofdmap van de repo): node tools/topo/test-topo-europa.mjs [map met de Natural Earth-bestanden] [map met HydroBASINS]
// - de regio's: de landen per regio zijn precies de groepen van M49 (items/landen.js); samen 44; de kleine staten zijn er 7;
// - de kaart Europa: 50 landen als doel (de 44 en de 6 grensgevallen), Kosovo als achtergrond en geen doel, en geen Noord-Cyprus,
//   Krim of ander gebied als eigen vlak; met de NE-map ook: het standpunt van Nederland (Simferopol en Donetsk in Oekraine, Kyrenia
//   in Cyprus) in het bronbestand van de kaart;
// - de hoofdsteden: 48 items (zonder Nederland en Belgie) plus Brussel; elk een relatie hoofdstad-van naar een land van de modus,
//   met de naam van de Taalunie; byte-gelijk opnieuw te maken (met de NE-map);
// - per vaardigheid: elke combinatie (onderdeel, item) geeft een vraag; het antwoord staat in de keuzes; de keuzes zijn verschillend;
//   minCorrect is het aantal combinaties; geen Nederland in eu07; geen kleine staat in eu02 tot en met eu05;
// - aanwijzen begint ingezoomd (inzoomen), met dezelfde focus bij elke vraag van een onderdeel; eu01 (de grens) vanaf de hele kaart;
// - mutanten: een verkeerde regio en een hoofdstad in het verkeerde land worden gevangen;
// - eu11: de ligging (geheel of deels in Europa) is de verwachte tabel van plan E1 par. 2.2; de andere 43 landen geheel in Europa;
//   geen twijfel; byte-gelijk opnieuw te maken (met beide mappen); de punten op zee van het vlak Azie liggen op zee (in geen land);
//   een mutant (Georgie geheel in Azie) wordt gevangen;
// - E1-3: de kleine wereldkaart met de zeven werelddelen (keuze Dick 01-12-2026), in de volgorde van maak-werelddelen.mjs; met
//   beide mappen: byte-gelijk opnieuw te maken, en bekende plaatsen in het goede werelddeel (Turkije aan beide kanten, Moskou,
//   Jekaterinenburg, Nicosia, de Azoren, Groenland, Tsjoekotka ten oosten van 180 graden); een mutant (Turkije geheel in Azie)
//   wordt gevangen.

import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

var HIER = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HIER, "..", "..");
function laad(p) { return import(pathToFileURL(path.join(ROOT, p)).href); }
var NE = process.argv[2] || null, HYB = process.argv[3] || null;
var n = 0, fouten = [];
function eis(ok, t) { n++; if (!ok) fouten.push(t); }

var LANDEN = (await laad("src/core/topo/items/landen.js")).LANDEN;
var V = await laad("src/core/topo/vaardigheden-europa.js");
var D = await (await laad("src/core/topo/laden.js")).laadTopo(V.TOPO_EUROPA_KAARTEN);
var M49 = { west: "Western Europe", noord: "Northern Europe", zuid: "Southern Europe", oost: "Eastern Europe" };

// de regio's
function regioVan(lijst, r) { return LANDEN.filter(function(l) { return l.feiten.werelddeel.waarde === "Europa" && l.feiten.werelddeel.groep === M49[r]; }).map(function(l) { return l.id; }).sort(); }
function controleerRegio(regio) { return Object.keys(M49).filter(function(r) { return regio[r].slice().sort().join() !== regioVan(LANDEN, r).join(); }); }
eis(controleerRegio(V.REGIO).length === 0, "de regio's gelijk aan M49 (" + controleerRegio(V.REGIO).join(", ") + ")");
var alle = [].concat(V.REGIO.west, V.REGIO.noord, V.REGIO.zuid, V.REGIO.oost);
eis(alle.length === 44 && new Set(alle).size === 44, "samen 44 landen, geen dubbele");
eis(V.KLEINE_STATEN.length === 7 && V.KLEINE_STATEN.every(function(x) { return alle.indexOf(x) >= 0; }), "7 kleine staten, alle in een regio");
var mut = JSON.parse(JSON.stringify(V.REGIO)); mut.west.push("POL"); mut.oost = mut.oost.filter(function(x) { return x !== "POL"; });
eis(controleerRegio(mut).length === 2, "mutant: Polen in West-Europa wordt gevangen");

// de kaart
var K = D.kaart("europa"), landenLaag = D.laag("europa", "landen");
var doelen = landenLaag.items.map(function(x) { return x.id; }).sort();
var grens = LANDEN.filter(function(l) { return l.feiten.modusEuropa.waarde === true; }).map(function(l) { return l.id; });
eis(doelen.join() === alle.concat(grens).sort().join(), "de kaart: 50 landen als doel (de 44 en de 6 grensgevallen)");
var achter = K.achtergrond.map(function(a) { return a.id; });
eis(achter.indexOf("ne-KOS") >= 0 && doelen.indexOf("KOS") < 0, "Kosovo: achtergrond, geen doel");
eis(["ne-CYN", "ne-CNM", "ne-KAB", "ne-SOL"].every(function(x) { return achter.indexOf(x) < 0; }), "geen Noord-Cyprus of bufferzone als eigen vlak (standpunt Nederland)");
var cfg = JSON.parse(fs.readFileSync(path.join(HIER, "kaarten", "europa.json"), "utf8"));
eis(cfg.neLanden === "ne_10m_admin_0_countries_nld.geojson" && cfg.lon[1] === 68, "de configuratie: standpunt Nederland, tot 68 graden oost");
if (NE) {
  var nld = JSON.parse(fs.readFileSync(path.join(NE, cfg.neLanden), "utf8")).features;
  var MK = await import(pathToFileURL(path.join(HIER, "maak-hoofdsteden-europa.mjs")).href);
  function landVanPunt(p) { var f = nld.filter(function(x) { return MK.binnenLand(p, x.geometry); })[0]; return f ? f.properties.ADM0_A3 : null; }
  var punten = { Simferopol: [[34.10, 44.95], "UKR"], Donetsk: [[37.80, 48.0], "UKR"], Kyrenia: [[33.32, 35.33], "CYP"], Sukhumi: [[41.02, 43.0], "GEO"], Tiraspol: [[29.64, 46.84], "MDA"], Pristina: [[21.17, 42.66], "KOS"] };
  Object.keys(punten).forEach(function(k) { var x = landVanPunt(punten[k][0]); eis(x === punten[k][1], "standpunt Nederland: " + k + " in " + punten[k][1] + " (kreeg " + x + ")"); });
  var tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hoofdsteden-europa-"));
  var items = await MK.bouw(NE);
  eis(Buffer.from(MK.tekst(items)).equals(fs.readFileSync(path.join(ROOT, "src/core/topo/items/hoofdsteden-europa.js"))), "byte-gelijk: items/hoofdsteden-europa.js");
}

// de hoofdsteden
var HS = (await laad("src/core/topo/items/hoofdsteden-europa.js")).STEDEN_EUROPA;
eis(HS.length === 48, "48 hoofdsteden (zonder Nederland en Belgie)");
var rel = D.relaties("hoofdstad-van").filter(function(r) { return alle.concat(grens).indexOf(r.naar) >= 0; });
var perLand = {}; rel.forEach(function(r) { (perLand[r.naar] = perLand[r.naar] || []).push(r.van); });
eis(Object.keys(perLand).length === 50 && Object.keys(perLand).every(function(k) { return perLand[k].length === 1; }), "elk land van de modus precies een hoofdstad (49 plus Amsterdam voor Nederland)");
eis(perLand.BEL && perLand.BEL[0] === "stad-be-brussel", "Belgie: Brussel (het bestaande item)");
var verkeerd = HS.filter(function(h) { var l = LANDEN.filter(function(x) { return x.id === h.relaties[0].naar; })[0]; return !l || l.feiten.hoofdstad.waarde !== h.naam.waarde || h.feiten.land.waarde !== l.id; });
eis(verkeerd.length === 0, "elke hoofdstad heeft de naam van de Taalunie en het goede land (" + verkeerd.map(function(h) { return h.id; }).join(", ") + ")");
var hm = JSON.parse(JSON.stringify(HS)); hm[0].relaties[0].naar = "FRA";
eis(hm.filter(function(h) { var l = LANDEN.filter(function(x) { return x.id === h.relaties[0].naar; })[0]; return !l || l.feiten.hoofdstad.waarde !== h.naam.waarde; }).length === 1, "mutant: een hoofdstad bij het verkeerde land wordt gevangen");
eis(D.namenVan("stad-eu-kiev").indexOf("Kyiv") >= 0 && D.namenVan("BLR").indexOf("Belarus") >= 0, "varianten: Kyiv en Belarus");

// per vaardigheid
V.TOPO_EUROPA_DEFS.forEach(function(def) {
  var combos = D.combinaties(def), slecht = [], focus = {};
  combos.forEach(function(c) {
    var o = def.onderdelen[c.o], q;
    try { q = D.maakMet(def, o, c.id); } catch (e) { slecht.push(c.id + ": " + e.message); return; }
    if (q.choices.indexOf(q.answer) < 0 || new Set(q.choices).size !== q.choices.length || q.choices.length < (o.sjabloon === "status" ? 3 : def.id === "eu01" && o.sjabloon === "wijs-aan" ? 1 : 4)) slecht.push(c.id + ": keuzes " + q.choices.join("/"));
    if (q.kaart && o.sjabloon === "wijs-aan" && !o.vrijeStart) { if (!q.kaart.inzoomen) slecht.push(c.id + ": niet inzoomen"); focus[c.o] = focus[c.o] || JSON.stringify(q.kaart.focus); if (focus[c.o] !== JSON.stringify(q.kaart.focus)) slecht.push(c.id + ": andere focus"); }
  });
  eis(slecht.length === 0, def.id + ": elke combinatie geeft een goede vraag (" + slecht.slice(0, 5).join("; ") + ")");
  eis(combos.length === def.minCorrect, def.id + ": minCorrect " + def.minCorrect + " is het aantal combinaties " + combos.length);
});
var eu07 = V.TOPO_EUROPA_DEFS.filter(function(d) { return d.id === "eu07"; })[0];
eis(D.combinaties(eu07).every(function(c) { return c.id !== "NLD" && c.id !== "stad-nl-amsterdam"; }), "eu07: geen Nederland");
eis(["eu02", "eu03", "eu04", "eu05"].every(function(id) { var d = V.TOPO_EUROPA_DEFS.filter(function(x) { return x.id === id; })[0]; return D.combinaties(d).every(function(c) { return V.KLEINE_STATEN.indexOf(c.id) < 0; }); }), "eu02 tot en met eu05: geen kleine staat");

// eu01: de zes stukken van de grens op de kaart, in de volgorde van E1-b
var GR = (await laad("src/core/topo/items/grens-europa.js")).GRENS_EUROPA;
var opKaart = []; ["grens-zeeen", "grens-rivier", "grens-lijnen"].forEach(function(l) { opKaart = opKaart.concat(D.laag("europa", l).items.map(function(x) { return x.id; })); });
eis(GR.length === 6 && GR.every(function(g, i) { return g.feiten.grensEuropa.waarde === i + 1 && opKaart.indexOf(g.id) >= 0; }) && opKaart.length === 6, "eu01: zes stukken van de grens, alle op de kaart");

// E1-3: de werelddelen op de kleine wereldkaart
var WD = (await laad("src/core/topo/items/werelddelen.js")).WERELDDELEN;
var wdKaart = D.laag("wereld", "werelddelen").items.map(function(x) { return x.id; });
eis(WD.length === 7 && wdKaart.join() === WD.map(function(w) { return w.id; }).join() && WD.map(function(w) { return w.naam.waarde; }).join() === "Europa,Azië,Afrika,Noord-Amerika,Zuid-Amerika,Oceanië,Antarctica", "eu01: de zeven werelddelen op de kaart wereld, met hun namen");

// eu11
var LG = await laad("src/core/topo/afgeleid/europa-ligging.js");
var VERWACHT = { RUS: "deels", KAZ: "deels", TUR: "deels", GEO: "deels", AZE: "deels", ARM: "azie", CYP: "azie" };
function controleerLigging(lijst) { return lijst.filter(function(x) { return x.waarde !== (VERWACHT[x.id] || "europa"); }).map(function(x) { return x.id + " " + x.waarde; }); }
eis(LG.LIGGING_EUROPA.length === 50 && controleerLigging(LG.LIGGING_EUROPA).length === 0, "eu11: de ligging is de tabel van plan E1 par. 2.2 (" + controleerLigging(LG.LIGGING_EUROPA).join(", ") + ")");
eis(LG.LIGGING_EUROPA.every(function(x) { return !x.twijfel; }), "eu11: geen twijfel");
var lm = JSON.parse(JSON.stringify(LG.LIGGING_EUROPA)); lm.filter(function(x) { return x.id === "GEO"; })[0].waarde = "azie";
eis(controleerLigging(lm).length === 1, "mutant: Georgie geheel in Azie wordt gevangen");
var rus = LG.LIGGING_EUROPA.filter(function(x) { return x.id === "RUS"; })[0];
eis(rus.azieDeel > 0.74 && rus.azieDeel < 0.79, "eu11: Rusland ongeveer 77 procent in Azie (" + rus.azieDeel + ")");
var eu11 = V.TOPO_EUROPA_DEFS.filter(function(d) { return d.id === "eu11"; })[0];
eis(D.combinaties(eu11).every(function(c) { return V.GRENSLANDEN.indexOf(c.id) >= 0 || /^stad-eu-/.test(c.id); }), "eu11: alleen de grenslanden en hun hoofdsteden");
if (NE && HYB) {
  var ML = await import(pathToFileURL(path.join(HIER, "maak-europa-ligging.mjs")).href), GE = await import(pathToFileURL(path.join(HIER, "grens-europa.mjs")).href);
  eis(Buffer.from(ML.tekst(await ML.bouw(NE, HYB))).equals(fs.readFileSync(path.join(ROOT, "src/core/topo/afgeleid/europa-ligging.js"))), "byte-gelijk: afgeleid/europa-ligging.js");
  var MK2 = await import(pathToFileURL(path.join(HIER, "maak-hoofdsteden-europa.mjs")).href);
  var alleLanden = JSON.parse(fs.readFileSync(path.join(NE, "ne_10m_admin_0_countries_nld.geojson"), "utf8")).features;
  var opLand = [];
  ["kaspisch", "zwarteZee", "straten", "egeisch"].forEach(function(k) { GE.WATERPUNTEN[k].forEach(function(p) { var f = alleLanden.filter(function(x) { return MK2.binnenLand(p, x.geometry); })[0]; if (f) opLand.push(k + " " + p.join(",") + " in " + f.properties.ADM0_A3); }); });
  eis(opLand.length === 0, "de punten op zee van het vlak Azie liggen in geen land (" + opLand.join("; ") + ")");
  var MG = await import(pathToFileURL(path.join(HIER, "maak-grens-europa.mjs")).href);
  eis(Buffer.from(MG.tekst(MG.bouw(NE))).equals(fs.readFileSync(path.join(ROOT, "src/core/topo/items/grens-europa.js"))), "byte-gelijk: items/grens-europa.js");
  // E1-3: de werelddelen
  var MW = await import(pathToFileURL(path.join(HIER, "maak-werelddelen.mjs")).href);
  eis(Buffer.from(MW.tekst(MW.bouw(NE))).equals(fs.readFileSync(path.join(ROOT, "src/core/topo/items/werelddelen.js"))), "byte-gelijk: items/werelddelen.js");
  var eenheden = JSON.parse(fs.readFileSync(path.join(NE, MW.EENHEDEN), "utf8")).features, azie = ML.grens(NE, HYB).azie;
  var PLAATSEN = { "Edirne (Turkije, Europees deel)": [[26.56, 41.68], "Europe"], "Bursa (Turkije, Aziatisch deel)": [[29.06, 40.19], "Asia"], Moskou: [[37.62, 55.75], "Europe"], Jekaterinenburg: [[60.6, 56.84], "Asia"], Ankara: [[32.85, 39.93], "Asia"], Nicosia: [[33.36, 35.17], "Asia"], Tbilisi: [[44.79, 41.72], "Asia"], Reykjavik: [[-21.9, 64.14], "Europe"], Azoren: [[-25.67, 37.76], "Europe"], Kangerlussuaq: [[-50.7, 67.0], "North America"], Bogota: [[-74.07, 4.71], "South America"], Caïro: [[31.24, 30.04], "Africa"], Sydney: [[151.2, -33.87], "Oceania"], Jakarta: [[106.85, -6.2], "Asia"], "Tsjoekotka (oost van 180)": [[-174.5, 66.0], "Asia"], "Koningin Maudland": [[0, -80], "Antarctica"] };
  function deelVanPunt(V2, p) { return Object.keys(V2).filter(function(k) { return MK2.binnenLand(p, { type: "MultiPolygon", coordinates: V2[k] }); }); }
  var WV = MW.vlakken(eenheden, azie, LG.LIGGING_EUROPA), misPl = [];
  Object.keys(PLAATSEN).forEach(function(k) { var d = deelVanPunt(WV, PLAATSEN[k][0]); if (d.join() !== PLAATSEN[k][1]) misPl.push(k + ": " + (d.join("+") || "geen")); });
  eis(misPl.length === 0, "werelddelen: bekende plaatsen in het goede werelddeel (" + misPl.join("; ") + ")");
  var lm2 = JSON.parse(JSON.stringify(LG.LIGGING_EUROPA)); lm2.filter(function(x) { return x.id === "TUR"; })[0].waarde = "azie";
  eis(deelVanPunt(MW.vlakken(eenheden, azie, lm2), PLAATSEN["Edirne (Turkije, Europees deel)"][0]).join() === "Asia", "mutant: Turkije geheel in Azie wordt gevangen (Edirne)");
}

console.log("test-topo-europa: " + (fouten.length ? "FOUT" : "GOED") + ": " + (n - fouten.length) + " controles geslaagd, " + fouten.length + " mislukt");
fouten.forEach(function(f) { console.log("  - " + f); });
if (fouten.length) process.exit(1);
