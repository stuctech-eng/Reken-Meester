// Test van de modus Spreekwoorden (Nederlandse taal, plan NT1, fase NT9). Alleen Node.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik (vanuit de hoofdmap van de repo): node tools/taal/test-spreekwoorden.mjs
// Controles:
//   - de gegevens (spreekwoorden.js): vaste ids, soort feit met 3 afleiders en reden, keuzes uniek, uitleg, bronnen met passage,
//     vraagteksten uniek; per spreekwoord precies een vraag per vaardigheid, met dezelfde bronnen;
//   - sw01: de vraag noemt het spreekwoord; sw02: precies een gat, met het antwoord erin komt het spreekwoord terug, typen met het
//     woord, niet verplicht; sw03: het antwoord is het spreekwoord van het item, de afleiders zijn andere spreekwoorden uit de set;
//   - de motor met alles op akkoord (sleutels, bronregel, typ-items, inputResolve), de modus in subjects.js, de schakelaar;
//   - mutanten.

import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

var HIER = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HIER, "..", "..");
function laad(p) { return import(pathToFileURL(path.join(ROOT, p)).href); }
var n = 0, fouten = [];
function eis(ok, t) { n++; if (!ok) fouten.push(t); }

var S = (await laad("src/core/taal/spreekwoorden.js")).default;
var M = await laad("src/core/kennis/motor.js");
var VS = await laad("src/core/taal/vaardigheden-spreekwoorden.js");
var SUB = await laad("src/core/subjects.js");
var IR = await laad("src/core/inputResolve.js");
var AC = await laad("src/core/answerCheck.js");
var DEFS = VS.SPREEKWOORDEN_DEFS;
var STATUS = ["concept", "zelf gecontroleerd", "akkoord", "afgekeurd"];

