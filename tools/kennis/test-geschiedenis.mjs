// Test van de gegevens van Kennis & Geschiedenis (plan G1 par. 8.1; G1-0 rapport). Alleen Node.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Gebruik (vanuit de hoofdmap van de repo): node tools/kennis/test-geschiedenis.mjs
// Controles:
//   - de 50 vensters zoals vastgelegd in G1-0 (nummers, Canon-URL, herkomst, datering, tijdvak, 105 koppelingen met de hoofdlijnen),
//     met steekproeven op de pagina's;
//   - de 10 tijdvakken en 7 hoofdlijnen;
//   - elke vraag volgens de regels (controle.mjs): afleiders per soort met reden, twee bronnen, datering (plan G1 par. 5.1), en bij
//     "akkoord" het verslag van de onafhankelijke controle;
//   - mutanten worden gevangen.

import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { controleer, jarenVan } from "./controle.mjs";
import { maakFixture } from "./fixture.mjs";

var HIER = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HIER, "..", "..");
function laad(p) { return import(pathToFileURL(path.join(ROOT, p)).href); }
var n = 0, fouten = [];
function eis(ok, t) { n++; if (!ok) fouten.push(t); }

var B = (await laad("src/core/kennis/geschiedenis-nl.js")).default;
var VG = await laad("src/core/kennis/vaardigheden-geschiedenis.js");
var ORDER = VG.GESCH_NL_ORDER;

// de vensters, tijdvakken en hoofdlijnen
eis(B.vensters.length === 50, "50 vensters");
eis(B.vensters.map(function(w) { return w.nr; }).join() === Array.from({ length: 50 }, function(x, i) { return i + 1; }).join(), "vensters 1 tot en met 50 op volgorde");
eis(B.tijdvakken.length === 10 && B.tijdvakken.map(function(t) { return t.nr; }).join() === "1,2,3,4,5,6,7,8,9,10", "10 tijdvakken");
eis(B.hoofdlijnen.length === 7, "7 hoofdlijnen");
eis(B.hoofdlijnen.map(function(h) { return h.naam; }).join("|") === "Leven in een kwetsbare delta|Wat geeft betekenis?|Woord en beeld verbinden|Wat weten wij?|Wie telt er mee?|Wie bestuurt er?|Knooppunt van verbindingen", "de Nederlandse namen van de hoofdlijnen");
eis(B.vensters.reduce(function(s, w) { return s + w.hoofdlijnen.length; }, 0) === 105, "105 koppelingen venster - hoofdlijn");
eis(B.vensters.filter(function(w) { return w.paginaStand === "live"; }).length === 21 && B.vensters.filter(function(w) { return w.paginaStand === "cache"; }).length === 29, "21 pagina's live, 29 uit een opgeslagen kopie");
eis(B.vensters.filter(function(w) { return w.tijdvak === "televisie-computer"; }).map(function(w) { return w.nr; }).join() === "40,41,42,43,44,45,46,47,48,49,50", "tijdvak 10: vensters 40 tot en met 50");
function w(nr) { return B.vensters[nr - 1]; }
eis(String(jarenVan("± 5500 voor Christus")) === "-5500,-5500" && String(jarenVan("47 - ± 350")) === "47,350" && String(jarenVan("vanaf 1950")) === "1950,1000000000" && String(jarenVan("1 februari 1953")) === "1953,1953", "de jaren van een looptijd");
eis(w(40).slug === "watersnood" && w(40).looptijd === "1 februari 1953" && w(40).dateringSoort === "exact" && w(40).hoofdlijnen.join() === "delta", "steekproef: de watersnood");
eis(w(42).looptijd === "vanaf ± 1880" && w(42).dateringSoort === "vanaf-benaderend", "steekproef: haven van Rotterdam");
eis(w(11).looptijd === "1566 - 1581" && w(11).tijdvak === "ontdekkers-hervormers", "steekproef: de Opstand");
eis(w(1).looptijd === "± 5500 voor Christus" && w(1).dateringSoort === "benaderend", "steekproef: Trijntje");
eis(w(3).hoofdlijnen.length === 7, "steekproef: de Romeinse Limes in alle zeven hoofdlijnen");

// per vaardigheid: minCorrect is het aantal vragen (elk kennisitem moet beheerst zijn)
VG.GESCH_NL_DEFS.forEach(function(d) {
  var aantal = B.vragen.filter(function(v) { return v.vaardigheid === d.id && v.status !== "afgekeurd"; }).length;
  eis(aantal > 0 && d.minCorrect === aantal, d.id + ": minCorrect " + d.minCorrect + " is het aantal vragen (" + aantal + ")");
});

// de regels, op de echte gegevens
var echt = controleer(B, ORDER);
echt.forEach(function(t) { eis(false, "gegevens: " + t); });

