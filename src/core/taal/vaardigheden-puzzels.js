// De vaardigheden van de modus Woordpuzzels (nl_puzzels), groep Nederlandse taal (plan NT1 par. 2, 6 en 12, fase NT5): husselwoord,
// maak de uitdrukking af, en kruiswoord. De puzzels komen uit de taalbank (woordenbank.js); de vragen maakt de kennis-motor
// (kennis/motor.js) uit de gegevens (puzzels.js); beide laden pas bij het openen van de modus (kennis/laden.js, bron "puzzels-nl").
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Niveaus: wp01 Basis, wp02 Gevorderd, wp03 Meesterschap. wp01 en wp02 kunnen gekozen of getypt worden (schakelaar Kiezen | Typen,
// typenNaam); wp03 is altijd typen (alleenTypen in de gegevens), zoals Meesterschap bij Spelling en Woordenschat.

import { createSkills } from "../skills/flow.js";
import { kennis, maakLader } from "../kennis/laden.js";

var BRON = "puzzels-nl";
export var LADER_PUZZELS = maakLader(BRON);

var VRAGEN = [{ soort: "vragen" }];
var DEFS = [
  { id: "wp01", typen: true, label: "Husselwoord", desc: "De letters staan door elkaar; de betekenis is de hint", minCorrect: 12, onderdelen: VRAGEN },
  { id: "wp02", niveau: "G", typen: true, label: "Maak af", desc: "Welk woord ontbreekt in de uitdrukking?", minCorrect: 10, onderdelen: VRAGEN },
  { id: "wp03", niveau: "M", label: "Kruiswoord", desc: "Het ouderwetse woord, met het aantal letters en de eerste en laatste letter", minCorrect: 10, onderdelen: VRAGEN },
];

var HULP = {
  wp01: {
    strategy: "Eerst de hint",
    tip: "Lees eerst de hint en bedenk welk woord je kent met die betekenis. Kijk dan of de letters kloppen: tel bijvoorbeeld de dubbele letters.",
    uitleg: "Een husselwoord bevat precies de letters van het woord, in een andere volgorde. De woorden komen uit Woordenschat, dus je hebt ze daar al geleerd.",
    voorbeeld: "RNKEUEI, hint: rustig wandelen: kuieren",
  },
  wp02: {
    strategy: "Zeg de uitdrukking hardop",
    tip: "Zeg de uitdrukking in gedachten. Vaste uitdrukkingen klinken meteen goed of meteen vreemd. De betekenis helpt als je twijfelt.",
    uitleg: "Een vaste uitdrukking heeft vaste woorden: je kunt er geen ander woord in zetten, ook al lijkt dat logisch. Je gaat een uiltje knappen, geen vogeltje.",
    voorbeeld: "een ___ knappen (een dutje doen): uiltje\neen wit ___ halen (in de gunst komen): voetje",
  },
  wp03: {
    strategy: "Tel de letters",
    tip: "Het gevraagde woord is ouderwets, heeft precies het genoemde aantal letters en begint en eindigt met de gegeven letters. Het gewone woord uit de omschrijving telt niet.",
    uitleg: "Zoals in een kruiswoordpuzzel: een omschrijving en het aantal letters. De woorden komen uit Woordenschat (Ander woord).",
    voorbeeld: "feest, 4 letters, begint met f en eindigt op f: fuif\nfoto, 6 letters, begint met k en eindigt op e: kiekje",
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

var GEMAAKT = createSkills("nl_puzzels", RUW);
GEMAAKT.list.forEach(function(sk, i) {
  var def = DEFS[i];
  sk.niveau = def.niveau || "B";
  sk.opAntwoord = function(q, goed, invoer) { return kennis(BRON).opAntwoord(q, goed, invoer); };
  sk.uitlegBijFout = function(q) { return kennis(BRON).uitlegBijFout(q); };
  sk.itemVoorwaarde = true;
  sk.kennisSleutels = function() { return kennis(BRON).sleutelsVanDef(def); };
  sk.extraVoorwaarde = function() { return kennis(BRON).itemsOk(def); };
  // De schakelaar Kiezen | Typen (inputResolve.js, typingAvailableFor): bij de vaardigheden die gekozen of getypt kunnen worden
  if (def.typen) sk.typenNaam = true;
});
export var PUZZEL_SKILLS = GEMAAKT.list;
export var PUZZEL_ORDER = DEFS.map(function(v) { return v.id; });
export var PUZZEL_DEFS = DEFS;
