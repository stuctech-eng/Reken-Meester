// De vaardigheden van de modus Taalgebruik en stijl (nl_stijl), groep Nederlandse taal (plan NT1 par. 2, 9 en 12, fase NT3): dubbelop
// (pleonasme), verhaspeling (contaminatie), welk woord kan weg, en het verschil tussen tautologie en pleonasme.
// Alleen de beschrijving staat in de standaardbundel; de vragen maakt de kennis-motor (kennis/motor.js) uit de gegevens (stijl.js);
// beide laden pas bij het openen van de modus (kennis/laden.js, bron "stijl-nl").
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Zelfde haken als Nederlandse geschiedenis: beheersing per kennisitem en de uitleg bij een fout antwoord (de uitleg met de bron).
// Niveaus: st01 en st02 Basis (B), st03 en st04 Gevorderd (G). st03 mag ook getypt worden (schakelaar Kiezen | Typen, typenNaam);
// de andere vaardigheden blijven kiezen, ook op Typen.

import { createSkills } from "../skills/flow.js";
import { kennis, maakLader } from "../kennis/laden.js";

var BRON = "stijl-nl";
export var LADER_STIJL = maakLader(BRON);

var VRAGEN = [{ soort: "vragen" }];
var DEFS = [
  { id: "st01", label: "Dubbelop", desc: "Welk woord noemt iets wat er al in zit?", minCorrect: 8, onderdelen: VRAGEN },
  { id: "st02", label: "Verhaspeld", desc: "Twee uitdrukkingen door elkaar: welke zin is goed?", minCorrect: 10, onderdelen: VRAGEN },
  { id: "st03", niveau: "G", typen: true, label: "Welk woord kan weg?", desc: "Het overbodige woord in de zin vinden", minCorrect: 7, onderdelen: VRAGEN },
  { id: "st04", niveau: "G", label: "Tautologie of pleonasme?", desc: "Het hele begrip twee keer, of een deel ervan", minCorrect: 10, onderdelen: VRAGEN },
];

var HULP = {
  st01: {
    strategy: "Zit het er al in?",
    tip: "Vraag je af: kan het hoofdwoord ook anders zijn? Regen is altijd nat, dus natte regen is dubbelop. Een ladder kan van hout of van metaal zijn, dus een houten ladder is gewoon.",
    uitleg: "Een pleonasme noemt een eigenschap die vanzelf al bij het hoofdwoord hoort. Het extra woord zegt dan niets nieuws. In gewone teksten laat je het weg; in een gedicht wordt het soms met opzet gebruikt.",
    voorbeeld: "een gratis cadeau (een cadeau kost je niets)\neen houten boomstam (een boomstam is altijd van hout)",
  },
  st02: {
    strategy: "Welke twee vormen?",
    tip: "Klinkt een uitdrukking net niet goed, zoek dan de twee goede vormen die erin door elkaar lopen. Zich irriteren komt van zich ergeren en iets irriteert mij.",
    uitleg: "Bij een verhaspeling (contaminatie) haal je twee woorden of uitdrukkingen met bijna dezelfde betekenis door elkaar. Zo ontstaat een vorm die niet klopt. Soms raakt zo'n vorm toch ingeburgerd, zoals met zich meebrengen; die vragen we hier niet.",
    voorbeeld: "zich beseffen: beseffen + zich realiseren\ndat kost duur: dat is duur + dat kost veel",
  },
  st03: {
    strategy: "Lees de zin zonder het woord",
    tip: "Laat een woord weg en lees de zin opnieuw. Blijft de betekenis precies hetzelfde, dan was dat woord overbodig. Heropenen is al weer openen, dus weer kan weg.",
    uitleg: "Een overbodig woord herhaalt iets wat een ander woord in de zin al zegt. Haal je een woord weg dat wel iets toevoegt, dan verandert de betekenis of klopt de zin niet meer.",
    voorbeeld: "De rust is weer hersteld: herstellen is al weer in orde brengen.\nWij verzoeken u het formulier in te vullen (zonder te willen).",
  },
  st04: {
    strategy: "Deel of geheel",
    tip: "Noemen beide delen het hele begrip (vaak met en ertussen, maar niet altijd)? Dan is het een tautologie: enkel en alleen, zoals bijvoorbeeld. Noemt een woord maar een deel van wat het andere al zegt? Dan is het een pleonasme: omhoog stijgen.",
    uitleg: "Bij een pleonasme herhaalt een woord een deel van het begrip (stijgen is altijd omhoog). Bij een tautologie staat het hele begrip er twee keer (enkel = alleen). Vaste tautologieën als enkel en alleen en heer en meester zijn gewoon Nederlands: ze geven nadruk.",
    voorbeeld: "blij en verheugd: tautologie (twee keer hetzelfde gevoel)\nde vrouwelijke lerares: pleonasme (een lerares is altijd een vrouw)",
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

var GEMAAKT = createSkills("nl_stijl", RUW);
GEMAAKT.list.forEach(function(sk, i) {
  var def = DEFS[i];
  sk.niveau = def.niveau || "B";
  sk.opAntwoord = function(q, goed, invoer) { return kennis(BRON).opAntwoord(q, goed, invoer); };
  sk.uitlegBijFout = function(q) { return kennis(BRON).uitlegBijFout(q); };
  sk.itemVoorwaarde = true;
  sk.kennisSleutels = function() { return kennis(BRON).sleutelsVanDef(def); };
  sk.extraVoorwaarde = function() { return kennis(BRON).itemsOk(def); };
  // De schakelaar Kiezen | Typen (inputResolve.js, typingAvailableFor): alleen bij de vaardigheid die getypt kan worden
  if (def.typen) sk.typenNaam = true;
});
export var STIJL_SKILLS = GEMAAKT.list;
export var STIJL_ORDER = DEFS.map(function(v) { return v.id; });
export var STIJL_DEFS = DEFS;
