// Test van de modus Taalgebruik en stijl (Nederlandse taal, plan NT1, fase NT3). Alleen Node.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik (vanuit de hoofdmap van de repo): node tools/taal/test-stijl.mjs
// Controles:
//   - de gegevens (stijl.js): vaste ids, taalbank-items (soort, kennissoort, versie, status), elke vraag met item, vaardigheid, soort,
//     afleiders met reden, uitleg en bronnen (naam, url, raadpleegdatum, passage); vraagteksten uniek; per vaardigheid de eigen vorm
//     (st01: alle keuzes met hetzelfde hoofdwoord; st02: twee zinnen; st03: het antwoord en de afleiders zijn woorden uit de zin, typen;
//     st04: de keuzes tautologie en pleonasme, de soort van het item past bij het antwoord);
//   - alleen vragen met de status akkoord doen mee;
//   - de motor (met alles op akkoord): bronregel zonder Canon, sleutels "nl:st-...", typen bij st03 met een eigen item "|s",
//     beheersing en herhaling; inputResolve en de schakelaar Kiezen | Typen;
//   - de modus in subjects.js (groep taal, lader, geen kladblok);
//   - mutanten: een fout in de gegevens wordt gevangen.

import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

var HIER = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HIER, "..", "..");
function laad(p) { return import(pathToFileURL(path.join(ROOT, p)).href); }
var n = 0, fouten = [];
function eis(ok, t) { n++; if (!ok) fouten.push(t); }

var S = (await laad("src/core/taal/stijl.js")).default;
var M = await laad("src/core/kennis/motor.js");
var VS = await laad("src/core/taal/vaardigheden-stijl.js");
var SUB = await laad("src/core/subjects.js");
var IR = await laad("src/core/inputResolve.js");
var AC = await laad("src/core/answerCheck.js");
var DEFS = VS.STIJL_DEFS;
var STATUS = ["concept", "zelf gecontroleerd", "akkoord", "afgekeurd"];

