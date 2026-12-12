// Test van de motor en de sessie van Kennis & Geschiedenis (plan G1 par. 6 en 8.1; G1 technisch onderzoek par. 7.3). Alleen Node.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik (vanuit de hoofdmap van de repo): node tools/kennis/test-geschiedenis-sessie.mjs
// Controles (met de testgegevens van fixture.mjs, een vraag per status):
//   - een vraag met de status concept, zelf gecontroleerd of afgekeurd komt nooit in een sessie, ook niet in de telling;
//   - een vraag met de status akkoord wordt gemaakt (keuzes, kiezen, uitleg met bron), beantwoord, opgeslagen in save.topo.items
//     met de sleutel "gs:<id>|<letter>" en via beheersing.js opnieuw ingepland voor herhaling;
//   - de bestaande sleutels van Topografie in dezelfde opslag blijven onaangetast;
//   - "eerder": 2 keuzes;
//   - de modus in subjects.js: groep kennis, lader, geen kladblok, de haken van de vaardigheden; de echte bron laadt via laden.js.

import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { maakFixture } from "./fixture.mjs";

var HIER = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HIER, "..", "..");
function laad(p) { return import(pathToFileURL(path.join(ROOT, p)).href); }
var n = 0, fouten = [];
function eis(ok, t) { n++; if (!ok) fouten.push(t); }

var B = (await laad("src/core/kennis/geschiedenis-nl.js")).default;
var M = await laad("src/core/kennis/motor.js");
var BH = await laad("src/core/topo/beheersing.js");
var VT = await laad("src/core/voortgang.js");
var SAVE = await laad("src/core/save.js");
var SUB = await laad("src/core/subjects.js");
var VG = await laad("src/core/kennis/vaardigheden-geschiedenis.js");

var F = maakFixture(B);
var motor = M.maakMotor(F);
var DEFS = VG.GESCH_NL_DEFS;
var gs01 = DEFS[0], gs02 = DEFS[1];

// alleen akkoord
var TOPO = { "NL-ZH|a": "3.0.2.1.5.1.0.5", "DEU|v": "1.0.1.1.4.1.0.4" };
motor.startSessie(TOPO, "2026-12-08");
var gezien = {};
for (var i = 0; i < 200; i++) { var q = motor.maak(i % 2 ? gs02 : gs01, DEFS); gezien[q.kennis.id] = 1; }
eis(Object.keys(gezien).sort().join() === "t-akkoord-1,t-akkoord-2,t-akkoord-3,t-eerder", "alleen de vragen met status akkoord komen in de sessie (gezien: " + Object.keys(gezien).sort().join() + ")");
eis(motor.sleutelsVanDef(gs01).join() === "gs:t-akkoord-1|f,gs:t-akkoord-2|f", "de kennisitems van gs01: alleen akkoord, met voorvoegsel gs:");
eis(motor.sleutelsVanDef(gs02).join() === "gs:t-akkoord-3|f,gs:t-eerder|e", "de kennisitems van gs02 (eerder: letter e)");
eis(motor.aantalVragen(gs01) === 2 && motor.aantalVragen(gs02) === 2, "het aantal vragen telt alleen akkoord");

// een vraag maken en beantwoorden
var m2 = M.maakMotor(F);
m2.startSessie(TOPO, "2026-12-08");
var q1 = m2.maak(gs01, DEFS);
eis(q1.choices.length === 4 && q1.choices.indexOf(q1.answer) >= 0 && new Set(q1.choices).size === 4, "4 verschillende keuzes met het antwoord");
eis(q1.inputType === "choice" && q1.gradingRule === "choice_exact", "altijd kiezen");
eis(/^Testuitleg .*Bron: Canon van Nederland, venster De watersnood; Testbron\.$/.test(m2.uitlegBijFout(q1, "x")), "uitleg na een fout: de uitleg met de bron");
var rec = m2.opAntwoord(q1, true, "choice");
eis(rec && rec.sleutel === "gs:" + q1.kennis.id + "|f" && rec.opties === true, "het kennisrecord: sleutel gs:<id>|f, met opties");
var items = m2.sessieItems();
eis(items["NL-ZH|a"] === TOPO["NL-ZH|a"] && items["DEU|v"] === TOPO["DEU|v"], "de sleutels van Topografie blijven gelijk in de sessie");
eis(BH.leesItem(items[rec.sleutel]).g === 1 && BH.leesItem(items[rec.sleutel]).st === 1, "goed: in de stand, stap 1 van de herhaling");

