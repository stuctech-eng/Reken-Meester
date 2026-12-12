// Test van de modus Woordenschat (Nederlandse taal, plan NT1, fase NT4). Alleen Node.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik (vanuit de hoofdmap van de repo): node tools/taal/test-woordenschat.mjs
// Controles:
//   - de gegevens (woordenschat.js): vaste ids, vaardigheid, 3 afleiders met reden, uitleg, bronnen (naam, url, datum, passage),
//     vraagteksten uniek, keuzes uniek; per vaardigheid de eigen vorm (wb01: het woord staat in de zin; wb02: het woord staat in de
//     zin en de uitleg zet het synoniem op die plaats; wb03: de uitdrukking; wb04: altijd typen, het antwoord is het woord);
//   - de taalbank (woordenbank.js): elk item van een vraag bestaat (woord of uitdrukking); de betekenis in de taalbank past bij de
//     vraag; een item staat op akkoord dan en slechts dan als alle vragen die het gebruiken akkoord zijn;
//   - alleen akkoord doet mee; de motor met alles op akkoord: sleutels "nl:wb-...", bronregel zonder Canon, wb04 altijd typen met
//     een eigen typ-item, de andere vaardigheden kiezen; inputResolve; geen schakelaar Kiezen | Typen;
//   - de modus in subjects.js; mutanten.

import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

var HIER = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HIER, "..", "..");
function laad(p) { return import(pathToFileURL(path.join(ROOT, p)).href); }
var n = 0, fouten = [];
function eis(ok, t) { n++; if (!ok) fouten.push(t); }

var D = (await laad("src/core/taal/woordenschat.js")).default;
var WB = (await laad("src/core/taal/woordenbank.js")).default;
var M = await laad("src/core/kennis/motor.js");
var VW = await laad("src/core/taal/vaardigheden-woordenschat.js");
var SUB = await laad("src/core/subjects.js");
var IR = await laad("src/core/inputResolve.js");
var DEFS = VW.WOORDENSCHAT_DEFS;
var STATUS = ["concept", "zelf gecontroleerd", "akkoord", "afgekeurd"];