function controleer(bron) {
  var f = [], ids = {}, teksten = {}, items = {};
  bron.vragen.forEach(function(v) {
    var w = v.id;
    if (ids[w]) f.push("vraag dubbel: " + w);
    ids[w] = 1;
    if (teksten[v.vraag]) f.push(w + ": vraagtekst dubbel");
    teksten[v.vraag] = 1;
    if (STATUS.indexOf(v.status) < 0) f.push(w + ": status");
    if (v.status === "akkoord" && !(v.controle && v.controle.controleur)) f.push(w + ": akkoord zonder controle");
    if (v.soort !== "feit" || !v.afleiders || v.afleiders.length !== 3) { f.push(w + ": soort feit met 3 afleiders"); return; }
    v.afleiders.forEach(function(a) { if (!a.tekst || !a.reden || a.tekst === v.antwoord) f.push(w + ": afleider " + a.tekst); });
    var keuzes = [v.antwoord].concat(v.afleiders.map(function(a) { return a.tekst; }));
    if (new Set(keuzes.map(function(k) { return k.toLowerCase(); })).size !== 4) f.push(w + ": keuzes niet uniek");
    if (!v.uitleg || v.uitleg.length < 20) f.push(w + ": uitleg");
    if (!v.bronnen || !v.bronnen.length || v.bronnen.some(function(b) { return !b.naam || !/^https:\/\//.test(b.url) || !b.passage || !b.geraadpleegd; })) f.push(w + ": bronnen");
    items[v.item] = items[v.item] || {};
    if (items[v.item][v.vaardigheid]) f.push(w + ": twee vragen van " + v.vaardigheid + " bij " + v.item);
    items[v.item][v.vaardigheid] = v;
    if (v.vaardigheid !== "sw02" && (v.typen || v.alleenTypen)) f.push(w + ": alleen Maak het af kan getypt worden");
  });
  var spreuken = {};
  Object.keys(items).forEach(function(it) { var x = items[it]; if (x.sw03) spreuken[x.sw03.antwoord] = it; });
  Object.keys(items).forEach(function(it) {
    var x = items[it];
    if (!x.sw01 || !x.sw02 || !x.sw03) { f.push(it + ": niet bij elke vaardigheid"); return; }
    var sw = x.sw03.antwoord;
    if (JSON.stringify(x.sw01.bronnen) !== JSON.stringify(x.sw03.bronnen) || JSON.stringify(x.sw02.bronnen) !== JSON.stringify(x.sw03.bronnen)) f.push(it + ": bronnen verschillen per vaardigheid");
    if (x.sw01.vraag !== "Wat betekent: " + sw.replace(/\.$/, "") + "?") f.push(it + ": sw01 noemt het spreekwoord");
    var m = /^Maak het spreekwoord af: (.*)$/.exec(x.sw02.vraag);
    if (!m || m[1].split("___").length !== 2 || m[1].replace("___", x.sw02.antwoord) !== sw) f.push(it + ": sw02 met het antwoord is het het spreekwoord");
    if (!x.sw02.typen || x.sw02.typen[0] !== x.sw02.antwoord || x.sw02.alleenTypen) f.push(it + ": sw02 typen met het woord, niet verplicht");
    x.sw02.afleiders.forEach(function(a) { if (m && m[1].replace("___", a.tekst) === sw) f.push(it + ": sw02 afleider geeft ook het spreekwoord"); });
    if (x.sw03.vraag.indexOf(sw.replace(/\.$/, "")) >= 0 || x.sw03.vraag.length > 125) f.push(it + ": sw03 situatie noemt het spreekwoord niet en is kort");
    x.sw03.afleiders.forEach(function(a) { if (!spreuken[a.tekst] || spreuken[a.tekst] === it) f.push(it + ": sw03 afleider is geen ander spreekwoord uit de set: " + a.tekst); });
    if (x.sw01.afleiders.some(function(a) { return Object.keys(items).some(function(j) { return items[j].sw01 && items[j].sw01.antwoord === a.tekst; }); })) f.push(it + ": sw01 afleider is de betekenis van een ander spreekwoord");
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
    eis(q.kennis.sleutel === "nl:" + v.id + "|f" && q.choices.length === 4, v.id + ": sleutel en vier keuzes");
    eis(/Bron: /.test(q.kennisUitleg) && q.kennisUitleg.indexOf("Canon") < 0, v.id + ": uitleg met bron");
    if (d.typen) {
      eis(q.kennis.typ === "nl:" + v.id + "|s" && q.inputType === "naam" && q.namen.juist.join() === v.typen.join() && q.namen.anderen.length === 3 && !q.alleenTypen, v.id + ": typen met het tekstvak");
      eis(IR.resolveInput("nl_spreekwoorden", d.id, q).inputType === "naam", v.id + ": inputResolve");
      var rec = mo.opAntwoord(q, i % 4 !== 0, i % 2 ? "naam" : "choice");
      eis(rec.sleutel === (i % 2 ? q.kennis.typ : q.kennis.sleutel), v.id + ": beheersing");
    } else {
      eis(!q.kennis.typ && IR.resolveInput("nl_spreekwoorden", d.id, q).inputType === "choice", v.id + ": kiezen");
      mo.opAntwoord(q, i % 3 !== 0, "choice");
    }
  }
});
eis(Object.keys(gezien).length === F.vragen.length, "elke vraag komt voor");
var sub = SUB.getSubject("nl_spreekwoorden");
eis(sub.id === "nl_spreekwoorden" && sub.group === "taal" && sub.geenKladblok === true && !sub.schrijfblok && sub.lader === VS.LADER_SPREEKWOORDEN && sub.levels === 2, "subjects.js: modus in de groep taal");
eis(SUB.getSkillList("nl_spreekwoorden").map(function(s) { return s.niveau; }).join() === "B,G,G", "niveaus B, G, G");
eis(SUB.getSkillList("nl_spreekwoorden").filter(function(s) { return s.typenNaam; }).map(function(s) { return s.id; }).join() === "sw02", "schakelaar alleen bij sw02");
eis(IR.typingAvailableFor("nl_spreekwoorden") === true && /Maak het af/.test(AC.typeHint("nl_spreekwoorden")), "schakelaar Kiezen | Typen met eigen uitleg");
eis(typeof (await VS.LADER_SPREEKWOORDEN.laad()).maak === "function", "de echte bron laadt");

function mutant(naam, wijzig) { var k = JSON.parse(JSON.stringify(S)); wijzig(k); eis(controleer(k).length > 0, "mutant gevangen: " + naam); }
function eerste(k, vd) { return k.vragen.filter(function(x) { return x.vaardigheid === vd; })[0]; }
mutant("sw02 verkeerd woord", function(k) { var v = eerste(k, "sw02"); v.antwoord = "x"; v.typen = ["x"]; });
mutant("sw02 afleider gelijk aan het gat", function(k) { var v = eerste(k, "sw02"); v.afleiders[0].tekst = v.antwoord.toUpperCase() + " "; v.afleiders[0].tekst = v.antwoord; });
mutant("sw03 afleider buiten de set", function(k) { eerste(k, "sw03").afleiders[0].tekst = "Oost west, thuis best."; });
mutant("sw01 afleider is betekenis van een ander", function(k) { var a = k.vragen.filter(function(x) { return x.vaardigheid === "sw01"; }); a[0].afleiders[0].tekst = a[1].antwoord; });
mutant("andere bron bij een vaardigheid", function(k) { eerste(k, "sw03").bronnen = [{ naam: "x", url: "https://x.nl", geraadpleegd: "2026-12-23", passage: "x" }]; });
mutant("typen bij sw01", function(k) { eerste(k, "sw01").typen = ["x"]; });
mutant("akkoord zonder controle", function(k) { k.vragen[1].status = "akkoord"; delete k.vragen[1].controle; });
mutant("vraagtekst dubbel", function(k) { k.vragen[3].vraag = k.vragen[0].vraag; });

if (fouten.length) { console.log("test-spreekwoorden: FOUT: " + fouten.length + " van " + n + " mislukt"); fouten.slice(0, 30).forEach(function(t) { console.log("  - " + t); }); process.exit(1); }
console.log("test-spreekwoorden: " + n + " controles goed");
