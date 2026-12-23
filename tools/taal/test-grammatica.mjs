// Test van de modus Grammatica (Nederlandse taal, plan NT1, fase NT7). Alleen Node.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik (vanuit de hoofdmap van de repo): node tools/taal/test-grammatica.mjs
// Controles:
//   - de gegevens (grammatica.js): vaste ids, item, 3 afleiders met reden, uitleg, bronnen (naam, url, datum, passage), vraagteksten
//     en keuzes uniek, alleen akkoord doet mee; de motor met alles op akkoord (sleutels nl:sc-, bronregel, kiezen);
//   - de modus in subjects.js: groep taal, geen kladblok, geen schakelaar Kiezen | Typen;
//   - persoonsvorm, onderwerp, lijdend en meewerkend voorwerp: alle keuzes staan letterlijk in de zin; het lijdend voorwerp begint niet met een voorzetsel; die/dat/wat en hun/hen/zij met drie keuzes en een gat;
//     dan/als met twee; ze (ook correct) staat nooit als afleider;
//   - mutanten.

import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

var HIER = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HIER, "..", "..");
function laad(p) { return import(pathToFileURL(path.join(ROOT, p)).href); }
var n = 0, fouten = [];
function eis(ok, t) { n++; if (!ok) fouten.push(t); }

var S = (await laad("src/core/taal/grammatica.js")).default;
var M = await laad("src/core/kennis/motor.js");
var VS = await laad("src/core/taal/vaardigheden-grammatica.js");
var SUB = await laad("src/core/subjects.js");
var IR = await laad("src/core/inputResolve.js");
var DEFS = VS.GRAMMATICA_DEFS;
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
    if (!/^gram-/.test(v.item || "")) f.push(w + ": item");
    if (STATUS.indexOf(v.status) < 0) f.push(w + ": status");
    if (v.status === "akkoord" && !(v.controle && v.controle.controleur)) f.push(w + ": akkoord zonder controle");
    var nodig = { feit: 3, drie: 2, twee: 1 }[v.soort];
    if (!nodig || !v.afleiders || v.afleiders.length !== nodig) f.push(w + ": soort en afleiders");
    (v.afleiders || []).forEach(function(a) { if (!a.tekst || !a.reden || a.tekst === v.antwoord) f.push(w + ": afleider " + a.tekst); });
    var keuzes = [v.antwoord].concat((v.afleiders || []).map(function(a) { return a.tekst; }));
    if (new Set(keuzes).size !== keuzes.length) f.push(w + ": keuzes niet uniek");
    if (!v.uitleg || v.uitleg.length < 20) f.push(w + ": uitleg");
    if (!v.bronnen || !v.bronnen.length) f.push(w + ": geen bron");
    (v.bronnen || []).forEach(function(b) { if (!b.naam || !/^https:\/\//.test(b.url || "") || !/^\d{4}-\d\d-\d\d$/.test(b.geraadpleegd || "") || !b.passage) f.push(w + ": bron onvolledig"); });
    if (v.typen || v.alleenTypen) f.push(w + ": Grammatica is kiezen");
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
    eis(q.kennis.sleutel === "nl:" + v.id + "|" + { feit: "f", drie: "d", twee: "k" }[v.soort] && q.choices.length === v.afleiders.length + 1 && q.inputType === "choice", v.id + ": sleutel, keuzes, kiezen");
    eis(/Bron: /.test(q.kennisUitleg) && q.kennisUitleg.indexOf("Canon") < 0, v.id + ": uitleg met bron");
    eis(IR.resolveInput("nl_grammatica", d.id, q).inputType === "choice", v.id + ": inputResolve kiezen");
    mo.opAntwoord(q, i % 3 !== 0, "choice");
  }
});
eis(Object.keys(gezien).length === F.vragen.length, "elke vraag komt voor");
var sub = SUB.getSubject("nl_grammatica");
eis(sub.group === "taal" && sub.geenKladblok === true && !sub.schrijfblok && sub.lader === VS.LADER_GRAMMATICA && sub.levels === 2, "subjects.js: modus in de groep taal");
eis(SUB.getSkillList("nl_grammatica").map(function(s) { return s.niveau; }).join() === "B,B,G,G,G,G", "niveaus B, B, G, G, G, G");
eis(IR.typingAvailableFor("nl_grammatica") === false, "geen schakelaar Kiezen | Typen");
eis(typeof (await VS.LADER_GRAMMATICA.laad()).maak === "function", "de echte bron laadt");

// ---------- grammatica-eigen controles ----------
S.vragen.forEach(function(v) {
  var keuzes = [v.antwoord].concat(v.afleiders.map(function(a) { return a.tekst; }));
  if (["gr01", "gr02", "gr05", "gr06"].indexOf(v.vaardigheid) >= 0) {
    var zin = v.vraag.replace(/^Wat is (de persoonsvorm|het onderwerp|het lijdend voorwerp|het meewerkend voorwerp)\? /, "");
    eis(zin !== v.vraag, v.id + ": vraagtekst past bij de vaardigheid");
    if (v.vaardigheid === "gr05") eis(!/^(in|op|naar|aan|voor|met|bij|van|uit|over|onder) /i.test(v.antwoord), v.id + ": een lijdend voorwerp begint nooit met een voorzetsel");
    eis(keuzes.every(function(k) { return zin.indexOf(k) >= 0; }), v.id + ": alle keuzes staan letterlijk in de zin");
  }
  if (v.vaardigheid === "gr03") eis(v.soort === "drie" && keuzes.slice().sort().join() === "dat,die,wat" && (v.vraag.match(/___/g) || []).length === 1, v.id + ": die, dat of wat met een gat");
  if (v.vaardigheid === "gr04") {
    eis((v.vraag.match(/___/g) || []).length === 1, v.id + ": een gat");
    var set = keuzes.map(function(k) { return k.toLowerCase(); }).sort().join();
    eis(set === "hen,hun,zij" || set === "als,dan", v.id + ": keuzes hun/hen/zij of dan/als");
    eis(keuzes.map(function(k) { return k.toLowerCase(); }).indexOf("ze") < 0, v.id + ": ze (ook goed) staat nooit als afleider");
  }
});

function mutant(naam, wijzig) { var k = JSON.parse(JSON.stringify(S)); wijzig(k); eis(controleer(k).length > 0, "mutant gevangen: " + naam); }
mutant("afleider gelijk aan antwoord", function(k) { k.vragen[0].afleiders[0].tekst = k.vragen[0].antwoord; });
mutant("bron zonder passage", function(k) { delete k.vragen[2].bronnen[0].passage; });
mutant("akkoord zonder controle", function(k) { k.vragen[1].status = "akkoord"; delete k.vragen[1].controle; });
mutant("typen bij Grammatica", function(k) { k.vragen[3].typen = ["x"]; });

if (fouten.length) { console.log("test-grammatica: FOUT: " + fouten.length + " van " + n + " mislukt"); fouten.slice(0, 30).forEach(function(t) { console.log("  - " + t); }); process.exit(1); }
console.log("test-grammatica: " + n + " controles goed");