function controleer(bron, bank) {
  var f = [], ids = {}, teksten = {}, items = {};
  bank.woorden.forEach(function(w) { items[w.id] = w; });
  (bank.uitdrukkingen || []).forEach(function(u) { items[u.id] = u; });
  var defIds = DEFS.map(function(d) { return d.id; });
  bron.vragen.forEach(function(v) {
    var w = v.id;
    if (ids[w]) f.push("vraag dubbel: " + w);
    ids[w] = 1;
    if (teksten[v.vraag]) f.push(w + ": vraagtekst dubbel");
    teksten[v.vraag] = 1;
    if (defIds.indexOf(v.vaardigheid) < 0) f.push(w + ": vaardigheid");
    if (STATUS.indexOf(v.status) < 0) f.push(w + ": status");
    if (v.status === "akkoord" && !(v.controle && v.controle.controleur && v.controle.datum)) f.push(w + ": akkoord zonder controle");
    if (v.soort !== "feit" || !v.afleiders || v.afleiders.length !== 3) f.push(w + ": soort en afleiders");
    (v.afleiders || []).forEach(function(a) { if (!a.tekst || !a.reden || a.tekst === v.antwoord) f.push(w + ": afleider " + a.tekst); });
    var keuzes = [v.antwoord].concat((v.afleiders || []).map(function(a) { return a.tekst; }));
    if (new Set(keuzes.map(function(k) { return k.toLowerCase(); })).size !== keuzes.length) f.push(w + ": keuzes niet uniek");
    if (!v.uitleg || v.uitleg.length < 20) f.push(w + ": uitleg");
    if (!v.bronnen || !v.bronnen.length) f.push(w + ": geen bron");
    (v.bronnen || []).forEach(function(b) { if (!b.naam || !/^https:\/\//.test(b.url || "") || !/^\d{4}-\d\d-\d\d$/.test(b.geraadpleegd || "") || !b.passage) f.push(w + ": bron onvolledig"); });
    var it = items[v.item];
    if (!it) { f.push(w + ": item " + v.item + " niet in de taalbank"); return; }
    var lemma = it.lemma || it.uitdrukking;
    if (v.vaardigheid === "wb01") {
      if (v.vraag.indexOf("Wat betekent " + lemma + "? ") !== 0) f.push(w + ": wb01 vraagvorm");
      if (v.vraag.slice(("Wat betekent " + lemma + "? ").length).toLowerCase().indexOf(lemma.slice(0, 4)) < 0) f.push(w + ": wb01: het woord staat niet in de zin");
      if (it.betekenis.toLowerCase().indexOf(v.antwoord.toLowerCase()) !== 0) f.push(w + ": wb01: betekenis in de taalbank past niet");
      if (v.typen) f.push(w + ": wb01 typen");
    }
    if (v.vaardigheid === "wb02") {
      var m = /^Welk woord kan hier in plaats van (\S+)\? (.*)$/.exec(v.vraag);
      if (!m || (" " + m[2].replace(/[?.]/g, " ") + " ").indexOf(" " + m[1] + " ") < 0) f.push(w + ": wb02: het woord staat niet in de zin");
      else if (v.uitleg.indexOf(m[2].replace(m[1], v.antwoord)) < 0) f.push(w + ": wb02: de uitleg zet het synoniem niet in de zin");
      if (!it.synoniemen || !it.synoniemen.length || v.antwoord.indexOf(it.synoniemen[0].woord) !== 0) f.push(w + ": wb02: synoniem in de taalbank past niet");
      if (it.synoniemen && it.synoniemen.length && it.synoniemen[0].voorbeeldzin !== (m && m[2])) f.push(w + ": wb02: synoniem zonder de zin als context");
    }
    if (v.vaardigheid === "wb03") {
      if (v.vraag !== "Wat betekent " + lemma + "?") f.push(w + ": wb03 vraagvorm");
      if (it.betekenis !== v.antwoord) f.push(w + ": wb03: betekenis in de taalbank past niet");
    }
    if (v.vaardigheid === "wb04") {
      if (v.antwoord !== lemma || !v.typen || v.typen[0] !== lemma || v.alleenTypen !== true) f.push(w + ": wb04: typen het woord");
      if (it.betekenis.toLowerCase().indexOf(v.vraag.replace(/^Welk bijna vergeten woord betekent: /, "").replace(/\?$/, "").toLowerCase()) !== 0) f.push(w + ": wb04: omschrijving past niet bij de taalbank");
    } else if (v.alleenTypen) f.push(w + ": alleenTypen buiten wb04");
  });
  Object.keys(items).forEach(function(id) {
    var gebruikt = bron.vragen.filter(function(v) { return v.item === id; });
    var it = items[id];
    if (STATUS.indexOf(it.status) < 0) f.push(id + ": status in de taalbank");
    if (gebruikt.length && (it.status === "akkoord") !== gebruikt.every(function(v) { return v.status === "akkoord"; })) f.push(id + ": status in de taalbank past niet bij de vragen");
    if (!gebruikt.length && it.status === "akkoord") f.push(id + ": akkoord zonder vraag");
  });
  return f;
}
var f0 = controleer(D, WB);
eis(f0.length === 0, "gegevens: " + f0.join(" | "));
DEFS.forEach(function(d) { var a = D.vragen.filter(function(v) { return v.vaardigheid === d.id; }).length; eis(a === d.minCorrect, d.id + ": minCorrect " + d.minCorrect + " = aantal " + a); });

var echt = M.maakMotor(D);
var akk = D.vragen.filter(function(v) { return v.status === "akkoord"; }).length;
eis(DEFS.reduce(function(t, d) { return t + echt.aantalVragen(d); }, 0) === akk, "de motor telt alleen akkoord (" + akk + ")");

var F = JSON.parse(JSON.stringify(D));
F.vragen.forEach(function(v) { v.status = "akkoord"; v.controle = { controleur: "test", datum: "2026-12-12" }; });
var mo = M.maakMotor(F);
mo.startSessie({}, "2026-12-12");
var gezien = {};
DEFS.forEach(function(d) {
  for (var i = 0; i < d.minCorrect * 2; i++) {
    var q = mo.maak(d, DEFS), v = F.vragen.filter(function(x) { return x.id === q.kennis.id; })[0];
    gezien[v.id] = 1;
    eis(q.kennis.sleutel === "nl:" + v.id + "|f" && q.choices.length === 4, v.id + ": sleutel en vier keuzes");
    eis(/Bron: Onze Taal/.test(q.kennisUitleg) && q.kennisUitleg.indexOf("Canon") < 0, v.id + ": uitleg met bron");
    var ir = IR.resolveInput("nl_woordenschat", d.id, q).inputType;
    if (d.id === "wb04") {
      eis(q.alleenTypen === true && q.inputType === "naam" && q.namen.juist[0] === q.answer && q.kennis.typ === "nl:" + v.id + "|s" && ir === "naam", v.id + ": altijd typen, eigen typ-item");
      var rec = mo.opAntwoord(q, i % 3 !== 0, "naam");
      eis(rec.sleutel === q.kennis.typ && rec.ook[0] === q.kennis.sleutel, v.id + ": getypt telt voor typ-item en keuze-item");
    } else {
      eis(q.inputType === "choice" && !q.alleenTypen && !q.kennis.typ && ir === "choice", v.id + ": kiezen");
      mo.opAntwoord(q, i % 3 !== 0, "choice");
    }
  }
});
eis(Object.keys(gezien).length === F.vragen.length, "elke vraag komt voor (" + Object.keys(gezien).length + ")");
eis(Object.keys(mo.sessieItems()).every(function(s) { return s.indexOf("nl:wb-") === 0; }), "alle sleutels met nl:wb-");

var sub = SUB.getSubject("nl_woordenschat");
eis(sub.group === "taal" && sub.geenKladblok === true && sub.lader === VW.LADER_WOORDENSCHAT && sub.levels === 3, "subjects.js: modus in de groep taal");
eis(SUB.getSkillList("nl_woordenschat").map(function(s) { return s.niveau; }).join() === "B,B,G,M", "niveaus B, B, G, M");
eis(IR.typingAvailableFor("nl_woordenschat") === false, "geen schakelaar Kiezen | Typen (wb04 is altijd typen)");
eis(typeof (await VW.LADER_WOORDENSCHAT.laad()).maak === "function", "de echte bron laadt");

function mutant(naam, wijzig) {
  var k = JSON.parse(JSON.stringify(D)), b = JSON.parse(JSON.stringify(WB));
  wijzig(k, b);
  eis(controleer(k, b).length > 0, "mutant gevangen: " + naam);
}
mutant("item ontbreekt in de taalbank", function(k) { k.vragen[0].item = "w-onbekend"; });
mutant("betekenis in taalbank anders", function(k, b) { b.woorden.filter(function(w) { return w.id === k.vragen[0].item; })[0].betekenis = "iets anders"; });
mutant("wb02: woord niet in de zin", function(k) { var v = k.vragen.filter(function(x) { return x.vaardigheid === "wb02"; })[0]; v.vraag = v.vraag.replace(/\? .*/, "? Een zin zonder het woord."); });
mutant("wb04 niet altijd typen", function(k) { var v = k.vragen.filter(function(x) { return x.vaardigheid === "wb04"; })[0]; delete v.alleenTypen; });
mutant("item akkoord, vraag niet", function(k, b) { var it = b.woorden.filter(function(w) { return w.id === k.vragen[0].item; })[0]; it.status = "akkoord"; k.vragen.forEach(function(v) { if (v.item === it.id) v.status = "zelf gecontroleerd"; }); });
mutant("afleider zonder reden", function(k) { k.vragen[5].afleiders[1].reden = ""; });

if (fouten.length) { console.log("test-woordenschat: FOUT: " + fouten.length + " van " + n + " mislukt"); fouten.slice(0, 30).forEach(function(t) { console.log("  - " + t); }); process.exit(1); }
console.log("test-woordenschat: " + n + " controles goed");
