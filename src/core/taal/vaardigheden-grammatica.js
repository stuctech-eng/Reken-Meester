// De vaardigheden van de modus Grammatica (nl_grammatica), groep Nederlandse taal (plan NT1 par. 2 en 12, fase NT7): persoonsvorm,
// onderwerp, die/dat/wat, en hun/hen met dan/als, als keuzevragen; in fase NT10 het lijdend en het meewerkend voorwerp.
// Alleen de beschrijving staat in de standaardbundel; de vragen maakt de kennis-motor (kennis/motor.js) uit de gegevens
// (grammatica.js); beide laden pas bij het openen van de modus (kennis/laden.js, bron "grammatica-nl").
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Niveaus: gr01 en gr02 Basis, gr03 tot en met gr06 Gevorderd. Alles kiezen; geen schakelaar Kiezen | Typen.

import { createSkills } from "../skills/flow.js";
import { kennis, maakLader } from "../kennis/laden.js";

var BRON = "grammatica-nl";
export var LADER_GRAMMATICA = maakLader(BRON);

var VRAGEN = [{ soort: "vragen" }];
var DEFS = [
  { id: "gr01", label: "Persoonsvorm", desc: "Het werkwoord dat verandert met tijd en getal", minCorrect: 8, onderdelen: VRAGEN },
  { id: "gr02", label: "Onderwerp", desc: "Wie of wat doet het?", minCorrect: 8, onderdelen: VRAGEN },
  { id: "gr03", niveau: "G", label: "Die, dat of wat", desc: "Het juiste verwijswoord", minCorrect: 8, onderdelen: VRAGEN },
  { id: "gr04", niveau: "G", label: "Hun, hen, dan of als", desc: "Lastige woordjes die vaak fout gaan", minCorrect: 8, onderdelen: VRAGEN },
  { id: "gr05", niveau: "G", label: "Lijdend voorwerp", desc: "Wie of wat ondergaat de handeling?", minCorrect: 8, onderdelen: VRAGEN },
  { id: "gr06", niveau: "G", label: "Meewerkend voorwerp", desc: "Aan wie of voor wie?", minCorrect: 8, onderdelen: VRAGEN },
];

var HULP = {
  gr01: {
    strategy: "Verander de tijd",
    tip: "Zet de zin in een andere tijd (fietst wordt fietste) of maak er een vraag van: het werkwoord dat verandert of vooraan komt, is de persoonsvorm.",
    uitleg: "De persoonsvorm is het werkwoord dat verandert met de tijd en met het onderwerp (ik loop, wij lopen, ik liep). Een voltooid deelwoord (gewerkt) of een heel werkwoord (reizen) verandert niet mee.",
    voorbeeld: "Ik heb gisteren gewerkt: Heb ik gisteren gewerkt? Persoonsvorm: heb.",
  },
  gr02: {
    strategy: "Wie of wat + persoonsvorm?",
    tip: "Zoek eerst de persoonsvorm. Vraag dan: wie of wat + persoonsvorm? Het antwoord is het onderwerp, vaak een hele woordgroep.",
    uitleg: "Het onderwerp is wie of wat iets doet of is. Het hoort bij de persoonsvorm: verander je het onderwerp van enkelvoud naar meervoud, dan verandert de persoonsvorm mee. Het onderwerp begint nooit met een voorzetsel.",
    voorbeeld: "In de tuin spelen mijn kleinkinderen: wie spelen? Mijn kleinkinderen.",
  },
  gr03: {
    strategy: "De of het?",
    tip: "Kijk naar het woord waar het naar verwijst. Het-woord in het enkelvoud: dat. De-woord of meervoud: die. Slaat het op de hele zin: wat.",
    uitleg: "Het huis dat, de fiets die, de kinderen die. Wat gebruik je als het terugslaat op een hele zin, en na woorden als alles of iets (daar kan soms ook dat).",
    voorbeeld: "het meisje dat\nHij kwam te laat, wat niemand verbaasde.",
  },
  gr04: {
    strategy: "Wat doet het woord in de zin?",
    tip: "Onderwerp: zij. Na een voorzetsel of als lijdend voorwerp: hen. Krijgt iemand iets (zonder voorzetsel): hun. Bij ongelijkheid (ouder, beter): dan; bij gelijkheid (even, zo, hetzelfde): als.",
    uitleg: "Hun is nooit onderwerp: niet hun hebben, maar zij hebben. In spreektaal hoor je vaak ze; dat mag ook, maar is informeler. Groter als hoor je vaak, maar in verzorgde taal is het groter dan.",
    voorbeeld: "Ik heb hun een kaart gestuurd. Ik ga met hen mee.\nHij is ouder dan ik, maar even groot als ik.",
  },
  gr05: {
    strategy: "Wie of wat + gezegde + onderwerp?",
    tip: "Zoek eerst de persoonsvorm en het onderwerp. Vraag dan: wie of wat + gezegde + onderwerp? Het antwoord is het lijdend voorwerp.",
    uitleg: "Het lijdend voorwerp is wie of wat de handeling ondergaat. Het begint nooit met een voorzetsel (in, op, naar, aan). Het kan ook vooraan in de zin staan.",
    voorbeeld: "Mijn moeder bakt een taart: wat bakt mijn moeder? Een taart.",
  },
  gr06: {
    strategy: "Aan wie of voor wie?",
    tip: "Zoek eerst het lijdend voorwerp. Vraag dan: aan wie (of voor wie) + gezegde + onderwerp + lijdend voorwerp? Het antwoord is het meewerkend voorwerp.",
    uitleg: "Het meewerkend voorwerp is meestal een persoon die iets krijgt of hoort. Vaak staat er geen aan, maar je kunt het erbij denken: Ik geef (aan) mijn zus een boek.",
    voorbeeld: "Ik geef mijn kleindochter een fiets: aan wie geef ik een fiets? Aan mijn kleindochter.",
  },
};

var RUW = DEFS.map(function(v) {
  var h = HULP[v.id];
  return {
    id: v.id, label: v.label, desc: v.desc, minCorrect: v.minCorrect,
    strategy: h.strategy, tip: h.tip, uitleg: h.uitleg, voorbeeld: h.voorbeeld,
    deck: true,
    make: function() { return kennis(BRON).maak(v, DEFS); },
  };
});

var GEMAAKT = createSkills("nl_grammatica", RUW);
GEMAAKT.list.forEach(function(sk, i) {
  var def = DEFS[i];
  sk.niveau = def.niveau || "B";
  sk.opAntwoord = function(q, goed, invoer) { return kennis(BRON).opAntwoord(q, goed, invoer); };
  sk.uitlegBijFout = function(q) { return kennis(BRON).uitlegBijFout(q); };
  sk.itemVoorwaarde = true;
  sk.kennisSleutels = function() { return kennis(BRON).sleutelsVanDef(def); };
  sk.extraVoorwaarde = function() { return kennis(BRON).itemsOk(def); };
});
export var GRAMMATICA_SKILLS = GEMAAKT.list;
export var GRAMMATICA_ORDER = DEFS.map(function(v) { return v.id; });
export var GRAMMATICA_DEFS = DEFS;
