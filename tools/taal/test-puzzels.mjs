// Test van de modus Woordpuzzels (Nederlandse taal, plan NT1, fase NT5). Alleen Node.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik (vanuit de hoofdmap van de repo): node tools/taal/test-puzzels.mjs
// Controles:
//   - de gegevens (puzzels.js): vaste ids, 3 afleiders met reden, uitleg, bronnen, vraagteksten uniek, keuzes uniek; elk item bestaat
//     in de taalbank en is daar akkoord; de bronnen zijn die van het taalbank-item;
//   - wp01: de hussel bevat precies de letters van het woord, is niet het woord zelf, de hint is de betekenis uit de taalbank, de
//     afleiders hebben andere letters; typen met het woord, niet verplicht;
//   - wp02: de uitdrukking uit de taalbank met precies een gat; het antwoord op die plaats geeft de uitdrukking terug; de betekenis
//     uit de taalbank; typen, niet verplicht;
//   - wp03: het synoniem uit de taalbank en het juiste aantal letters; altijd typen; elk goed antwoord bij typen heeft dat aantal
//     letters; de afleiders zijn geen goede antwoorden;
//   - de motor met alles op akkoord (sleutels nl:wp-, bronregel, typ-items, inputResolve), de modus in subjects.js, de schakelaar;
//   - mutanten.

import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

var HIER = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HIER, "..", "..");
function laad(p) { return import(pathToFileURL(path.join(ROOT, p)).href); }
var n = 0, fouten = [];
function eis(ok, t) { n++; if (!ok) fouten.push(t); }

var P = (await laad("src/core/taal/puzzels.js")).default;
var WB = (await laad("src/core/taal/woordenbank.js")).default;
var M = await laad("src/core/kennis/motor.js");
var VP = await laad("src/core/taal/vaardigheden-puzzels.js");
var SUB = await laad("src/core/subjects.js");
var IR = await laad("src/core/inputResolve.js");
var AC = await laad("src/core/answerCheck.js");
var DEFS = VP.PUZZEL_DEFS;
var STATUS = ["concept", "zelf gecontroleerd", "akkoord", "afgekeurd"];
function letters(w) { return w.toLowerCase().split("").sort().join(""); }
function klein(s) { return s.charAt(0).toLowerCase() + s.slice(1); }

