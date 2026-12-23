// Test van de modus Woordspelling (Nederlandse taal, plan NT1, fase NT8). Alleen Node.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik (vanuit de hoofdmap van de repo): node tools/taal/test-woordspelling.mjs
// Controles:
//   - de gegevens (woordspelling.js): vaste ids, soort twee met 1 afleider en reden, uitleg, bronnen met passage, vraagteksten uniek;
//   - ws01/ws02: het gat met ei/ij of au/ou geeft het antwoord terug, met de andere spelling de afleider; ws03: het gat en de delen;
//     ws01 tot en met ws03: de goede vorm staat in de OpenTaal-woordenlijst, de foute niet; typen met het woord, niet verplicht;
//   - ws04: de twee zinnen verschillen alleen in de hoofdletter van een woord, dat in de vraag staat; geen typen;
//   - ws05/ws06 (apostrof, trema): geen typen; goede vorm in OpenTaal, foute niet; het verschil is alleen de apostrof, het trema of
//     het koppelteken;
//   - de motor met alles op akkoord (sleutels nl:ws-, bronregel, typ-items, inputResolve), de modus in subjects.js, de schakelaar;
//   - mutanten.

import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

var HIER = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HIER, "..", "..");
function laad(p) { return import(pathToFileURL(path.join(ROOT, p)).href); }
var n = 0, fouten = [];
function eis(ok, t) { n++; if (!ok) fouten.push(t); }

var S = (await laad("src/core/taal/woordspelling.js")).default;
var M = await laad("src/core/kennis/motor.js");
var VW = await laad("src/core/taal/vaardigheden-woordspelling.js");
var SUB = await laad("src/core/subjects.js");
var IR = await laad("src/core/inputResolve.js");
var AC = await laad("src/core/answerCheck.js");
var DEFS = VW.WOORDSPELLING_DEFS;
var STATUS = ["concept", "zelf gecontroleerd", "akkoord", "afgekeurd"];
var OT_PAD = "/home/claude/werk/nt0/ext/opentaal-wordlist/wordlist.txt";
var OT = fs.existsSync(OT_PAD) ? new Set(fs.readFileSync(OT_PAD, "utf8").split("\n")) : null;
var PAAR = { ws01: ["ei", "ij"], ws02: ["au", "ou"] };

