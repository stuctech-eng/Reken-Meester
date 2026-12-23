// Test van de modus Schrijven en het schrijfblok (Nederlandse taal, plan NT1, fase NT6). Alleen Node.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik (vanuit de hoofdmap van de repo): node tools/taal/test-schrijven.mjs
// Controles:
//   - de gegevens (schrijven.js): vaste ids, item, 3 afleiders met reden, uitleg, bronnen (naam, url, datum, passage), vraagteksten
//     en keuzes uniek, alleen akkoord doet mee; de motor met alles op akkoord (sleutels nl:sc-, bronregel, kiezen);
//   - de modus in subjects.js: groep taal, geen kladblok, wel het schrijfblok, geen schakelaar Kiezen | Typen;
//   - de tips van het schrijfblok: per regel een tekst die de tip geeft en een nette tekst die hem niet geeft; een nette brief
//     geeft geen enkele tip; afkortingen als bijv. aan het eind van een zin geven geen tip over het zinbegin;
//   - de goede antwoorden van de keuzevragen geven op het schrijfblok geen tip, de afleiders met een vormfout wel (de tips volgen
//     dezelfde regels als de vragen);
//   - mutanten.

import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

var HIER = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HIER, "..", "..");
function laad(p) { return import(pathToFileURL(path.join(ROOT, p)).href); }
var n = 0, fouten = [];
function eis(ok, t) { n++; if (!ok) fouten.push(t); }

var S = (await laad("src/core/taal/schrijven.js")).default;
var M = await laad("src/core/kennis/motor.js");
var VS = await laad("src/core/taal/vaardigheden-schrijven.js");
var SUB = await laad("src/core/subjects.js");
var IR = await laad("src/core/inputResolve.js");
var TP = await laad("src/components/schrijfblokTips.js");
var DEFS = VS.SCHRIJF_DEFS;
var STATUS = ["concept", "zelf gecontroleerd", "akkoord", "afgekeurd"];