function controleer(bron, bank) {
  var f = [], ids = {}, teksten = {}, items = {};
  bank.woorden.forEach(function(w) { items[w.id] = w; });
  bank.uitdrukkingen.forEach(function(u) { items[u.id] = u; });
  bron.vragen.forEach(function(v) {
    var w = v.id;
    if (ids[w]) f.push("vraag dubbel: " + w);
    ids[w] = 1;
    if (teksten[v.vraag]) f.push(w + ": vraagtekst dubbel");
    teksten[v.vraag] = 1;
    if (STATUS.indexOf(v.status) < 0) f.push(w + ": status");
    if (v.status === "akkoord" && !(v.controle && v.controle.controleur)) f.push(w + ": akkoord zonder controle");
    if (v.soort !== "feit" || !v.afleiders || v.afleiders.length !== 3) f.push(w + ": afleiders");
    (v.afleiders || []).forEach(function(a) { if (!a.tekst || !a.reden || a.tekst === v.antwoord) f.push(w + ": afleider " + a.tekst); });
    var keuzes = [v.antwoord].concat(v.afleiders.map(function(a) { return a.tekst; }));
    if (new Set(keuzes.map(function(k) { return k.toLowerCase(); })).size !== 4) f.push(w + ": keuzes niet uniek");
    if (!v.uitleg || v.uitleg.length < 20) f.push(w + ": uitleg");
    if (!v.typen || v.typen[0] !== v.antwoord) f.push(w + ": typen begint met het antwoord");
    (v.typen || []).forEach(function(t) { if (keuzes.slice(1).indexOf(t) >= 0) f.push(w + ": een afleider is ook goed bij typen"); });
    var it = items[v.item];
    if (!it) { f.push(w + ": item niet in de taalbank"); return; }
    if (it.status !== "akkoord") f.push(w + ": taalbank-item niet akkoord");
    if (JSON.stringify(v.bronnen) !== JSON.stringify(it.bronnen)) f.push(w + ": bronnen niet die van de taalbank");
    if (v.vaardigheid === "wp01") {
      var bet = klein(it.betekenis.replace(/\.$/, ""));
      if (v.antwoord !== it.lemma) f.push(w + ": wp01 antwoord");
      if (letters(v.hussel) !== letters(it.lemma) || v.hussel === it.lemma) f.push(w + ": wp01 hussel klopt niet");
      if (v.vraag !== "Husselwoord: " + v.hussel.toUpperCase() + ". Hint: " + bet + ".") f.push(w + ": wp01 vraag");
      v.afleiders.forEach(function(a) { if (letters(a.tekst) === letters(v.hussel)) f.push(w + ": wp01 afleider met dezelfde letters"); });
      if (v.alleenTypen) f.push(w + ": wp01 niet verplicht typen");
    } else if (v.vaardigheid === "wp02") {
      var m = /^Maak af: (.*)\. Betekenis: (.*)\.$/.exec(v.vraag);
      if (!m || m[1].split("___").length !== 2) f.push(w + ": wp02 een gat");
      else if (m[1].replace("___", v.antwoord) !== it.uitdrukking) f.push(w + ": wp02 met het antwoord is het niet de uitdrukking");
      if (!m || m[2] !== it.betekenis) f.push(w + ": wp02 betekenis niet uit de taalbank");
      if (v.alleenTypen) f.push(w + ": wp02 niet verplicht typen");
    } else if (v.vaardigheid === "wp03") {
      var syn = it.synoniemen && it.synoniemen[0] && it.synoniemen[0].woord;
      if (v.antwoord !== it.lemma || !syn) f.push(w + ": wp03 woord en synoniem");
      if (v.vraag !== "Kruiswoord: ouderwets woord voor " + syn + ", " + it.lemma.length + " letters, begint met " + it.lemma.charAt(0) + " en eindigt op " + it.lemma.slice(-1) + ".") f.push(w + ": wp03 vraag met letters");
      if (v.alleenTypen !== true) f.push(w + ": wp03 altijd typen");
      (v.typen || []).forEach(function(t) { if (t.length !== it.lemma.length || t.charAt(0) !== it.lemma.charAt(0) || t.slice(-1) !== it.lemma.slice(-1)) f.push(w + ": wp03 goed antwoord " + t + " past niet in het patroon"); });
      if (syn && v.typen.indexOf(syn) >= 0) f.push(w + ": wp03 het gewone woord uit de vraag telt als goed");
    } else f.push(w + ": vaardigheid");
  });
  return f;
}
var f0 = controleer(P, WB);
eis(f0.length === 0, "gegevens: " + f0.join(" | "));
DEFS.forEach(function(d) { var a = P.vragen.filter(function(v) { return v.vaardigheid === d.id; }).length; eis(a === d.minCorrect, d.id + ": minCorrect = aantal (" + a + ")"); });
var echt = M.maakMotor(P);
eis(DEFS.reduce(function(t, d) { return t + echt.aantalVragen(d); }, 0) === P.vragen.filter(function(v) { return v.status === "akkoord"; }).length, "de motor telt alleen akkoord");