function controleer(bron) {
  var f = [], ids = {}, teksten = {};
  bron.vragen.forEach(function(v) {
    var w = v.id;
    if (ids[w]) f.push("vraag dubbel: " + w);
    ids[w] = 1;
    if (teksten[v.vraag]) f.push(w + ": vraagtekst dubbel");
    teksten[v.vraag] = 1;
    if (!/^ws-/.test(w)) f.push(w + ": id");
    if (STATUS.indexOf(v.status) < 0) f.push(w + ": status");
    if (v.status === "akkoord" && !(v.controle && v.controle.controleur)) f.push(w + ": akkoord zonder controle");
    if (v.soort !== "twee" || !v.afleiders || v.afleiders.length !== 1) { f.push(w + ": soort twee met 1 afleider"); return; }
    var a = v.afleiders[0];
    if (!a.tekst || !a.reden || a.tekst === v.antwoord) f.push(w + ": afleider");
    if (!v.uitleg || v.uitleg.length < 20) f.push(w + ": uitleg");
    if (!v.bronnen || !v.bronnen.length || v.bronnen.some(function(b) { return !b.naam || !/^https:\/\//.test(b.url) || !b.passage || !b.geraadpleegd; })) f.push(w + ": bronnen");
    if (v.vaardigheid === "ws05" || v.vaardigheid === "ws06") return;
    if (v.vaardigheid === "ws04") {
      if (v.typen) f.push(w + ": ws04 zonder typen");
      var x = v.antwoord.split(" "), y = a.tekst.split(" ");
      var d = x.map(function(t, i) { return t !== y[i] ? i : -1; }).filter(function(i) { return i >= 0; });
      if (x.length !== y.length || d.length !== 1 || x[d[0]].toLowerCase() !== y[d[0]].toLowerCase()) f.push(w + ": ws04 alleen de hoofdletter van een woord verschilt");
      else {
        var wd = x[d[0]].replace(/[.,]$/, ""), groot = wd.charAt(0).toUpperCase() + wd.slice(1), kl = wd.charAt(0).toLowerCase() + wd.slice(1);
        if (v.vraag !== "Welke zin is goed geschreven: " + groot + " of " + kl + "?") f.push(w + ": ws04 vraag noemt het woord");
      }
      return;
    }
    if (!v.typen || v.typen.length !== 1 || v.typen[0] !== v.antwoord) f.push(w + ": typen met het woord");
    if (v.alleenTypen) f.push(w + ": niet verplicht typen");
    if (OT && (!OT.has(v.antwoord) || OT.has(a.tekst))) f.push(w + ": goede vorm in OpenTaal, foute niet");
    if (PAAR[v.vaardigheid]) {
      var m = /^Hoe schrijf je het woord\? (.*)$/.exec(v.vraag), p = PAAR[v.vaardigheid];
      var gat = m && (m[1].match(/[a-z]*__[a-z]*/) || [])[0];
      if (!gat || m[1].split("__").length !== 2) { f.push(w + ": een gat"); return; }
      var goed = p.filter(function(k) { return gat.replace("__", k) === v.antwoord; });
      var fout = p.filter(function(k) { return gat.replace("__", k) === a.tekst; });
      if (goed.length !== 1 || fout.length !== 1 || goed[0] === fout[0]) f.push(w + ": het gat geeft antwoord en afleider");
    } else if (v.vaardigheid === "ws03") {
      var t = /^Hoe schrijf je het woord\? (.*___.*) \((\w+) \+ (\w+)\)$/.exec(v.vraag);
      if (!t || t[1].split("___").length !== 2) f.push(w + ": ws03 gat en delen");
      else if (v.antwoord.slice(-t[3].length) !== t[3] || a.tekst.slice(-t[3].length) !== t[3]) f.push(w + ": ws03 het tweede deel klopt");
      if (!/n$/.test(v.antwoord.slice(0, -(t ? t[3].length : 0))) === !/n$/.test(a.tekst.slice(0, -(t ? t[3].length : 0)))) f.push(w + ": ws03 verschil is de tussen-n");
    } else f.push(w + ": vaardigheid");
  });
  bron.vragen.forEach(function(v) {
    var w = v.id, a = v.afleiders && v.afleiders[0];
    if (v.vaardigheid !== "ws05" && v.vaardigheid !== "ws06") return;
    if (v.typen || v.alleenTypen) f.push(w + ": apostrof en trema zonder typen");
    if (!a || (OT && (!OT.has(v.antwoord) || OT.has(a.tekst)))) f.push(w + ": goede vorm in OpenTaal, foute niet");
    if (v.vaardigheid === "ws05" && !/^Hoe schrijf je het meervoud van \S+\?$/.test(v.vraag)) f.push(w + ": ws05 vraag");
    if (v.vaardigheid === "ws05" && a && a.tekst.replace("'", "") !== v.antwoord.replace("'", "")) f.push(w + ": ws05 verschil is alleen de apostrof");
    if (v.vaardigheid === "ws06" && (!/^Welke schrijfwijze is goed\? .*___/.test(v.vraag) || (a && a.tekst.normalize("NFD").replace(/[\u0300-\u036f-]/g, "") !== v.antwoord.normalize("NFD").replace(/[\u0300-\u036f-]/g, "")))) f.push(w + ": ws06 vraag met gat, verschil is alleen trema of koppelteken");
  });
  return f;
}
var f0 = controleer(S);
eis(f0.length === 0, "gegevens: " + f0.join(" | "));
eis(OT !== null, "OpenTaal-woordenlijst gevonden");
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
    eis(q.kennis.sleutel === "nl:" + v.id + "|k" && q.choices.length === 2, v.id + ": sleutel en twee keuzes");
    eis(/Bron: /.test(q.kennisUitleg) && q.kennisUitleg.indexOf("Canon") < 0, v.id + ": uitleg met bron");
    if (d.typen) {
      eis(q.kennis.typ === "nl:" + v.id + "|s" && q.inputType === "naam" && q.namen.juist.join() === v.antwoord && q.namen.anderen.length === 1, v.id + ": typen met het tekstvak");
      eis(!q.alleenTypen && IR.resolveInput("nl_woordspelling", d.id, q).inputType === "naam", v.id + ": inputResolve");
      var rec = mo.opAntwoord(q, i % 4 !== 0, i % 2 ? "naam" : "choice");
      eis(rec.sleutel === (i % 2 ? q.kennis.typ : q.kennis.sleutel), v.id + ": beheersing");
    } else {
      eis(!q.kennis.typ && IR.resolveInput("nl_woordspelling", d.id, q).inputType === "choice", v.id + ": hoofdletters kiezen");
      mo.opAntwoord(q, i % 3 !== 0, "choice");
    }
  }
});
eis(Object.keys(gezien).length === F.vragen.length, "elke vraag komt voor");
var sub = SUB.getSubject("nl_woordspelling");
eis(sub.id === "nl_woordspelling" && sub.group === "taal" && sub.geenKladblok === true && !sub.schrijfblok && sub.lader === VW.LADER_WOORDSPELLING && sub.levels === 2, "subjects.js: modus in de groep taal");
eis(SUB.getSkillList("nl_woordspelling").map(function(s) { return s.niveau; }).join() === "B,B,G,G,G,G", "niveaus B, B, G, G, G, G");
eis(SUB.getSkillList("nl_woordspelling").filter(function(s) { return s.typenNaam; }).map(function(s) { return s.id; }).join() === "ws01,ws02,ws03", "schakelaar bij ws01 tot en met ws03");
eis(IR.typingAvailableFor("nl_woordspelling") === true && /apostrof en trema blijven kiezen/.test(AC.typeHint("nl_woordspelling")), "schakelaar Kiezen | Typen met eigen uitleg");
eis(typeof (await VW.LADER_WOORDSPELLING.laad()).maak === "function", "de echte bron laadt");

