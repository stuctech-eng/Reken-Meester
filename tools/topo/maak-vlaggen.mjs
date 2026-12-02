// De vlaggen van de 50 landen van Europa voor de modus Vlaggen (vl01, vl02; plan T1 deel 4, par. 4.1). Alleen bouwomgeving.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik: node maak-vlaggen.mjs <map van het pakket flag-icons 7.6.0 (de map met flags/)> <uitvoermap>
// - de bron: flag-icons 7.6.0 (MIT), de SVG-bestanden; elk bestand met zijn SHA-256 in het register (id FI, bronnen.json);
// - per land (items/landen.js, de 50 van de modus Europa) de vlag 4:3 op de code alpha2 (kleine letters); Zwitserland en
//   Vaticaanstad 1:1 (hun vlag is vierkant, flags/1x1);
// - de SVG ongewijzigd (alleen de regeleinden weg); de app toont hem als afbeelding (data-URI), dus zonder scripts;
// - schrijft vlaggen/vlaggen-europa.js (de naam van het bestand geeft een eigen naam aan het stuk van de bundel); twee keer draaien geeft een byte-gelijk bestand.

import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { openBron } from "./bronnen/bron.mjs";

var HIER = path.dirname(fileURLToPath(import.meta.url));
var ROOT = path.resolve(HIER, "..", "..");
// vierkante vlaggen (officieel 1:1)
export var VIERKANT = ["CHE", "VAT"];

function fout(t) { throw new Error(t); }

export async function europaIds() {
  var L = (await import(pathToFileURL(path.join(ROOT, "src/core/topo/items/landen.js")).href)).LANDEN;
  return L.filter(function(l) { return l.feiten.werelddeel.waarde === "Europa" || l.feiten.modusEuropa.waarde === true; })
    .map(function(l) { return { id: l.id, a2: l.feiten.iso.alpha2.waarde.toLowerCase() }; })
    .sort(function(a, b) { return a.id < b.id ? -1 : 1; });
}

export async function bouw(fiMap) {
  var lijst = await europaIds(), uit = {};
  if (lijst.length !== 50) fout("vlaggen: 50 landen verwacht, kreeg " + lijst.length);
  lijst.forEach(function(l) {
    var vk = VIERKANT.indexOf(l.id) >= 0, bestand = "flags/" + (vk ? "1x1" : "4x3") + "/" + l.a2 + ".svg";
    var b = openBron(path.join(fiMap, bestand), "FI", bestand);
    var svg = b.buf.toString("utf8").replace(/\r?\n/g, "");
    if (svg.indexOf("<svg") !== 0 || /<script|\son[a-z]+=|javascript:|`/i.test(svg)) fout("vlaggen: onverwachte inhoud in " + bestand);
    uit[l.id] = { svg: svg, b: vk ? 1 : 4, h: vk ? 1 : 3 };
  });
  return uit;
}

export function tekst(v) {
  return "// GEGENEREERD door tools/topo/maak-vlaggen.mjs (flag-icons 7.6.0, MIT; SHA-256 in tools/topo/bronnen.json, id FI); niet met de hand bewerken.\n" +
    "// De vlaggen van de 50 landen van de modus Europa: per land (ISO alpha3) de SVG en de verhouding (b : h).\n" +
    "// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.\n" +
    "export default " + JSON.stringify({ bron: "FI", versie: "7.6.0", vlaggen: v }) + ";\n";
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  var v = await bouw(process.argv[2]);
  var uitMap = path.join(process.argv[3], "vlaggen");
  fs.mkdirSync(uitMap, { recursive: true });
  fs.writeFileSync(path.join(uitMap, "vlaggen-europa.js"), tekst(v));
  console.log("vlaggen: " + Object.keys(v).length + " landen");
}
