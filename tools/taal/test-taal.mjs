// Tests voor Nederlandse taal, Spelling (plan NT1 par. 4, 5, 7 en 11), zonder browser.
// Drie controles op de werkwoordvormen (plan NT1 par. 4): (1) een tweede, onafhankelijke uitwerking van de regels hieronder (los van
// src/core/taal/regels.js); (2) vaste voorbeelden uit Team Taaladvies en Onze Taal; (3) een lijst met grensgevallen. Daarnaast:
// elke vorm staat in de OpenTaal-lijst (opentaal-vormen.txt), elke vraag is in orde, de uitleg noemt de juiste regel, en mutanten
// worden gevangen.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.

import fs from "fs";
import * as W from "../../src/core/taal/werkwoorden.js";
import * as R from "../../src/core/taal/regels.js";
import { maakMotor } from "../../src/core/taal/motor.js";
import * as VS from "../../src/core/taal/vaardigheden-spelling.js";

var n = 0, fouten = [];
function eis(ok, tekst) { n++; if (!ok) fouten.push(tekst); }

// ---------- (1) tweede uitwerking, onafhankelijk van regels.js ----------
// Werkwoorden met een voorvoegsel zonder ge- (eigen lijst, niet afgeleid uit de gegevens)
var ZONDER_GE = ["verbranden", "beantwoorden", "gebeuren", "verwachten", "betalen", "bestellen", "vertellen", "verdienen", "herhalen", "ontmoeten",
  "overleggen", "gebruiken", "verhuizen", "beloven", "geloven", "verklaren", "herkennen", "verbouwen"];
var SJ = ["lunchen"];
function tweedeStemloos(inf) {
  if (SJ.indexOf(inf) >= 0) return true;
  var r = inf.slice(0, -2);
  return /(ch|[tkfsp])$/.test(r);
}
function tweedeVt(inf, stam) {
  var uit = tweedeStemloos(inf) ? "te" : "de";
  return stam + uit;
}
function tweedeVd(inf, stam) {
  var ge = ZONDER_GE.indexOf(inf) >= 0 ? "" : "ge";
  var eind = /[td]$/.test(stam) ? "" : (tweedeStemloos(inf) ? "t" : "d");
  return ge + stam + eind;
}
function tweedePv(stam, persoon, inversie) {
  if (persoon === "ik" || (persoon === "jij" && inversie)) return stam;
  return /t$/.test(stam) ? stam : stam + "t";
}
// De infinitief moet uit de stam terug te maken zijn: + en, met de f/s weer v/z, een dubbele medeklinker na een korte klinker, of
// een enkele klinker in een open lettergreep
function infUitStam(stam, inf) {
  var kand = [stam + "en"];
  var basis = [stam];
  if (/f$/.test(stam)) basis.push(stam.slice(0, -1) + "v");
  if (/s$/.test(stam)) basis.push(stam.slice(0, -1) + "z");
  basis.forEach(function(b) {
    kand.push(b + "en");
    kand.push(b + b.slice(-1) + "en");
    var m = b.match(/^((?:.*[^aeiou])?)(aa|ee|oo|uu)([^aeiou])$/);
    if (m) kand.push(m[1] + m[2].charAt(0) + m[3] + "en");
  });
  return kand.indexOf(inf) >= 0;
}

var WW = W.WERKWOORDEN.map(function(r, i) { return R.werkwoord(r, i); });
var PER = {}; WW.forEach(function(w) { PER[w.inf] = w; });
WW.forEach(function(w) {
  eis(infUitStam(w.stam, w.inf), w.inf + ": de stam " + w.stam + " past bij de infinitief");
  if (!w.sterk) {
    eis(w.vt === tweedeVt(w.inf, w.stam), w.inf + ": verleden tijd " + w.vt + " = tweede uitwerking " + tweedeVt(w.inf, w.stam));
    eis(w.vd === tweedeVd(w.inf, w.stam), w.inf + ": voltooid deelwoord " + w.vd + " = tweede uitwerking " + tweedeVd(w.inf, w.stam));
    eis(R.kofschip(w.inf, w.klank) === tweedeStemloos(w.inf), w.inf + ": 't kofschip gelijk aan de tweede uitwerking");
  }
  eis(w.hulp === "h" || w.hulp === "z", w.inf + ": hulpwerkwoord hebben of zijn");
  [["ik", false], ["jij", false], ["hij", false], ["u", false], ["jij", true], ["hij", true], ["u", true]].forEach(function(p) {
    eis(R.persoonsvorm(w.stam, p[0], p[1]) === tweedePv(w.stam, p[0], p[1]), w.inf + ": persoonsvorm " + p[0] + (p[1] ? " (inversie)" : ""));
  });
});
eis(WW.length >= 60, "minstens 60 werkwoorden (" + WW.length + ")");
eis(new Set(WW.map(function(w) { return w.inf; })).size === WW.length, "geen dubbele werkwoorden");

