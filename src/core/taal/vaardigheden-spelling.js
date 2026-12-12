// De vaardigheden van de modus Spelling (nl_spelling), groep Nederlandse taal (plan NT1 par. 2, 9 en 12): de werkwoordspelling,
// NT1 (tegenwoordige tijd: ts01 tot en met ts03, ts07) en NT2 (verleden tijd en voltooid deelwoord: ts04 tot en met ts06, ts08).
// Alleen de beschrijving staat in de standaardbundel; de vragen maakt de motor (motor.js) met de regels (regels.js) uit de gegevens
// (werkwoorden.js); die laden pas bij het openen van de modus (laden.js).
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Zelfde haken als Nederlandse geschiedenis: beheersing per kennisitem en de uitleg bij een fout antwoord (de regel, met de bron).
// Niveaus: ts01 tot en met ts03 Basis (B), ts04 tot en met ts06 Gevorderd (G), ts07 en ts08 Meesterschap (M, typen).

import { createSkills } from "../skills/flow.js";
import { taal, maakLader } from "./laden.js";

var BRON = "spelling-werkwoorden";
export var LADER_SPELLING = maakLader(BRON);

var SETS = [{ soort: "werkwoorden" }];
var DEFS = [
  { id: "ts01", label: "Ik, jij en hij", desc: "De persoonsvorm in de tegenwoordige tijd: stam of stam + t", minCorrect: 24, onderdelen: SETS },
  { id: "ts02", label: "Stam op d of t", desc: "Hij wordt, hij zet: wanneer komt er een t bij?", minCorrect: 24, onderdelen: SETS },
  { id: "ts03", label: "Word jij of wordt hij?", desc: "Het onderwerp achter de persoonsvorm, en u", minCorrect: 24, onderdelen: SETS },
  { id: "ts04", niveau: "G", label: "Verleden tijd", desc: "-te of -de: 't kofschip, ook bij v, z en de sj-klank", minCorrect: 24, onderdelen: SETS },
  { id: "ts05", niveau: "G", label: "Voltooid deelwoord", desc: "Gewerkt of gebrand, en geen ge- bij be-, ver- en her-", minCorrect: 24, onderdelen: SETS },
  { id: "ts06", niveau: "G", label: "Gebeurt of gebeurd?", desc: "Persoonsvorm of voltooid deelwoord", minCorrect: 24, onderdelen: SETS },
  { id: "ts07", niveau: "M", label: "Typ de persoonsvorm", desc: "Zelf de juiste vorm schrijven, tegenwoordige tijd", minCorrect: 20, onderdelen: SETS },
  { id: "ts08", niveau: "M", label: "Typ verleden tijd en deelwoord", desc: "Zelf de juiste vorm schrijven, verleden tijd en voltooid deelwoord", minCorrect: 20, onderdelen: SETS },
];