// mutanten
var F = maakFixture(B);
eis(controleer(F, ORDER).length === 0, "de testgegevens zijn zelf in orde");
function kopie(x) { return JSON.parse(JSON.stringify(x)); }
function mutant(naam, wijzig) {
  var m = kopie(F); wijzig(m);
  eis(controleer(m, ORDER).length > 0, "mutant gevangen: " + naam);
}
mutant("afleider gelijk aan het antwoord", function(m) { m.vragen[0].afleiders[0].tekst = m.vragen[0].antwoord; });
mutant("twee afleiders bij een feitvraag", function(m) { m.vragen[0].afleiders.pop(); });
mutant("afleider zonder reden", function(m) { m.vragen[0].afleiders[1].reden = ""; });
mutant("ontbrekende onafhankelijke bron", function(m) { m.vragen[0].bronnen.pop(); });
mutant("bron zonder URL", function(m) { m.vragen[0].bronnen[1].url = ""; });
mutant("jaartalvraag op een benaderende datering", function(m) { var v = m.vragen[0]; v.venster = 42; v.bronnen[0].url = m.vensters[41].canonUrl; v.soort = "jaartal"; v.antwoord = "1880"; v.afleiders = [{ tekst: "1850", reden: "x" }, { tekst: "1900", reden: "x" }, { tekst: "1920", reden: "x" }]; v.controle.eigenAntwoord = "1880"; v.datering = { soort: "benaderend", bron: "https://example.org/x" }; });
mutant("jaartalvraag zonder onafhankelijke bevestiging", function(m) { var v = m.vragen[0]; v.soort = "jaartal"; v.antwoord = "1953"; v.afleiders = [{ tekst: "1944", reden: "x" }, { tekst: "1962", reden: "x" }, { tekst: "1976", reden: "x" }]; v.controle.eigenAntwoord = "1953"; v.datering = { soort: "exact", bron: "" }; });
mutant("ontbrekende canonUrl van een venster", function(m) { m.vensters[39].canonUrl = ""; });
mutant("akkoord zonder eigen antwoord van de controleur", function(m) { m.vragen[0].controle.eigenAntwoord = ""; });
mutant("akkoord met een ander eigen antwoord en geen afhandeling", function(m) { m.vragen[0].controle.eigenAntwoord = "iets anders"; });
mutant("verkeerd tijdvak bij een tijdvakvraag", function(m) { var v = m.vragen[0]; v.soort = "tijdvak"; v.antwoord = "Tijd van wereldoorlogen"; v.controle.eigenAntwoord = v.antwoord; });
mutant("tijdvakafleider die overlapt met de looptijd van het venster", function(m) { var v = m.vragen[0]; v.venster = 24; v.bronnen[0].url = m.vensters[23].canonUrl; v.soort = "tijdvak"; v.antwoord = "Tijd van pruiken en revoluties"; v.controle.eigenAntwoord = v.antwoord; v.afleiders = [{ tekst: "Tijd van burgers en stoommachines", reden: "x" }, { tekst: "Tijd van regenten en vorsten", reden: "x" }, { tekst: "Tijd van wereldoorlogen", reden: "x" }]; });
mutant("tijdvakafleider die geen tijdvak is", function(m) { var v = m.vragen[0]; v.venster = 24; v.bronnen[0].url = m.vensters[23].canonUrl; v.soort = "tijdvak"; v.antwoord = "Tijd van pruiken en revoluties"; v.controle.eigenAntwoord = v.antwoord; v.afleiders = [{ tekst: "De Gouden Eeuw", reden: "x" }, { tekst: "Tijd van regenten en vorsten", reden: "x" }, { tekst: "Tijd van wereldoorlogen", reden: "x" }]; });
function eerderMutant(m) { return m.vragen.find(function(x) { return x.id === "t-eerder"; }); }
(function() { var m = kopie(F); eerderMutant(m); var f = controleer(m, ORDER); eis(f.length === 0, "fixture met een eerder-vraag is schoon: " + f.join(" / ")); })();
mutant("eerder: het paar in de verkeerde volgorde", function(m) { var v = eerderMutant(m); v.paar = [v.paar[1], v.paar[0]]; v.vensters = [v.vensters[1], v.vensters[0]]; });
mutant("eerder: een paar met een niet goedgekeurde jaartalvraag", function(m) { var v = eerderMutant(m); m.vragen.find(function(x) { return x.id === v.paar[0]; }).status = "zelf gecontroleerd"; });
mutant("eerder: een venster in plaats van twee", function(m) { var v = eerderMutant(m); v.venster = v.vensters[0]; });
mutant("eerder: de canonUrl van een venster ontbreekt", function(m) { var v = eerderMutant(m); var u = m.vensters[v.vensters[1] - 1].canonUrl; v.bronnen = v.bronnen.filter(function(b) { return b.url !== u; }); });
mutant("onbekende status", function(m) { m.vragen[0].status = "klaar"; });
mutant("eerder met drie afleiders", function(m) { var v = m.vragen[6]; v.afleiders = [{ tekst: "x", reden: "x" }, { tekst: "y", reden: "y" }, { tekst: "z", reden: "z" }]; });
mutant("tijdvakken niet oplopend", function(m) { m.vensters[0].tijdvak = "televisie-computer"; });

if (fouten.length) { console.log("FOUT (" + fouten.length + " van " + n + "):"); fouten.forEach(function(t) { console.log("  " + t); }); process.exit(1); }
console.log("test-geschiedenis: " + n + " controles goed");