// ---------- (2) vaste voorbeelden uit de bronnen ----------
// Team Taaladvies (worden, d/dt/t, werkwoorden vervoegen 1 en 2) en Onze Taal (Taalmaat d, t of dt)
var VOORBEELDEN = [
  ["worden", "ik", false, "word"], ["worden", "jij", false, "wordt"], ["worden", "hij", false, "wordt"], ["worden", "u", false, "wordt"],
  ["worden", "jij", true, "word"], ["worden", "hij", true, "wordt"], ["worden", "u", true, "wordt"],
  ["vinden", "jij", false, "vindt"], ["vinden", "jij", true, "vind"], ["vinden", "u", false, "vindt"], ["vinden", "u", true, "vindt"],
  ["antwoorden", "jij", false, "antwoordt"], ["antwoorden", "jij", true, "antwoord"],
];
VOORBEELDEN.forEach(function(v) { eis(R.persoonsvorm(PER[v[0]].stam, v[1], v[2]) === v[3], "voorbeeld uit de bron: " + v[0] + " " + v[1] + (v[2] ? " (inversie)" : "") + " = " + v[3]); });
eis(PER.lunchen.vt === "lunchte" && PER.leven.vt === "leefde" && PER.verhuizen.vt === "verhuisde" && PER.gebeuren.vd === "gebeurd" && PER.zetten.stam === "zet", "voorbeelden uit de bron: lunchte, leefde, verhuisde, gebeurd, ik zet");

// ---------- (3) grensgevallen ----------
eis(R.persoonsvorm("zet", "hij", false) === "zet" && R.persoonsvorm("wacht", "u", true) === "wacht", "stam op t: geen tweede t");
eis(R.persoonsvorm("red", "hij", false) === "redt" && R.persoonsvorm("wed", "hij", false) === "wedt", "stam op d: wel een t (redt, wedt)");
eis(PER.reizen.vt === "reisde" && PER.verven.vt === "verfde" && PER.vrezen.vt === "vreesde", "v en z: -de (reisde, verfde, vreesde)");
eis(PER.wachten.vt === "wachtte" && PER.antwoorden.vt === "antwoordde" && PER.verwachten.vt === "verwachtte", "stam op t of d: dubbele letter");
eis(PER.verwachten.vd === "verwacht" && PER.verbranden.vd === "verbrand" && PER.geloven.vd === "geloofd", "voorvoegsel: geen ge-");
eis(PER.branden.vd === "gebrand" && PER.zetten.vd === "gezet", "stam op t of d: niets erbij in het voltooid deelwoord");
eis(PER.overleggen.vt === "overlegde", "g staat niet in 't kofschip: overlegde");

// ---------- OpenTaal: elke vorm bestaat ----------
var OT = new Set(fs.readFileSync(new URL("./opentaal-vormen.txt", import.meta.url), "utf8").split("\n").filter(function(r) { return r && r.charAt(0) !== "#"; }));
WW.forEach(function(w) {
  var vormen = [w.inf, w.stam, R.stamT(w.stam), w.vt, w.vd].concat(w.sterk ? [] : [w.vt + "n"]);
  vormen.forEach(function(v) { eis(OT.has(v), w.inf + ": de vorm " + v + " staat in de OpenTaal-lijst"); });
});