var HULP = {
  ts01: {
    strategy: "Stam of stam + t",
    tip: "Bij ik schrijf je de stam (ik werk). Bij jij, hij, zij, het, u en een naam komt er een t achter (jij werkt, Anna werkt).",
    uitleg: "De stam vind je door ik ervoor te zetten: ik werk, ik leef, ik verhuis. Een v of z wordt in de stam een f of s: leven geeft ik leef, verhuizen geeft ik verhuis.",
    voorbeeld: "Ik speel piano. Jij speelt piano. U speelt piano.\nIk leef gezond. Anna leeft gezond.",
  },
  ts02: {
    strategy: "Vervang door lopen",
    tip: "Twijfel je over d of dt? Zet er lopen voor in de plaats: hij loopt, dus hij wordt. Eindigt de stam al op een t, dan komt er geen tweede t bij: hij zet.",
    uitleg: "Ook als de stam op een d eindigt, komt er bij hij, jij en u gewoon een t achter: hij wordt, jij vindt, u antwoordt. Eindigt de stam op een t, dan blijft het bij die ene t: hij wacht, jij zit.",
    voorbeeld: "ik word, hij wordt (zoals ik loop, hij loopt)\nik zet, hij zet (geen tweede t)",
  },
  ts03: {
    strategy: "Jij erachter: geen t",
    tip: "Staat jij of je achter de persoonsvorm, dan valt de t weg: word jij, vind je. Bij hij en u blijft de t staan: wordt hij, wordt u.",
    uitleg: "Dit heet inversie: het onderwerp staat achter de persoonsvorm, zoals in een vraag of na een woord als morgen. Alleen bij jij en je schrijf je dan de stam. U krijgt altijd een t.",
    voorbeeld: "Morgen word jij vijftig jaar.\nMorgen wordt Anna vijftig jaar.\nMorgen wordt u vijftig jaar.",
  },
  ts04: {
    strategy: "'t kofschip",
    tip: "Eindigt de stam op t, k, f, s, ch of p (de medeklinkers van 't kofschip), dan schrijf je -te; anders -de. Kijk bij leven en reizen naar de v en z van het hele werkwoord: leefde, reisde.",
    uitleg: "De keuze tussen -te en -de gaat op het gehoor: na een stemloze klank -te, anders -de. Daarom telt bij leven de v (stemhebbend), ook al schrijf je ik leef. Ook de sj-klank, zoals in lunchen, geeft -te. Eindigt de stam op t of d, dan krijg je twee keer die letter: wachtte, antwoordde.",
    voorbeeld: "werken: werkte (k in 't kofschip)\nleven: leefde (v telt, niet in 't kofschip)\nwachten: wachtte, wij wachtten",
  },
  ts05: {
    strategy: "Via de verleden tijd",
    tip: "Eindigt de verleden tijd op -te, dan eindigt het voltooid deelwoord op een t (werkte, gewerkt); bij -de op een d (leefde, geleefd).",
    uitleg: "Het voltooid deelwoord is meestal ge- + stam + t of d. Begint het werkwoord al met be-, ge-, her-, ont- of ver-, dan komt er geen ge- voor: verbrand, beantwoord, gebeurd. Eindigt de stam al op een t of d, dan komt er niets bij: gezet, gebrand.",
    voorbeeld: "Anna heeft de hele dag gewerkt.\nPeter heeft de oude brieven verbrand.",
  },
  ts06: {
    strategy: "Vervang door werken",
    tip: "Staat heeft of is in de zin, dan is de vorm van het werkwoord meestal het voltooid deelwoord: het is gebeurd. Zonder heeft of is is het vaak de persoonsvorm: het gebeurt.",
    uitleg: "Bij werkwoorden met be-, ge-, her-, ont- en ver- klinken de persoonsvorm en het voltooid deelwoord hetzelfde: hij betaalt, hij heeft betaald. Vervang het werkwoord door een werkwoord zonder voorvoegsel, zoals werken: hij werkt (persoonsvorm), hij heeft gewerkt (deelwoord).",
    voorbeeld: "Anna betaalt de rekening. (zoals: Anna werkt)\nAnna heeft de rekening betaald. (zoals: Anna heeft gewerkt)",
  },
  ts07: {
    strategy: "Zelf schrijven",
    tip: "Zoek eerst het onderwerp en de stam. Ik of jij erachter: alleen de stam. Anders: stam + t, behalve als de stam al op een t eindigt.",
    uitleg: "Bij Meesterschap typ je de vorm zelf. Hoofdletters tellen niet mee, maar elke letter wel: word en wordt zijn verschillende antwoorden.",
    voorbeeld: "Morgen ___ jij vijftig jaar. (worden): word\nAnna ___ naar het werk. (rijden): rijdt",
  },
  ts08: {
    strategy: "Zelf schrijven",
    tip: "Verleden tijd: 't kofschip (-te of -de, bij wij -ten of -den). Voltooid deelwoord: de t of d van de verleden tijd, met ge- ervoor, behalve bij be-, ge-, her-, ont- en ver-.",
    uitleg: "Bij Meesterschap typ je de vorm zelf. Let op een dubbele letter (wachtte, antwoordde) en op de v en z van het hele werkwoord (leefde, verhuisde).",
    voorbeeld: "Gisteren ___ Anna op de bus. (wachten): wachtte\nPeter is naar Utrecht ___. (verhuizen): verhuisd",
  },
};

var RUW = DEFS.map(function(v) {
  var h = HULP[v.id];
  return {
    id: v.id, label: v.label, desc: v.desc, minCorrect: v.minCorrect,
    strategy: h.strategy, tip: h.tip, uitleg: h.uitleg, voorbeeld: h.voorbeeld,
    deck: true,
    make: function() { return taal(BRON).maak(v, DEFS); },
  };
});

var GEMAAKT = createSkills("nl_spelling", RUW);
GEMAAKT.list.forEach(function(sk, i) {
  var def = DEFS[i];
  sk.niveau = def.niveau || "B";
  sk.opAntwoord = function(q, goed, invoer) { return taal(BRON).opAntwoord(q, goed, invoer); };
  sk.uitlegBijFout = function(q) { return taal(BRON).uitlegBijFout(q); };
  sk.itemVoorwaarde = true;
  // De schakelaar Kiezen | Typen (inputResolve.js, typingAvailableFor): elke vraag van Spelling kan getypt worden
  sk.typenNaam = true;
  sk.kennisSleutels = function() { return taal(BRON).sleutelsVanDef(def); };
  sk.extraVoorwaarde = function() { return taal(BRON).itemsOk(def); };
});
export var SPELLING_SKILLS = GEMAAKT.list;
export var SPELLING_ORDER = DEFS.map(function(v) { return v.id; });
export var SPELLING_DEFS = DEFS;
