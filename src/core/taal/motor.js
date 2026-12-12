// Nederlandse taal, Spelling (plan NT1 par. 10 en 11): de motor van de werkwoordspelling. Alleen in de bundel die pas bij het openen
// laadt (laden.js). Hergebruikt de sessie en de beheersing van Topografie en de ronde (deckPick) zonder ze te wijzigen, net als de
// motor van Kennis & Geschiedenis; die motor zelf blijft ongewijzigd (plan NT1 par. 11: geschiedenis aantoonbaar gelijk).
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Kennisitem (plan NT1 par. 10): de sleutel "nl:ww-<infinitief>|<constructie>", bijvoorbeeld "nl:ww-worden|pv-hij" (worden,
// persoonsvorm tegenwoordige tijd, hij). Een nieuwe zin met hetzelfde probleem is dus herhaling. Typen heeft een eigen sleutel
// ("|typ:pv-hij"). Het voorvoegsel "nl:" houdt de sleutels gescheiden van Topografie ("") en geschiedenis ("gs:").

import { maakSessie } from "../topo/sessie.js";
import { allesMinstensInOntwikkeling, telling } from "../topo/beheersing.js";
import { deckPick } from "../skills/flow.js";
import { shuffle } from "../skills/helpers.js";
import { werkwoord, vraag } from "./regels.js";

export var VOORVOEGSEL = "nl:ww-";

export function maakMotor(bron) {
  var WW = {};
  bron.WERKWOORDEN.forEach(function(rij, i) { WW[rij[0]] = werkwoord(rij, i); });
  var SETS = bron.SETS;

  function sleutelVan(id) { return VOORVOEGSEL + id; }
  function combinaties(def) { return (SETS[def.id] || []).map(function(c) { return { o: 0, id: c[0] + "|" + c[1] }; }); }
  function sleutelsVan(o, id) { return [sleutelVan(id)]; }
  var SLEUTELS = {};
  function sleutelsVanDef(def) {
    if (!SLEUTELS[def.id]) SLEUTELS[def.id] = combinaties(def).map(function(c) { return sleutelVan(c.id); }).sort();
    return SLEUTELS[def.id];
  }
  var SESSIE = maakSessie({ combinaties: combinaties, sleutelsVan: sleutelsVan, sleutelsVanDef: sleutelsVanDef });

  // De vraag voor het oefenscherm van combinatie id ("worden|pv-hij" of "worden|typ:pv-hij")
  function oefenvraag(id) {
    var d = id.split("|"), ww = WW[d[0]], typ = d[1].indexOf("typ:") === 0, c = typ ? d[1].slice(4) : d[1];
    if (!ww) throw new Error("onbekend werkwoord: " + d[0]);
    var v = vraag(ww, c);
    var q = {
      question: v.zin + " (" + ww.inf + ")",
      answer: v.antwoord,
      choices: shuffle(v.keuzes.slice()),
      inputType: "choice",
      gradingRule: "choice_exact",
      tekstVraag: true,
      smallChoices: v.keuzes.some(function(k) { return k.length > 12; }),
    };
    // Typen: het tekstvak van Topografie; de foute vormen staan bij "anderen", zodat ze fout zijn zonder de melding "bijna goed"
    // (grading.js, naam_varianten). Hoofdletters en spaties aan de randen tellen niet mee (plan NT1 par. 7).
    // Elke vraag kan getypt worden: met de schakelaar Kiezen | Typen van de modus (zoals bij Rekenen; NT3, wens van Dick). Bij
    // Kiezen blijven het de keuzes. De vaardigheden van Meesterschap (typ:) zijn altijd typen (alleenTypen).
    q.typHint = "Typ de vorm";
    q.inputType = "naam";
    q.gradingRule = "naam_varianten";
    q.namen = { juist: [v.antwoord], anderen: v.keuzes.filter(function(k) { return k !== v.antwoord; }).map(function(k) { return [k]; }) };
    if (typ) q.alleenTypen = true;
    q.taalUitleg = v.uitleg + " Bron: " + bron.BRON.naam + ".";
    q.taalRegel = v.regel;
    return q;
  }

  return {
    startSessie: function(items, datum) { SESSIE.start(items, datum); },
    maak: function(def, defs) {
      var k = SESSIE.kies(def, defs || [def]);
      if (!k) {
        var combos = combinaties(def);
        if (!combos.length) throw new Error("geen vragen voor " + def.id);
        var c = deckPick(def.id, combos), vorig = SESSIE.laatste();
        if (vorig !== null && sleutelVan(c.id) === vorig && combos.length > 1) {
          var anders = combos.filter(function(x) { return sleutelVan(x.id) !== vorig; });
          c = anders[Math.floor(Math.random() * anders.length)];
        }
        k = { def: def, o: 0, id: c.id };
      }
      var q = oefenvraag(k.id);
      q.kennis = { sleutel: sleutelVan(k.id), defId: k.def.id, o: 0, id: k.id };
      // Getypt bij een keuzevaardigheid (schakelaar op Typen): telt voor het typ-item van dezelfde vorm, en ook voor het keuze-item
      // (topo/sessie.js, kennis.typ; zoals bij Topografie)
      if (k.id.split("|")[1].indexOf("typ:") !== 0) q.kennis.typ = sleutelVan(k.id.replace("|", "|typ:"));
      if (k.def !== def) q.vanSkillId = k.def.id;
      SESSIE.gevraagd(q);
      return q;
    },
    oefenvraag: oefenvraag,
    opAntwoord: function(q, goed, invoer) { return SESSIE.antwoord(q, goed, invoer); },
    // Na een fout antwoord: de regel, met de bron (plan NT1 par. 6)
    uitlegBijFout: function(q) { return q && q.taalUitleg ? q.taalUitleg : null; },
    sleutelsVanDef: sleutelsVanDef,
    itemsOk: function(def) { return allesMinstensInOntwikkeling(SESSIE.items(), sleutelsVanDef(def), def.niveau === "M"); },
    itemTelling: function(def, items) { return telling(items || SESSIE.items(), sleutelsVanDef(def), def.niveau === "M"); },
    sessieItems: function() { return SESSIE.items(); },
    aantalVragen: function(def) { return combinaties(def).length; },
    combinaties: combinaties,
  };
}
