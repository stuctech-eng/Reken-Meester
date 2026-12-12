// Vergelijkingstest Nederlandse geschiedenis (plan NT1 par. 11, voorwaarde van de audit): het gedrag van de kennis-motor voor
// geschiedenis blijft exact gelijk wanneer de motor algemener wordt (NT3). Met een vaste toevalsgenerator legt deze test vast: de
// kennisitems per vaardigheid, een reeks gekozen vragen met keuzes, antwoord, sleutel en uitleg met bron, de beheersing na een vast
// patroon van goede en foute antwoorden, de herhaling op latere dagen en itemsOk. Moet exact gelijk zijn aan de opname van vóór de
// wijziging (vergelijking-geschiedenis.json). Faalt de vergelijking: stoppen, geen verdere bouw op de gewijzigde motor.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik: node tools/kennis/test-vergelijking.mjs          (vergelijken)
//          node tools/kennis/test-vergelijking.mjs --opnemen (de opname maken; alleen vóór een wijziging aan de motor)

import fs from "fs";
import crypto from "crypto";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

var HIER = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HIER, "..", "..");
function laad(p) { return import(pathToFileURL(path.join(ROOT, p)).href); }
var OPNAME = path.join(HIER, "vergelijking-geschiedenis.json");

// vaste toevalsgenerator (mulberry32) in plaats van Math.random
var zaad = 20261212;
Math.random = function() { zaad |= 0; zaad = zaad + 0x6D2B79F5 | 0; var t = Math.imul(zaad ^ zaad >>> 15, 1 | zaad); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

var B = (await laad("src/core/kennis/geschiedenis-nl.js")).default;
var M = await laad("src/core/kennis/motor.js");
var VG = await laad("src/core/kennis/vaardigheden-geschiedenis.js");
var DEFS = VG.GESCH_NL_DEFS;

var uit = { sleutels: {}, vragen: [], telling: [], itemsOk: [] };
var motor = M.maakMotor(B);
motor.startSessie({}, "2026-12-01");
DEFS.forEach(function(d) { uit.sleutels[d.id] = motor.sleutelsVanDef(d); });
var dagen = ["2026-12-01", "2026-12-03", "2026-12-10", "2027-01-15"];
dagen.forEach(function(dag, di) {
  // een nieuwe sessie per dag, met de stand van de vorige
  var stand = motor.sessieItems();
  motor = M.maakMotor(B);
  motor.startSessie(JSON.parse(JSON.stringify(stand)), dag);
  DEFS.forEach(function(d, i) {
    for (var k = 0; k < 18; k++) {
      var q = motor.maak(d, DEFS);
      var goed = (k + i + di) % 4 !== 0;
      var rec = motor.opAntwoord(q, goed, "choice");
      uit.vragen.push([dag, d.id, q.question, q.answer, q.choices, q.kennis.sleutel, q.kennisUitleg, q.vanSkillId || "", motor.uitlegBijFout(q), JSON.stringify(rec)]);
    }
    uit.telling.push([dag, d.id, JSON.stringify(motor.itemTelling(d))]);
    uit.itemsOk.push([dag, d.id, motor.itemsOk(d), motor.aantalVragen(d)]);
  });
});
var tekst = JSON.stringify(uit);
var hash = crypto.createHash("sha256").update(tekst).digest("hex");

if (process.argv[2] === "--opnemen") {
  fs.writeFileSync(OPNAME, JSON.stringify({ hash: hash, vragen: uit.vragen.length, opname: uit }) + "\n");
  console.log("opname gemaakt: " + uit.vragen.length + " vragen, hash " + hash.slice(0, 16));
} else {
  var oud = JSON.parse(fs.readFileSync(OPNAME, "utf8"));
  if (oud.hash !== hash) {
    var a = oud.opname, verschil = [];
    ["sleutels", "vragen", "telling", "itemsOk"].forEach(function(k) { if (JSON.stringify(a[k]) !== JSON.stringify(uit[k])) verschil.push(k); });
    for (var i = 0; i < uit.vragen.length && verschil.length < 6; i++) if (JSON.stringify(a.vragen[i]) !== JSON.stringify(uit.vragen[i])) { verschil.push("vraag " + i + ": " + JSON.stringify(uit.vragen[i]).slice(0, 200)); break; }
    console.log("test-vergelijking: FOUT: geschiedenis gedraagt zich anders dan vóór de wijziging (" + verschil.join(" | ") + "). STOPPEN.");
    process.exit(1);
  }
  console.log("test-vergelijking: GOED: geschiedenis exact gelijk (" + uit.vragen.length + " vragen, beheersing, herhaling en bronregels; hash " + hash.slice(0, 16) + ")");
}