// opslaan via de bewerking sessie (voortgang.js), zoals App het doet
var stand = SAVE.dClone(SAVE.DEFAULT_SAVE);
stand.topo = { v: 1, items: { "NL-ZH|a": TOPO["NL-ZH|a"], "DEU|v": TOPO["DEU|v"] } };
var result = {
  subjectId: "gs_nederland", level: 1, totalCorrect: 1, totalQuestions: 1, totalXp: 5,
  sessionSkillStats: { gs01: { correct: 1, total: 1 } }, skillItems: { gs01: m2.sleutelsVanDef(gs01) },
  results: [{ correct: true, kennis: rec }],
};
var na = VT.pasBewerkingToe(stand, { schrijver: "t", nr: 1, soort: "sessie", result: result, datum: "2026-12-08", gisteren: "2026-12-07" });
eis(!!na.topo.items[rec.sleutel], "opgeslagen in save.topo.items met de sleutel gs:");
eis(na.topo.items["NL-ZH|a"] === TOPO["NL-ZH|a"] && na.topo.items["DEU|v"] === TOPO["DEU|v"], "de opgeslagen sleutels van Topografie blijven onaangetast");
eis(Object.keys(na.topo.items).filter(function(k) { return k.indexOf("gs:") === 0; }).length === 1, "precies een sleutel van Geschiedenis erbij");
eis(na.subjects.gs_nederland && na.subjects.gs_nederland.skillStats.gs01.correct === 1, "de vaardigheid gs01 telt mee in de voortgang");
var it = BH.leesItem(na.topo.items[rec.sleutel]), dag = BH.dagNr("2026-12-08");
eis(!BH.aanDeBeurt(it, dag) && BH.aanDeBeurt(it, dag + BH.TUSSENPOZEN[0]), "opnieuw ingepland: de volgende dag aan de beurt");

// een nieuwe sessie de volgende dag: het item komt terug (aan de beurt)
var m3 = M.maakMotor(F);
m3.startSessie(na.topo.items, "2026-12-09");
var eerste = m3.maak(gs01, DEFS);
eis(eerste.kennis.id === q1.kennis.id, "de volgende dag komt het ingeplande item als eerste terug");

// fout: terug in de sessie na 3 tot 5 vragen
var m4 = M.maakMotor(F);
m4.startSessie({}, "2026-12-08");
var qf = m4.maak(gs02, DEFS);
m4.opAntwoord(qf, false, "choice");
eis(BH.leesItem(m4.sessieItems()["gs:" + qf.kennis.id + "|" + (qf.choices.length === 2 ? "e" : "f")]).f === 1, "fout: in de stand als fout");

// eerder: 2 keuzes
var qe = null;
for (var j = 0; j < 50 && !qe; j++) { var x = motor.maak(gs02, DEFS); if (x.kennis.id === "t-eerder") qe = x; }
eis(qe && qe.choices.length === 2 && qe.choices.indexOf(qe.answer) >= 0, "eerder: 2 keuzes met het antwoord");

// mutant: zonder het filter op status zou de concept-vraag meedoen
var alles = JSON.parse(JSON.stringify(F)); alles.vragen.forEach(function(v) { v.status = "akkoord"; });
var mm = M.maakMotor(alles), mutGezien = {};
mm.startSessie({}, "2026-12-08");
for (var k = 0; k < 200; k++) mutGezien[mm.maak(gs01, DEFS).kennis.id] = 1;
eis(!!mutGezien["t-concept"], "controle op de test: met alle vragen akkoord doet de concept-vraag wel mee");

// de modus in subjects.js
var s = SUB.getSubject("gs_nederland");
eis(s.id === "gs_nederland" && s.group === "kennis" && s.geenKladblok === true && !s.kaarten, "de modus: groep kennis, geen kladblok, geen kaarten");
eis(typeof s.lader.laad === "function" && typeof s.lader.start === "function", "de modus heeft een lader");
eis(SUB.getSkillOrder("gs_nederland").join() === "gs01,gs02,gs03,gs04,gs05,gs06,gs07,gs08", "de vaardigheden gs01 tot en met gs08");
var sk = SUB.getSkill("gs_nederland", "gs01");
eis(sk.itemVoorwaarde === true && typeof sk.opAntwoord === "function" && typeof sk.uitlegBijFout === "function" && typeof sk.kennisSleutels === "function" && typeof sk.extraVoorwaarde === "function" && sk.niveau === "B", "de haken van de vaardigheid");
await s.lader.laad();
s.lader.start({}, "2026-12-08");
eis(Array.isArray(sk.kennisSleutels()), "de echte bron laadt via de lader");
eis(SUB.getSubject("optellen").lader === undefined && SUB.getSubject("optellen").geenKladblok === undefined, "een andere modus heeft geen lader en geen geenKladblok");

// G1-3: een echte eerder-vraag (gs08) noemt bij een fout antwoord beide vensters als bron, en heeft twee keuzes
var mE = M.maakMotor(B), gs08 = DEFS.find(function(d) { return d.id === "gs08"; });
mE.startSessie({}, "2026-12-12");
var qE = mE.maak(gs08, DEFS); mE.uitlegBijFout(qE);
eis(gs08.niveau === "G" && qE.choices.length === 2 && qE.kennisUitleg.indexOf("Bron: Canon van Nederland, vensters ") >= 0, "gs08: Gevorderd, twee keuzes, bron met beide vensters (" + qE.kennisUitleg + ")");

if (fouten.length) { console.log("FOUT (" + fouten.length + " van " + n + "):"); fouten.forEach(function(t) { console.log("  " + t); }); process.exit(1); }
console.log("test-geschiedenis-sessie: " + n + " controles goed");
