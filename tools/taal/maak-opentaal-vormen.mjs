// Maakt tools/taal/opentaal-vormen.txt: de werkwoordvormen uit werkwoorden.js die in de OpenTaal-woordenlijst staan (plan NT1 par. 8:
// alleen als hulpmiddel voor de tests, nooit boven de Woordenlijst). Gebruik: node tools/taal/maak-opentaal-vormen.mjs <pad naar wordlist.txt>
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
import fs from "fs";
import * as W from "../../src/core/taal/werkwoorden.js";
var lijst = new Set(fs.readFileSync(process.argv[2], "utf8").split("\n"));
var vormen = new Set();
W.WERKWOORDEN.forEach(function(r) {
  var stam = r[1], t = stam.slice(-1) === "t" ? stam : stam + "t";
  [r[0], stam, t, r[2], r[3]].concat(r[5] ? [] : [r[2] + "n"]).forEach(function(v) { vormen.add(v); });
});
var gevonden = Array.from(vormen).filter(function(v) { return lijst.has(v); }).sort();
var kop = "# Werkwoordvormen uit src/core/taal/werkwoorden.js die in de OpenTaal-woordenlijst staan.\n# Bron: OpenTaal, Nederlandse woordenlijst 2.20.23 (2023-03-10), https://github.com/OpenTaal/opentaal-wordlist\n# Licentie: Revised BSD License en/of CC BY 3.0 (OpenTaal). Alleen voor de tests.\n";
fs.writeFileSync(new URL("./opentaal-vormen.txt", import.meta.url), kop + gevonden.join("\n") + "\n");
console.log(gevonden.length + " van " + vormen.size + " vormen gevonden; ontbreekt: " + Array.from(vormen).filter(function(v) { return !lijst.has(v); }).join(", "));