var F = JSON.parse(JSON.stringify(P));
F.vragen.forEach(function(v) { v.status = "akkoord"; v.controle = { controleur: "test", datum: "2026-12-23" }; });
var mo = M.maakMotor(F);
mo.startSessie({}, "2026-12-23");
var gezien = {};
DEFS.forEach(function(d) {
  for (var i = 0; i < d.minCorrect * 2; i++) {
    var q = mo.maak(d, DEFS), v = F.vragen.filter(function(x) { return x.id === q.kennis.id; })[0];
    gezien[v.id] = 1;
    eis(q.kennis.sleutel === "nl:" + v.id + "|f" && q.kennis.typ === "nl:" + v.id + "|s", v.id + ": sleutels");
    eis(q.inputType === "naam" && q.namen.juist.join() === v.typen.join() && q.namen.anderen.length === 3, v.id + ": typen met het tekstvak");
    eis(/Bron: Onze Taal/.test(q.kennisUitleg), v.id + ": uitleg met bron");
    eis((q.alleenTypen === true) === (d.id === "wp03"), v.id + ": alleen Kruiswoord altijd typen");
    eis(IR.resolveInput("nl_puzzels", d.id, q).inputType === "naam", v.id + ": inputResolve");
    var rec = mo.opAntwoord(q, i % 4 !== 0, i % 2 ? "naam" : "choice");
    eis(rec.sleutel === (i % 2 ? q.kennis.typ : q.kennis.sleutel), v.id + ": beheersing");
  }
});
eis(Object.keys(gezien).length === F.vragen.length, "elke vraag komt voor");
var sub = SUB.getSubject("nl_puzzels");
eis(sub.group === "taal" && sub.geenKladblok === true && sub.lader === VP.LADER_PUZZELS && sub.levels === 3, "subjects.js: modus in de groep taal");
eis(SUB.getSkillList("nl_puzzels").map(function(s) { return s.niveau; }).join() === "B,G,M", "niveaus B, G, M");
eis(SUB.getSkillList("nl_puzzels").filter(function(s) { return s.typenNaam; }).map(function(s) { return s.id; }).join() === "wp01,wp02", "schakelaar bij wp01 en wp02");
eis(IR.typingAvailableFor("nl_puzzels") === true && /Husselwoord/.test(AC.typeHint("nl_puzzels")), "schakelaar Kiezen | Typen met eigen uitleg");
eis(typeof (await VP.LADER_PUZZELS.laad()).maak === "function", "de echte bron laadt");

function mutant(naam, wijzig) {
  var k = JSON.parse(JSON.stringify(P)), b = JSON.parse(JSON.stringify(WB));
  wijzig(k, b);
  eis(controleer(k, b).length > 0, "mutant gevangen: " + naam);
}
function eerste(k, vd) { return k.vragen.filter(function(x) { return x.vaardigheid === vd; })[0]; }
mutant("hussel met een letter te veel", function(k) { var v = eerste(k, "wp01"); v.hussel = v.hussel + "e"; });
mutant("wp02 verkeerd woord in het gat", function(k) { eerste(k, "wp02").antwoord = "hoofd"; eerste(k, "wp02").typen = ["hoofd"]; });
mutant("wp03 verkeerd aantal letters", function(k) { var v = eerste(k, "wp03"); v.vraag = v.vraag.replace(/, \d+ letters,/, ", 9 letters,"); });
mutant("wp03 goed antwoord buiten het patroon", function(k) { eerste(k, "wp03").typen.push("jool"); });
mutant("wp03 goed antwoord met ander aantal letters", function(k) { eerste(k, "wp03").typen.push("feestje"); });
mutant("taalbank-item niet akkoord", function(k, b) { b.woorden.forEach(function(w) { w.status = "concept"; }); });
mutant("andere bron dan de taalbank", function(k) { k.vragen[0].bronnen = [{ naam: "x", url: "https://x.nl", geraadpleegd: "2026-12-23", passage: "x" }]; });

if (fouten.length) { console.log("test-puzzels: FOUT: " + fouten.length + " van " + n + " mislukt"); fouten.slice(0, 30).forEach(function(t) { console.log("  - " + t); }); process.exit(1); }
console.log("test-puzzels: " + n + " controles goed");