function controleer(bron) {
  var f = [], ids = {}, teksten = {};
  var defIds = DEFS.map(function(d) { return d.id; });
  bron.vragen.forEach(function(v) {
    var w = v.id;
    if (ids[w]) f.push("vraag dubbel: " + w);
    ids[w] = 1;
    if (teksten[v.vraag]) f.push(w + ": vraagtekst dubbel");
    teksten[v.vraag] = 1;
    if (defIds.indexOf(v.vaardigheid) < 0) f.push(w + ": vaardigheid");
    if (!/^schrijf-/.test(v.item || "")) f.push(w + ": item");
    if (STATUS.indexOf(v.status) < 0) f.push(w + ": status");
    if (v.status === "akkoord" && !(v.controle && v.controle.controleur)) f.push(w + ": akkoord zonder controle");
    if (v.soort !== "feit" || !v.afleiders || v.afleiders.length !== 3) f.push(w + ": afleiders");
    (v.afleiders || []).forEach(function(a) { if (!a.tekst || !a.reden || a.tekst === v.antwoord) f.push(w + ": afleider " + a.tekst); });
    var keuzes = [v.antwoord].concat((v.afleiders || []).map(function(a) { return a.tekst; }));
    if (new Set(keuzes).size !== keuzes.length) f.push(w + ": keuzes niet uniek");
    if (!v.uitleg || v.uitleg.length < 20) f.push(w + ": uitleg");
    if (!v.bronnen || !v.bronnen.length) f.push(w + ": geen bron");
    (v.bronnen || []).forEach(function(b) { if (!b.naam || !/^https:\/\//.test(b.url || "") || !/^\d{4}-\d\d-\d\d$/.test(b.geraadpleegd || "") || !b.passage) f.push(w + ": bron onvolledig"); });
    if (v.typen || v.alleenTypen) f.push(w + ": Schrijven is kiezen");
  });
  return f;
}
var f0 = controleer(S);
eis(f0.length === 0, "gegevens: " + f0.join(" | "));
DEFS.forEach(function(d) { var a = S.vragen.filter(function(v) { return v.vaardigheid === d.id; }).length; eis(a === d.minCorrect, d.id + ": minCorrect = aantal (" + a + ")"); });
var echt = M.maakMotor(S);
eis(DEFS.reduce(function(t, d) { return t + echt.aantalVragen(d); }, 0) === S.vragen.filter(function(v) { return v.status === "akkoord"; }).length, "de motor telt alleen akkoord");

var F = JSON.parse(JSON.stringify(S));
F.vragen.forEach(function(v) { v.status = "akkoord"; v.controle = { controleur: "test", datum: "2026-12-23" }; });
var mo = M.maakMotor(F);
mo.startSessie({}, "2026-12-23");
var gezien = {};
DEFS.forEach(function(d) {
  for (var i = 0; i < d.minCorrect * 2; i++) {
    var q = mo.maak(d, DEFS), v = F.vragen.filter(function(x) { return x.id === q.kennis.id; })[0];
    gezien[v.id] = 1;
    eis(q.kennis.sleutel === "nl:" + v.id + "|f" && q.choices.length === 4 && q.inputType === "choice", v.id + ": sleutel, vier keuzes, kiezen");
    eis(/Bron: /.test(q.kennisUitleg) && q.kennisUitleg.indexOf("Canon") < 0, v.id + ": uitleg met bron");
    eis(IR.resolveInput("nl_schrijven", d.id, q).inputType === "choice", v.id + ": inputResolve kiezen");
    mo.opAntwoord(q, i % 3 !== 0, "choice");
  }
});
eis(Object.keys(gezien).length === F.vragen.length, "elke vraag komt voor");
var sub = SUB.getSubject("nl_schrijven");
eis(sub.group === "taal" && sub.geenKladblok === true && sub.schrijfblok === true && sub.lader === VS.LADER_SCHRIJVEN && sub.levels === 2, "subjects.js: modus met schrijfblok");
eis(SUB.getSkillList("nl_schrijven").map(function(s) { return s.niveau; }).join() === "B,B,G,G", "niveaus B, B, G, G");
eis(IR.typingAvailableFor("nl_schrijven") === false, "geen schakelaar Kiezen | Typen");
eis(typeof (await VS.LADER_SCHRIJVEN.laad()).maak === "function", "de echte bron laadt");

// ---------- de tips van het schrijfblok ----------
function ids(t) { return TP.tips(t).map(function(x) { return x.id; }); }
var NET = "Geachte heer Janssen,\n\nHartelijk dank voor uw brief van 3 mei. Graag maak ik een afspraak, bijv. in juni. Kunt u mij bellen?\n\nMet vriendelijke groet\n\nDick";
eis(ids(NET).length === 0, "een nette brief geeft geen tips (" + ids(NET).join() + ")");
eis(ids("").length === 0, "een leeg schrijfblok geeft geen tips");
var GEVALLEN = [
  ["aanhef-komma", "Geachte heer Janssen\nDank voor uw brief.", "Geachte heer Janssen,\nDank voor uw brief."],
  ["functie", "Geachte Burgemeester,\nDank voor uw brief.", "Geachte burgemeester,\nDank voor uw brief."],
  ["u-hoofdletter", "Hartelijk dank voor Uw brief.", "Hartelijk dank voor uw brief."],
  ["maand", "Uw brief van 3 Mei is binnen.", "Uw brief van 3 mei is binnen."],
  ["afkorting", "Tot ziens.\nmvg\nDick", "Tot ziens.\nMet vriendelijke groet\nDick"],
  ["afkorting", "Tot ziens.\nM.v.g.", "Tot ziens.\nVriendelijke groet"],
  ["u-en-je", "Kunt u mij laten weten of je de brief hebt?", "Kunt u mij laten weten of u de brief hebt?"],
  ["zinbegin", "Dank voor de brief. ik bel morgen.", "Dank voor de brief. Ik bel morgen."],
  ["spatie", "Dank voor  de brief.", "Dank voor de brief."],
  ["spatie-leesteken", "Kunt u bellen ?", "Kunt u bellen?"],
];
GEVALLEN.forEach(function(g) {
  eis(ids(g[1]).indexOf(g[0]) >= 0, "tip " + g[0] + " bij: " + g[1]);
  eis(ids(g[2]).indexOf(g[0]) < 0, "geen tip " + g[0] + " bij: " + g[2]);
});
eis(ids("U kunt mij bellen.").indexOf("u-hoofdletter") < 0, "U aan het begin van een zin is goed");
eis(ids("Mei is mooi. Dank.").indexOf("maand") < 0, "een maand aan het begin van een zin is goed");
eis(ids("Hoi Marja,\nKom je ook? Groetjes").indexOf("u-en-je") < 0, "alleen je geeft geen u-en-je-tip");
eis(ids("Geachte heer Janssen,\nDank, bijv. voor de foto's.").indexOf("zinbegin") < 0, "bijv. gevolgd door een kleine letter is geen nieuwe zin");
eis(TP.tips("Geachte Burgemeester\nDank voor Uw brief van 3 Mei.\nmvg").length >= 4, "meer fouten, meer tips");
// de tips volgen de regels van de vragen: goede antwoorden met een vorm geven geen tip, afleiders met een vormfout wel
var VORM = { "sc-burgemeester": [["Geachte burgemeester,", []]], "sc-bestuur": [["Geachte bestuursleden,", []]], "sc-janssen": [["Geachte heer Janssen,", []]],
  "sc-uw": [["Hartelijk dank voor uw brief van 3 mei.", []], ["Hartelijk dank voor Uw brief van 3 mei.", ["u-hoofdletter"]], ["Hartelijk dank voor uw brief van 3 Mei.", ["maand"]]],
  "sc-mix": [["Kunt u mij laten weten of u mijn brief hebt ontvangen?", []], ["Kunt u mij laten weten of je mijn brief hebt ontvangen?", ["u-en-je"]]],
  "sc-afkorting": [["Met vriendelijke groet", []], ["Mvg", ["afkorting"]], ["M.v.g.", ["afkorting"]], ["MVG", ["afkorting"]]],
  "sc-datum": [["Brief van 12 december 2026", []], ["Brief van 12 December 2026", ["maand"]]] };
Object.keys(VORM).forEach(function(id) {
  var v = S.vragen.filter(function(x) { return x.id === id; })[0];
  eis(!!v, "vraag " + id + " bestaat");
  VORM[id].forEach(function(p) {
    var keuze = p[0].replace(/^Brief van /, "");
    if (v) eis([v.antwoord].concat(v.afleiders.map(function(a) { return a.tekst; })).indexOf(keuze) >= 0, id + ": " + keuze + " is een keuze van de vraag");
    var g = ids(p[0]);
    eis(p[1].every(function(t) { return g.indexOf(t) >= 0; }) && (p[1].length > 0 || g.length === 0), id + ": schrijfblok bij " + p[0] + " geeft " + (p[1].join() || "geen tip") + " (" + g.join() + ")");
  });
});

function mutant(naam, wijzig) { var k = JSON.parse(JSON.stringify(S)); wijzig(k); eis(controleer(k).length > 0, "mutant gevangen: " + naam); }
mutant("afleider gelijk aan antwoord", function(k) { k.vragen[0].afleiders[0].tekst = k.vragen[0].antwoord; });
mutant("bron zonder passage", function(k) { delete k.vragen[2].bronnen[0].passage; });
mutant("akkoord zonder controle", function(k) { k.vragen[1].status = "akkoord"; delete k.vragen[1].controle; });
mutant("typen bij Schrijven", function(k) { k.vragen[3].typen = ["x"]; });

if (fouten.length) { console.log("test-schrijven: FOUT: " + fouten.length + " van " + n + " mislukt"); fouten.slice(0, 30).forEach(function(t) { console.log("  - " + t); }); process.exit(1); }
console.log("test-schrijven: " + n + " controles goed");