// ---------- de gegevens ----------
function controleer(bron) {
  var f = [], ids = {}, teksten = {}, items = {};
  bron.stijlfouten.forEach(function(it) {
    if (items[it.id]) f.push("item dubbel: " + it.id);
    items[it.id] = it;
    if (["pleonasme", "tautologie", "contaminatie"].indexOf(it.soort) < 0) f.push(it.id + ": soort");
    if (["regel", "woord", "toepassing"].indexOf(it.kennissoort) < 0) f.push(it.id + ": kennissoort");
    if (!(it.versie >= 1)) f.push(it.id + ": versie");
    if (it.versie > 1 && ["tekstcorrectie", "inhoudelijke correctie", "nieuw leerdoel"].indexOf(it.wijzigingscategorie) < 0) f.push(it.id + ": wijzigingscategorie");
    if (STATUS.indexOf(it.status) < 0) f.push(it.id + ": status");
  });
  var def = {};
  DEFS.forEach(function(d) { def[d.id] = d; });
  bron.vragen.forEach(function(v) {
    var w = v.id;
    if (ids[w]) f.push("vraag dubbel: " + w);
    ids[w] = 1;
    if (teksten[v.vraag]) f.push(w + ": vraagtekst dubbel");
    teksten[v.vraag] = 1;
    if (!def[v.vaardigheid]) f.push(w + ": vaardigheid");
    if (!items[v.item]) f.push(w + ": item " + v.item + " bestaat niet");
    if (items[v.item] && items[v.item].status !== v.status) f.push(w + ": status van vraag en item verschillen");
    if (STATUS.indexOf(v.status) < 0) f.push(w + ": status");
    if (v.status === "akkoord" && !(v.controle && v.controle.controleur && v.controle.datum)) f.push(w + ": akkoord zonder controle");
    var nodig = { feit: 3, twee: 1 }[v.soort];
    if (!nodig) f.push(w + ": soort " + v.soort);
    if (!v.afleiders || v.afleiders.length !== nodig) f.push(w + ": aantal afleiders");
    (v.afleiders || []).forEach(function(a) { if (!a.tekst || !a.reden || a.tekst === v.antwoord) f.push(w + ": afleider " + a.tekst); });
    var keuzes = [v.antwoord].concat((v.afleiders || []).map(function(a) { return a.tekst; }));
    if (new Set(keuzes.map(function(k) { return k.toLowerCase(); })).size !== keuzes.length) f.push(w + ": keuzes niet uniek");
    if (!v.uitleg || v.uitleg.length < 20) f.push(w + ": uitleg");
    if (!v.bronnen || !v.bronnen.length) f.push(w + ": geen bron");
    (v.bronnen || []).forEach(function(b) { if (!b.naam || !/^https:\/\//.test(b.url || "") || !/^\d{4}-\d\d-\d\d$/.test(b.geraadpleegd || "") || !b.passage || b.passage.length < 15) f.push(w + ": bron onvolledig (" + b.naam + ")"); });
    if (v.vaardigheid === "st01") {
      var hoofd = (/\(([^)]+)\)$/.exec(v.vraag) || [])[1];
      if (!hoofd || !keuzes.every(function(k) { return new RegExp(" " + hoofd + "$").test(k); })) f.push(w + ": st01: niet alle keuzes eindigen op het hoofdwoord");
      if (!/^Welke woordgroep is dubbelop\? \(/.test(v.vraag)) f.push(w + ": st01: vraagvorm");
    }
    if (v.vaardigheid === "st02") {
      if (v.soort !== "twee" || !/ Welke zin is goed\?$/.test(v.vraag)) f.push(w + ": st02: vorm");
      if (!keuzes.every(function(k) { return /^[A-Z].*\.$/.test(k); })) f.push(w + ": st02: keuzes zijn zinnen");
      if (items[v.item] && items[v.item].soort !== "contaminatie") f.push(w + ": st02: item is geen contaminatie");
      if (v.uitleg.indexOf("contaminatie") < 0) f.push(w + ": st02: uitleg noemt contaminatie");
    }
    if (v.vaardigheid === "st03") {
      var zin = v.vraag.replace(/^Welk woord kan weg\? /, "");
      var woorden = zin.replace(/[.,]/g, "").split(" ");
      if (!keuzes.every(function(k) { return woorden.indexOf(k) >= 0 || woorden.indexOf(k.charAt(0).toUpperCase() + k.slice(1)) >= 0; })) f.push(w + ": st03: keuze is geen woord uit de zin");
      if (!v.typen || v.typen.indexOf(v.antwoord) < 0) f.push(w + ": st03: typen zonder het antwoord");
      if (v.typen && v.typen.some(function(t) { return keuzes.indexOf(t) > 0; })) f.push(w + ": st03: een afleider is ook goed bij typen");
      var zonder = woorden.filter(function(x) { return x.toLowerCase() !== v.antwoord; });
      if (zonder.length !== woorden.length - 1) f.push(w + ": st03: het woord staat niet precies een keer in de zin");
    } else if (v.typen) f.push(w + ": typen buiten st03");
    if (v.vaardigheid === "st04") {
      if (v.soort !== "twee" || ["tautologie", "pleonasme"].indexOf(v.antwoord) < 0 || ["tautologie", "pleonasme"].indexOf(v.afleiders[0].tekst) < 0) f.push(w + ": st04: keuzes");
      if (items[v.item] && items[v.item].soort !== v.antwoord) f.push(w + ": st04: soort van het item past niet bij het antwoord");
      if (!/: tautologie of pleonasme\?$/.test(v.vraag)) f.push(w + ": st04: vraagvorm");
    }
  });
  return f;
}
var f0 = controleer(S);
eis(f0.length === 0, "gegevens: " + f0.join(" | "));
eis(S.vragen.length >= 30, "minstens 30 vragen (" + S.vragen.length + ")");
DEFS.forEach(function(d) { var a = S.vragen.filter(function(v) { return v.vaardigheid === d.id; }).length; eis(a === d.minCorrect, d.id + ": minCorrect " + d.minCorrect + " = aantal vragen " + a); });
eis(S.voorvoegsel === "nl:" && S.bronVorm === "lijst", "bron: voorvoegsel nl: en bronVorm lijst");

// ---------- alleen akkoord ----------
var echt = M.maakMotor(S);
var akkoord = S.vragen.filter(function(v) { return v.status === "akkoord"; }).length;
eis(DEFS.reduce(function(t, d) { return t + echt.aantalVragen(d); }, 0) === akkoord, "de motor telt alleen akkoord (" + akkoord + ")");

// ---------- de motor, met alles op akkoord ----------
function alsAkkoord(bron) {
  var k = JSON.parse(JSON.stringify(bron));
  k.vragen.forEach(function(v) { v.status = "akkoord"; v.controle = { controleur: "test", datum: "2026-12-12" }; });
  k.stijlfouten.forEach(function(it) { it.status = "akkoord"; });
  return k;
}
var F = alsAkkoord(S);
var mo = M.maakMotor(F);
mo.startSessie({ "Nederland": { n: 1 } }, "2026-12-12");
var gezien = {};
DEFS.forEach(function(d) {
  eis(mo.aantalVragen(d) === d.minCorrect, d.id + ": alle vragen in de motor");
  for (var i = 0; i < d.minCorrect * 2; i++) {
    var q = mo.maak(d, DEFS);
    var v = F.vragen.filter(function(x) { return x.id === q.kennis.id; })[0];
    gezien[v.id] = 1;
    eis(q.kennis.sleutel === "nl:" + v.id + "|" + (v.soort === "feit" ? "f" : "k"), v.id + ": sleutel " + q.kennis.sleutel);
    eis(q.choices.length === (v.soort === "feit" ? 4 : 2) && q.choices.indexOf(q.answer) >= 0, v.id + ": keuzes");
    eis(/Bron: /.test(q.kennisUitleg) && q.kennisUitleg.indexOf("Canon") < 0 && q.kennisUitleg.indexOf(v.bronnen[0].naam) >= 0, v.id + ": uitleg met bron, zonder Canon");
    eis(mo.uitlegBijFout(q) === q.kennisUitleg, v.id + ": uitleg bij fout");
    if (v.typen) {
      eis(q.inputType === "naam" && q.gradingRule === "naam_varianten" && q.namen.juist[0] === q.answer && q.namen.anderen.length === 3 && q.typHint === "Typ het woord" && !q.alleenTypen, v.id + ": typen met het tekstvak, niet verplicht");
      eis(q.kennis.typ === "nl:" + v.id + "|s", v.id + ": eigen typ-item");
      eis(IR.resolveInput("nl_stijl", d.id, q).inputType === "naam", v.id + ": inputResolve naam");
    } else {
      eis(q.inputType === "choice" && !q.kennis.typ, v.id + ": kiezen");
      eis(IR.resolveInput("nl_stijl", d.id, q).inputType === "choice", v.id + ": inputResolve kiezen");
    }
    var goed = i % 5 !== 0;
    var rec = mo.opAntwoord(q, goed, v.typen && i % 2 ? "naam" : "choice");
    if (v.typen && i % 2) eis(rec.sleutel === q.kennis.typ && rec.ook[0] === q.kennis.sleutel, v.id + ": getypt telt voor typ-item en keuze-item");
    else eis(rec.sleutel === q.kennis.sleutel, v.id + ": gekozen telt voor het keuze-item");
  }
});
eis(Object.keys(gezien).length === F.vragen.length, "elke vraag komt voor (" + Object.keys(gezien).length + " van " + F.vragen.length + ")");
eis(mo.sessieItems()["Nederland"] && mo.sessieItems()["Nederland"].n === 1, "sleutels van Topografie in dezelfde opslag blijven onaangetast");
eis(Object.keys(mo.sessieItems()).filter(function(s) { return s !== "Nederland"; }).every(function(s) { return s.indexOf("nl:st-") === 0; }), "alle nieuwe sleutels met nl:st-");
var tel = mo.itemTelling(DEFS[0]);
eis(tel && typeof tel === "object", "itemTelling werkt");

// ---------- de modus ----------
var sub = SUB.getSubject("nl_stijl");
eis(sub.id === "nl_stijl" && sub.group === "taal" && sub.geenKladblok === true && sub.lader === VS.LADER_STIJL && sub.levels === 2, "subjects.js: modus nl_stijl in de groep taal, met lader, zonder kladblok");
eis(SUB.getSkillList("nl_stijl").length === 4, "vier vaardigheden");
eis(IR.typingAvailableFor("nl_stijl") === true, "de schakelaar Kiezen | Typen (st03)");
eis(/Welk woord kan weg/.test(AC.typeHint("nl_stijl")), "eigen uitleg onder de schakelaar");
var sk = SUB.getSkillList("nl_stijl");
eis(sk.filter(function(s) { return s.typenNaam; }).map(function(s) { return s.id; }).join() === "st03", "alleen st03 met typenNaam");
eis(sk.map(function(s) { return s.niveau; }).join() === "B,B,G,G", "niveaus B, B, G, G");
var L = await VS.LADER_STIJL.laad();
eis(typeof L.maak === "function", "de echte bron laadt via kennis/laden.js");

// ---------- de woordenbank (formaat en kleine start; nog niet in gebruik) ----------
var WB = (await laad("src/core/taal/woordenbank.js")).default;
var wIds = {};
WB.woorden.forEach(function(w) {
  eis(/^w-[a-z]+$/.test(w.id) && !wIds[w.id] && w.id === "w-" + w.lemma, "woordenbank: vaste id " + w.id);
  wIds[w.id] = 1;
  ["lemma", "woordsoort", "betekenis", "register", "voorbeeldzin", "kennissoort", "status", "statusDatum"].forEach(function(k) { eis(typeof w[k] === "string" && w[k].length > 0, w.id + ": veld " + k); });
  ["synoniemen", "woordfamilie", "bronnen"].forEach(function(k) { eis(Array.isArray(w[k]), w.id + ": lijst " + k); });
  ["meervoud", "uitspraak", "verbuiging", "tegenstelling", "wijzigingscategorie"].forEach(function(k) { eis(k in w, w.id + ": ruimte voor " + k); });
  eis(w.synoniemen.every(function(s) { return s.woord && s.context && s.voorbeeldzin; }), w.id + ": synoniem met context en voorbeeldzin");
  eis(["neutraal", "formeel", "informeel", "ouderwets", "vaktaal"].indexOf(w.register) >= 0, w.id + ": register");
  eis(w.kennissoort === "woord" && w.versie >= 1 && STATUS.indexOf(w.status) >= 0, w.id + ": kennissoort, versie en status");
  eis(w.bronnen.length > 0 && w.bronnen.every(function(b) { return b.naam && /^https:\/\//.test(b.url) && b.geraadpleegd && b.passage; }), w.id + ": bron met passage");
  // de woorden van NT3 worden door geen vraag gebruikt en blijven concept; die van NT4 controleert test-woordenschat.mjs
  if (["w-pleonasme", "w-tautologie", "w-contaminatie", "w-verhaspeling"].indexOf(w.id) >= 0) eis(w.status === "concept", w.id + ": concept (geen vraag gebruikt het)");
});

// ---------- mutanten ----------
function mutant(naam, wijzig) {
  var k = JSON.parse(JSON.stringify(S));
  wijzig(k);
  eis(controleer(k).length > 0, "mutant gevangen: " + naam);
}
mutant("bron zonder passage", function(k) { delete k.vragen[0].bronnen[0].passage; });
mutant("afleider gelijk aan antwoord", function(k) { k.vragen[3].afleiders[0].tekst = k.vragen[3].antwoord; });
mutant("st01: ander hoofdwoord", function(k) { k.vragen[0].afleiders[0].tekst = "een dikke tak"; });
mutant("st03: woord niet uit de zin", function(k) { var v = k.vragen.filter(function(x) { return x.vaardigheid === "st03"; })[0]; v.afleiders[0].tekst = "huis"; });
mutant("st04: antwoord past niet bij het item", function(k) { var v = k.vragen.filter(function(x) { return x.vaardigheid === "st04"; })[0]; v.antwoord = v.antwoord === "tautologie" ? "pleonasme" : "tautologie"; v.afleiders[0].tekst = v.antwoord === "tautologie" ? "pleonasme" : "tautologie"; });
mutant("akkoord zonder controle", function(k) { k.vragen[1].status = "akkoord"; k.stijlfouten.forEach(function(it) { if (it.id === k.vragen[1].item) it.status = "akkoord"; }); delete k.vragen[1].controle; });
mutant("item bestaat niet", function(k) { k.vragen[2].item = "stijl-onbekend"; });

if (fouten.length) { console.log("test-stijl: FOUT: " + fouten.length + " van " + n + " mislukt"); fouten.slice(0, 30).forEach(function(t) { console.log("  - " + t); }); process.exit(1); }
console.log("test-stijl: " + n + " controles goed");
