// De zes stukken van de grens van Europa en Azie als kennisbank-items (plan E1 par. 2.1, besluit E1-b; eu01). Alleen bouwomgeving.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik: node maak-grens-europa.mjs <map met de Natural Earth-bestanden> <uitvoermap>
// - 1 Oeralgebergte en 4 Kaukasus: soort kaartlijn (een berekende lijn): de waterscheiding uit HydroBASINS (grens-europa.mjs);
// - 2 de rivier de Oeral: Natural Earth rivers_lake_centerlines, naam "Ural" (2 features: de rivier en het stuwmeer van Iriklinski);
// - 3 de Kaspische Zee, 5 de Zwarte Zee: Natural Earth geography_marine_polys (ne_id);
// - 6 de Bosporus, de Zee van Marmara en de Dardanellen: een item uit drie vlakken van Natural Earth;
// - de namen: de gangbare Nederlandse namen (gelijk aan name_nl van Natural Earth); de Taalunie-lijst met overige namen was vanuit de
//   bouwomgeving niet bereikbaar (besluit Claude 01-12-2026, zoals bij de Waal);
// - controleert de ne_id's en namen in het bronbestand; schrijft items/grens-europa.js; twee keer draaien geeft een byte-gelijk bestand.

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { openBron } from "./bronnen/bron.mjs";
import { HYB_SHP } from "./grens-europa.mjs";

var HIER = path.dirname(fileURLToPath(import.meta.url));
var BRONNEN = JSON.parse(fs.readFileSync(path.join(HIER, "bronnen.json"), "utf8"));
var NEB = BRONNEN.register.ids.NE.bestanden, HYBB = BRONNEN.register.ids.HYB.bestanden;
var MARINE = "ne_10m_geography_marine_polys.geojson", RIVIEREN = "ne_10m_rivers_lake_centerlines.geojson";
var BESLUIT = "Claude 01-12-2026: de gangbare Nederlandse naam, gelijk aan name_nl van Natural Earth; de Taalunie-lijst met overige namen was vanuit de bouwomgeving niet bereikbaar";
// in de volgorde van de conventie E1-b (noord naar zuid)
export var STUKKEN = [
  { id: "grens-oeralgebergte", soort: "kaartlijn", naam: "Oeralgebergte", lijn: "oeral" },
  { id: "rivier-oeral", soort: "rivier", naam: "Oeral", rivier: "Ural", features: 2 },
  { id: "zee-kaspische-zee", soort: "zee", naam: "Kaspische Zee", zee: [[1159115461, "Caspian Sea"]] },
  { id: "grens-kaukasus", soort: "kaartlijn", naam: "Kaukasus", lijn: "kaukasus" },
  { id: "zee-zwarte-zee", soort: "zee", naam: "Zwarte Zee", zee: [[1159115171, "Black Sea"]] },
  { id: "zeestraat-bosporus-dardanellen", soort: "zeestraat", naam: "Bosporus en Dardanellen", zee: [[1159118835, "Bosporus"], [1159119181, "Sea of Marmara"], [1159119155, "Dardanelles"]] }
];

function fout(t) { throw new Error(t); }

export function bouw(neMap) {
  var mar = openBron(path.join(neMap, MARINE), "NE", MARINE), rv = openBron(path.join(neMap, RIVIEREN), "NE", RIVIEREN);
  var marine = JSON.parse(mar.buf.toString("utf8")).features, rivieren = JSON.parse(rv.buf.toString("utf8")).features;
  return STUKKEN.map(function(s, i) {
    var geo;
    if (s.lijn) geo = { bronId: "HYB", bestand: HYB_SHP, sha256: HYBB[HYB_SHP], sleutel: "lijn", waarde: s.lijn, crs: "EPSG:4326",
      afleiding: { script: "tools/topo/grens-europa.mjs", invoer: [{ bronId: "HYB", sha256: HYBB[HYB_SHP] }, { bronId: "HYB", sha256: HYBB["hybas_eu_lev06_v1c.dbf"] }, { bronId: "NE", sha256: NEB[RIVIEREN] }], regel: s.lijn === "oeral" ? "de oostrand van de regio eu van HydroBASINS, van de Baidaratsbaai tot bij de bron van de Oeral" : "de randen tussen de bekkens die naar het noorden (Koeban, Terek, Soelak, Samoer) en naar het zuiden (Zwarte Zee, Koera) afwateren" } };
    else if (s.rivier) {
      var n = rivieren.filter(function(f) { return f.properties.name === s.rivier; }).length;
      if (n !== s.features) fout("NE: " + n + " features " + s.rivier);
      geo = { bronId: "NE", bestand: RIVIEREN, sha256: NEB[RIVIEREN], sleutel: "name", waarde: s.rivier, features: s.features, crs: "EPSG:4326" };
    } else {
      s.zee.forEach(function(z) { var f = marine.filter(function(x) { return x.properties.ne_id === z[0]; }); if (f.length !== 1 || f[0].properties.name !== z[1]) fout("NE: geen " + z[1] + " met ne_id " + z[0]); });
      geo = { bronId: "NE", bestand: MARINE, sha256: NEB[MARINE], sleutel: "ne_id", waarden: s.zee.map(function(z) { return z[0]; }), crs: "EPSG:4326" };
    }
    return {
      id: s.id, soort: s.soort,
      naam: { waarde: s.naam, varianten: [], herkomst: "besluit", status: "vastgesteld", besluit: BESLUIT },
      feiten: { grensEuropa: { waarde: i + 1, herkomst: "besluit", status: "vastgesteld", besluit: "E1-b (plan E1 par. 2.1): stuk " + (i + 1) + " van 6 van de grens van Europa en Azie, van noord naar zuid" } },
      geometrie: { bron: geo, kaart: {} },
      relaties: []
    };
  });
}

export function tekst(items) {
  return "// GEGENEREERD door tools/topo/maak-grens-europa.mjs (Natural Earth en HydroBASINS, SHA-256 in tools/topo/bronnen.json); niet met de hand bewerken.\n" +
    "// De zes stukken van de grens van Europa en Azie (plan E1 par. 2.1, besluit E1-b), van noord naar zuid.\n" +
    "// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.\n" +
    "export var GRENS_EUROPA = " + JSON.stringify(items) + ";\n";
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  var items = bouw(process.argv[2]);
  var uit = path.join(process.argv[3], "items");
  fs.mkdirSync(uit, { recursive: true });
  fs.writeFileSync(path.join(uit, "grens-europa.js"), tekst(items));
  console.log("grens-europa: " + items.length + " items");
}