function mutant(naam, wijzig) { var k = JSON.parse(JSON.stringify(S)); wijzig(k); eis(controleer(k).length > 0, "mutant gevangen: " + naam); }
function eerste(k, vd) { return k.vragen.filter(function(x) { return x.vaardigheid === vd; })[0]; }
mutant("ei/ij omgedraaid", function(k) { var v = eerste(k, "ws01"); var t = v.antwoord; v.antwoord = v.afleiders[0].tekst; v.afleiders[0].tekst = t; v.typen = [v.antwoord]; });
mutant("au/ou gat weg", function(k) { var v = eerste(k, "ws02"); v.vraag = v.vraag.replace("__", v.antwoord.indexOf("au") >= 0 ? "au" : "ou"); });
mutant("tussen-n zonder verschil", function(k) { var v = eerste(k, "ws03"); v.afleiders[0].tekst = v.antwoord.replace("n", "m"); });
mutant("hoofdletter in twee woorden", function(k) { var v = eerste(k, "ws04"); v.afleiders[0].tekst = v.afleiders[0].tekst.replace("Mijn", "mijn"); });
mutant("typen bij hoofdletters", function(k) { eerste(k, "ws04").typen = ["x"]; });
mutant("typen bij apostrof", function(k) { eerste(k, "ws05").typen = ["x"]; });
mutant("apostrof omgedraaid", function(k) { var v = eerste(k, "ws05"); var t = v.antwoord; v.antwoord = v.afleiders[0].tekst; v.afleiders[0].tekst = t; });
mutant("trema met ander woord", function(k) { eerste(k, "ws06").afleiders[0].tekst = "ruinen"; });
mutant("bron zonder passage", function(k) { delete k.vragen[2].bronnen[0].passage; });
mutant("akkoord zonder controle", function(k) { k.vragen[1].status = "akkoord"; delete k.vragen[1].controle; });
mutant("twee afleiders", function(k) { k.vragen[0].afleiders.push({ tekst: "x", reden: "y" }); });

if (fouten.length) { console.log("test-woordspelling: FOUT: " + fouten.length + " van " + n + " mislukt"); fouten.slice(0, 30).forEach(function(t) { console.log("  - " + t); }); process.exit(1); }
console.log("test-woordspelling: " + n + " controles goed");
