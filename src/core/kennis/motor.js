// Kennis & Geschiedenis (plan G1 par. 6 en 7): de motor van een kennisbron. Alleen in de bundel die pas bij het openen van de modus
// laadt (laden.js). Hergebruikt de sessie en de beheersing van Topografie zonder ze te wijzigen (G1 technisch onderzoek par. 7).
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// maakMotor(bron): bron zoals geschiedenis-nl.js. Alleen vragen met de status "akkoord" doen mee (plan G1 par. 8.2, G1-0 rapport
// par. 5.3); de rest bestaat voor de motor niet.
// Kennisitem (plan G1 par. 6): de sleutel "gs:<vraag-id>|<letter>" (letter j, f, t of e). Het voorvoegsel "gs:" houdt de sleutels
// gescheiden van die van Topografie, in dezelfde opslag (save.topo.items).
// Een vaardigheid (def): { id }; haar vragen zijn de vragen met vaardigheid === def.id. Voor de sessie (topo/sessie.js) is elke
// vraag een combinatie { o: 0, id: <vraag-id> }.
// Ook voor andere kennisbronnen dan geschiedenis (plan NT1 par. 11, NT3): bron.voorvoegsel (standaard "gs:") en bron.bronVorm
// "lijst" (de bronregel noemt alleen de bronnen van de vraag, zonder Canon). Zonder die velden werkt de motor precies als voorheen
// (tools/kennis/test-vergelijking.mjs).

import { maakSessie } from "../topo/sessie.js";
import { allesMinstensInOntwikkeling, telling } from "../topo/beheersing.js";
import { deckPick } from "../skills/flow.js";
import { maakVraag, LETTER } from "./sjablonen.js";

export var VOORVOEGSEL = "gs:";
export var STATUS_IN_APP = "akkoord";

export function maakMotor(bron) {
  var VRAAG = {};
  var AKKOORD = bron.vragen.filter(function(v) { return v.status === STATUS_IN_APP; });
  AKKOORD.forEach(function(v) { VRAAG[v.id] = v; });
  var VENSTER = {};
  (bron.vensters || []).forEach(function(w) { VENSTER[w.nr] = w; });
  var PREFIX = bron.voorvoegsel || VOORVOEGSEL;

  function sleutelVan(id) { var v = VRAAG[id]; return v ? PREFIX + v.id + "|" + LETTER[v.soort] : null; }
  function combinaties(def) { return AKKOORD.filter(function(v) { return v.vaardigheid === def.id; }).map(function(v) { return { o: 0, id: v.id }; }); }
  function sleutelsVan(o, id) { var s = sleutelVan(id); return s ? [s] : []; }
  var SLEUTELS = {};
  function sleutelsVanDef(def) {
    if (!SLEUTELS[def.id]) SLEUTELS[def.id] = combinaties(def).map(function(c) { return sleutelVan(c.id); }).sort();
    return SLEUTELS[def.id];
  }

  var SESSIE = maakSessie({ combinaties: combinaties, sleutelsVan: sleutelsVan, sleutelsVanDef: sleutelsVanDef });

  // De bron bij de uitleg: het venster van de Canon, en de onafhankelijke bron(nen)
  function bronTekst(v) {
    if (bron.bronVorm === "lijst") return "Bron: " + (v.bronnen || []).map(function(b) { return b.naam; }).join("; ") + ".";
    var w = v.venster ? VENSTER[v.venster] : null;
    var delen = [w ? "Canon van Nederland, venster " + w.naam : "Canon van Nederland"];
    // "eerder" (G1-3): twee vensters
    if (!w && v.vensters && v.vensters.length === 2) delen = ["Canon van Nederland, vensters " + VENSTER[v.vensters[0]].naam + " en " + VENSTER[v.vensters[1]].naam];
    (v.bronnen || []).forEach(function(b) { if (b.naam && b.naam.indexOf("Canon van Nederland") !== 0) delen.push(b.naam); });
    return "Bron: " + delen.join("; ") + ".";
  }

  return {
    startSessie: function(items, datum) { SESSIE.start(items, datum); },
    // Een vraag van vaardigheid def: eerst de keuze van de sessie (fouten, herhaling, aan de beurt, nieuw), anders een ronde langs
    // alle vragen (deckPick), nooit twee keer achter elkaar dezelfde als er een andere is
    maak: function(def, defs) {
      var k = SESSIE.kies(def, defs || [def]);
      if (!k) {
        var combos = combinaties(def);
        if (!combos.length) throw new Error("geen goedgekeurde vragen voor " + def.id);
        var c = deckPick(def.id, combos), vorig = SESSIE.laatste();
        if (vorig !== null && sleutelVan(c.id) === vorig && combos.length > 1) {
          var anders = combos.filter(function(x) { return sleutelVan(x.id) !== vorig; });
          c = anders[Math.floor(Math.random() * anders.length)];
        }
        k = { def: def, o: 0, id: c.id };
      }
      var v = VRAAG[k.id];
      var q = maakVraag(v);
      q.kennis = { sleutel: sleutelVan(v.id), defId: k.def.id, o: 0, id: v.id };
      // getypt (v.typen, schakelaar op Typen): een eigen item "|s", en ook het keuze-item (topo/sessie.js, kennis.typ)
      if (v.typen) q.kennis.typ = PREFIX + v.id + "|s";
      q.kennisUitleg = v.uitleg + " " + bronTekst(v);
      if (k.def !== def) q.vanSkillId = k.def.id;
      SESSIE.gevraagd(q);
      return q;
    },
    opAntwoord: function(q, goed, invoer) { return SESSIE.antwoord(q, goed, invoer); },
    // Na een fout antwoord: de uitleg van de vraag met de bron (plan G1 par. 5.2 punt 5)
    uitlegBijFout: function(q) { return q && q.kennisUitleg ? q.kennisUitleg : null; },
    sleutelsVanDef: sleutelsVanDef,
    itemsOk: function(def) { return allesMinstensInOntwikkeling(SESSIE.items(), sleutelsVanDef(def), def.niveau === "M"); },
    itemTelling: function(def, items) { return telling(items || SESSIE.items(), sleutelsVanDef(def), def.niveau === "M"); },
    sessieItems: function() { return SESSIE.items(); },
    aantalVragen: function(def) { return combinaties(def).length; },
  };
}