// ---------- de vragen ----------
var M = maakMotor(W);
var DEFS = VS.SPELLING_DEFS;
var CONSTRUCTIES = { ts01: /^pv-/, ts02: /^pv-/, ts03: /^inv-/, ts04: /^vt-/, ts05: /^vd$/, ts06: /^pvvd-/, ts07: /^typ:(pv|inv)-/, ts08: /^typ:(vt-|vd$)/ };
eis(DEFS.map(function(d) { return d.id; }).join() === "ts01,ts02,ts03,ts04,ts05,ts06,ts07,ts08", "acht vaardigheden ts01 tot en met ts08");
DEFS.forEach(function(d) {
  var set = W.SETS[d.id] || [];
  eis(set.length > 0 && d.minCorrect === set.length, d.id + ": minCorrect " + d.minCorrect + " is het aantal combinaties (" + set.length + ")");
  eis(new Set(M.sleutelsVanDef(d)).size === set.length, d.id + ": elke combinatie een eigen kennisitem");
  eis((d.niveau || "B") === (d.id < "ts04" ? "B" : d.id < "ts07" ? "G" : "M"), d.id + ": niveau");
  var teksten = {};
  set.forEach(function(c) {
    var w = PER[c[0]], naam = d.id + " " + c[0] + " " + c[1];
    eis(!!w, naam + ": bekend werkwoord");
    if (!w) return;
    eis(CONSTRUCTIES[d.id].test(c[1]), naam + ": constructie past bij de vaardigheid");
    var c2 = c[1].replace("typ:", "");
    if (w.sterk) eis(/^(pv|inv)-/.test(c2), naam + ": een sterk werkwoord alleen in de tegenwoordige tijd");
    if (/^pvvd-/.test(c2)) eis(R.stamT(w.stam) !== w.vd, naam + ": persoonsvorm en deelwoord verschillen (" + w.vd + ")");
    var q = M.oefenvraag(c[0] + "|" + c[1]);
    eis(q.question.split("___").length === 2, naam + ": precies een open plek in de zin");
    eis(q.choices.indexOf(q.answer) >= 0 && new Set(q.choices).size === q.choices.length && q.choices.length >= 2 && q.choices.length <= 3, naam + ": 2 of 3 verschillende keuzes met het antwoord");
    eis(q.taalUitleg.indexOf(q.answer) >= 0 && q.taalUitleg.indexOf("Bron: ") > 0, naam + ": de uitleg noemt het antwoord en de bron");
    eis(!teksten[q.question], naam + ": de zin komt maar een keer voor in de vaardigheid");
    teksten[q.question] = 1;
    // de antwoorden opnieuw met de tweede uitwerking
    var p = c2.split("-"), verwacht;
    if (p[0] === "pv" || p[0] === "inv") verwacht = tweedePv(w.stam, p[1], p[0] === "inv");
    else if (c2 === "vt-ev") verwacht = tweedeVt(w.inf, w.stam);
    else if (c2 === "vt-mv") verwacht = tweedeVt(w.inf, w.stam) + "n";
    else if (c2 === "vd" || c2 === "pvvd-vd") verwacht = tweedeVd(w.inf, w.stam);
    else if (c2 === "pvvd-pv") verwacht = tweedePv(w.stam, "hij", false);
    eis(q.answer === verwacht, naam + ": antwoord " + q.answer + " = tweede uitwerking " + verwacht);
    // de regel in de uitleg (plan NT1 par. 4: ook de uitleg testen)
    if (p[0] === "pv" || p[0] === "inv") {
      var regel = p[1] === "ik" ? "stam-ik" : (p[1] === "jij" && p[0] === "inv") ? "stam-inversie-jij" : p[1] === "u" ? "stam-t-u" : "stam-t";
      eis(q.taalRegel === regel, naam + ": regel " + q.taalRegel + " = " + regel);
      if (/t$/.test(w.stam) && regel !== "stam-ik" && regel !== "stam-inversie-jij") eis(q.taalUitleg.indexOf("geen tweede t") >= 0, naam + ": uitleg noemt dat er geen tweede t komt");
      if (/d$/.test(w.stam) && q.answer !== w.stam) eis(q.taalUitleg.indexOf("eindigt op een d") >= 0, naam + ": uitleg noemt de stam op d");
    }
    if (/^vt-/.test(c2)) eis(q.taalUitleg.indexOf(tweedeStemloos(w.inf) ? "dus -te" : "dus -de") >= 0, naam + ": uitleg kiest -te of -de zoals de tweede uitwerking");
    if (c2 === "vd" || c2 === "pvvd-vd") eis((q.taalUitleg.indexOf("zonder ge-") >= 0) === (ZONDER_GE.indexOf(w.inf) >= 0), naam + ": uitleg over ge- klopt");
    // elke vraag kan getypt worden (schakelaar Kiezen | Typen, NT3); alleen Meesterschap (typ:) is altijd typen
    eis(q.inputType === "naam" && q.gradingRule === "naam_varianten" && q.namen.juist.length === 1 && q.namen.juist[0] === q.answer, naam + ": typen met het tekstvak");
    eis(q.namen.anderen.length === q.choices.length - 1 && q.namen.anderen.every(function(a) { return a.length === 1 && a[0] !== q.answer && q.choices.indexOf(a[0]) >= 0; }), naam + ": de foute vormen staan bij anderen (geen melding bijna goed)");
    eis((q.alleenTypen === true) === /^typ:/.test(c[1]), naam + ": alleenTypen alleen bij Meesterschap");
  });
});

