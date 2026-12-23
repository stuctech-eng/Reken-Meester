// De vaardigheden van de modus Woordspelling (nl_woordspelling), groep Nederlandse taal (plan NT1 par. 2 en 12, fase NT8): ei of ij,
// au of ou, de tussen-n en hoofdletters. De vragen maakt de kennis-motor (kennis/motor.js) uit de gegevens (woordspelling.js);
// beide laden pas bij het openen van de modus (kennis/laden.js, bron "woordspelling-nl").
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Niveaus: ws01 en ws02 Basis, ws03 en ws04 Gevorderd. ws01 tot en met ws03 kunnen gekozen of getypt worden (schakelaar
// Kiezen | Typen, typenNaam); ws04 (hoofdletters) blijft kiezen, omdat typen hoofdletters niet meetelt.

import { createSkills } from "../skills/flow.js";
import { kennis, maakLader } from "../kennis/laden.js";

var BRON = "woordspelling-nl";
export var LADER_WOORDSPELLING = maakLader(BRON);

var VRAGEN = [{ soort: "vragen" }];
var DEFS = [
  { id: "ws01", typen: true, label: "Ei of ij", desc: "Trein of trijn, tijd of teid: het woordbeeld onthouden", minCorrect: 10, onderdelen: VRAGEN },
  { id: "ws02", typen: true, label: "Au of ou", desc: "Koud of kaud, auto of outo", minCorrect: 8, onderdelen: VRAGEN },
  { id: "ws03", niveau: "G", typen: true, label: "Tussen-n", desc: "Pannenkoek of pannekoek, groenteboer of groentenboer", minCorrect: 8, onderdelen: VRAGEN },
  { id: "ws04", niveau: "G", label: "Hoofdletters", desc: "Talen, feestdagen, maanden, windrichtingen en functies", minCorrect: 8, onderdelen: VRAGEN },
];

var HULP = {
  ws01: {
    strategy: "Onthoud het woordbeeld",
    tip: "Ei en ij klinken hetzelfde. Twee vaste regels helpen: -heid altijd met ei (waarheid), -lijk altijd met ij (eerlijk). De rest moet je onthouden.",
    uitleg: "Ei en ij zijn weetwoorden: je hoort het verschil niet. Ook -erij (bakkerij) schrijf je met ij. Twijfel je, zoek het woord dan op in de Woordenlijst (het Groene Boekje).",
    voorbeeld: "trein, plein, geit, meisje\ntijd, prijs, wijn, eerlijk",
  },
  ws02: {
    strategy: "Onthoud het woordbeeld",
    tip: "Au en ou klinken hetzelfde. Een woord uit dezelfde familie helpt: kauwgom zoals kauwen, vrouw zoals vrouwelijk.",
    uitleg: "Au en ou zijn weetwoorden: er is geen regel, je moet het woordbeeld onthouden. Aan het eind van een woord staat vaak een w erachter: blauw, touw.",
    voorbeeld: "auto, pauze, flauw, kauwgom\nkoud, hout, vrouw, touw",
  },
  ws03: {
    strategy: "Bedenk het meervoud van het eerste deel",
    tip: "Heeft het eerste deel alleen een meervoud op -en, dan schrijf je -en- (pannen: pannenkoek). Kan het ook op -s, dan geen n (groenten en groentes: groenteboer).",
    uitleg: "De hoofdregel van de tussen-n: schrijf -en- als het eerste deel een zelfstandig naamwoord is met een meervoud op -en, maar niet op -es. In de andere gevallen schrijf je alleen -e-. Het gaat om de spelling, niet om wat je hoort.",
    voorbeeld: "pan, pannen: pannenkoek\ngedachte, gedachten en gedachtes: gedachtegang",
  },
  ws04: {
    strategy: "Naam of gewoon woord?",
    tip: "Namen van talen, landen en feestdagen krijgen een hoofdletter, ook Frans en Franse. Dagen, maanden, seizoenen, windrichtingen en functies schrijf je klein.",
    uitleg: "Een eigennaam krijgt een hoofdletter, een gewoon woord niet. Dagen en maanden tellen als gewone woorden. Een bijvoeglijk naamwoord van een land (Frans, Belgisch) houdt de hoofdletter.",
    voorbeeld: "Nederlands, Franse kaas, Pasen\nmaandag, januari, zomer, het noorden, de minister",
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

var GEMAAKT = createSkills("nl_woordspelling", RUW);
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
export var WOORDSPELLING_SKILLS = GEMAAKT.list;
export var WOORDSPELLING_ORDER = DEFS.map(function(v) { return v.id; });
export var WOORDSPELLING_DEFS = DEFS;