// ---------- de schakelaar Kiezen | Typen (NT3) ----------
var IR = await import("../../src/core/inputResolve.js");
var AC = await import("../../src/core/answerCheck.js");
eis(IR.typingAvailableFor("nl_spelling") === true, "Spelling heeft de schakelaar Kiezen | Typen");
eis(/werkwoordsvorm/.test(AC.typeHint("nl_spelling")), "eigen uitleg onder de schakelaar");
var M2 = maakMotor(W);
M2.startSessie({}, "2026-12-12");
var dTs01 = DEFS[0], dTs07 = DEFS[6];
var q1 = M2.maak(dTs01, [dTs01]);
eis(IR.resolveInput("nl_spelling", "ts01", q1).inputType === "naam", "inputResolve: een vraag van ts01 is te typen");
eis(q1.kennis.typ === q1.kennis.sleutel.replace("|", "|typ:"), "getypt bij ts01: het typ-item van dezelfde vorm (" + q1.kennis.typ + ")");
var r1 = M2.opAntwoord(q1, true, "naam");
eis(r1.sleutel === q1.kennis.typ && r1.ook[0] === q1.kennis.sleutel && r1.opties === false, "getypt antwoord telt voor het typ-item en het keuze-item");
var r2 = M2.opAntwoord(M2.maak(dTs01, [dTs01]), true, "choice");
eis(r2.sleutel.indexOf("|typ:") < 0 && r2.opties === true, "gekozen antwoord telt alleen voor het keuze-item");
var q7 = M2.maak(dTs07, [dTs07]);
eis(q7.kennis.typ === undefined && q7.alleenTypen === true, "Meesterschap: altijd typen, het eigen typ-item");
// elk typ-item van ts01 tot en met ts06 bestaat als item van Meesterschap of is een nieuw, eigen item (geen botsing met keuze-items)
var keuzeSleutels = [];
DEFS.slice(0, 6).forEach(function(d) { keuzeSleutels = keuzeSleutels.concat(M.sleutelsVanDef(d)); });
eis(keuzeSleutels.every(function(s) { return s.indexOf("|typ:") < 0; }), "keuze-items hebben geen typ: in de sleutel");

// ---------- de sleutels ----------
var alle = [];
DEFS.forEach(function(d) { alle = alle.concat(M.sleutelsVanDef(d)); });
eis(alle.every(function(s) { return s.indexOf("nl:ww-") === 0; }), "alle kennisitems met voorvoegsel nl:ww-");
eis(new Set(alle).size === alle.length, "geen kennisitem in twee vaardigheden");

// ---------- mutanten ----------
function mutant(naam, wijzig, controle) {
  var kopie = { WERKWOORDEN: JSON.parse(JSON.stringify(W.WERKWOORDEN)), SETS: JSON.parse(JSON.stringify(W.SETS)), BRON: W.BRON };
  wijzig(kopie);
  eis(controle(kopie), "mutant gevangen: " + naam);
}
function rijVan(k, inf) { return k.WERKWOORDEN.find(function(r) { return r[0] === inf; }); }
mutant("verkeerde verleden tijd (verhuiste)", function(k) { rijVan(k, "verhuizen")[2] = "verhuiste"; }, function(k) { var r = rijVan(k, "verhuizen"); return r[2] !== tweedeVt(r[0], r[1]); });
mutant("ge- bij een voorvoegsel (geverwacht)", function(k) { rijVan(k, "verwachten")[3] = "geverwacht"; }, function(k) { var r = rijVan(k, "verwachten"); return r[3] !== tweedeVd(r[0], r[1]); });
mutant("verkeerde stam (wordt)", function(k) { rijVan(k, "worden")[1] = "wordt"; }, function(k) { var r = rijVan(k, "worden"); return !infUitStam(r[1], r[0]); });
mutant("sterk werkwoord in de verleden tijd", function(k) { k.SETS.ts04.push(["vinden", "vt-ev"]); }, function(k) { return k.SETS.ts04.some(function(c) { return PER[c[0]].sterk; }); });
mutant("vorm die niet bestaat", function(k) { rijVan(k, "lunchen")[2] = "lunchde"; }, function(k) { return !OT.has(rijVan(k, "lunchen")[2]); });

if (fouten.length) { console.log("FOUT (" + fouten.length + " van " + n + "):"); fouten.forEach(function(t) { console.log("  " + t); }); process.exit(1); }
console.log("test-taal: " + n + " controles goed");
