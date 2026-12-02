// Sjabloon S4 vlag (plan T1 deel 4, par. 4.1; vl01, vl02): vlag -> land kiezen, en land -> vlag uit vier.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Onderdeel: { sjabloon: "vlag", richting, ids }.
//   richting  "land": de vlag als tekening bij de vraag (vraag.figuur, soort "vlag"), vier namen als keuze ("Van welk land is deze
//             vlag?"); "vlag": de naam in de vraag, vier vlaggen als keuze ("Welke vlag hoort bij Italie?"; vraag.keuzeVlaggen, de
//             knoppen tonen de vlag, de keuze zelf is de naam, zodat nakijken en de uitleg gelijk blijven)
//   ids       de landen (ISO alpha3) van het onderdeel; de foute keuzes komen uit dezelfde lijst
// Foute keuzes: minstens een vlag die erop lijkt (LIJKT_OP, de verwarringsgroepen van plan T1 par. 4.1), als die er bij de
// kandidaten is; de rest willekeurig (kiesFout).

import { shuffle } from "../../skills/helpers.js";
import { kiesFout } from "./foutkeuze.js";

// De verwarringsgroepen van plan T1 par. 4.1, voor zover in Europa (de grenslanden meegerekend)
export var LIJKT_OP = [
  ["NLD", "LUX", "RUS", "SVN", "SVK", "SRB", "HRV"],
  ["ROU", "AND", "MDA"],
  ["MCO", "POL"],
  ["IRL", "ITA"],
  ["DNK", "SWE", "NOR", "FIN", "ISL"],
  ["DEU", "BEL"],
  ["HUN", "BGR"],
];
export function lijktOp(id) {
  var uit = [];
  LIJKT_OP.forEach(function(g) { if (g.indexOf(id) >= 0) g.forEach(function(x) { if (x !== id) uit.push(x); }); });
  return uit;
}

export function maakVlag(bron) {
  return function(o, id) {
    var v = bron.vlag(id);
    if (!v) throw new Error("geen vlag voor " + id);
    var naam = bron.naamVan(id);
    var pool = o.ids.filter(function(x) { return x !== id && !!bron.vlag(x); });
    var fout = kiesFout(pool, lijktOp(id), 3);
    var namen = [naam].concat(fout.map(function(x) { return bron.naamVan(x); }));
    if (o.richting === "land") {
      return {
        question: "Van welk land is deze vlag?",
        answer: naam,
        choices: shuffle(namen),
        tekstVraag: true,
        smallChoices: true,
        figuur: { soort: "vlag", svg: v.svg, b: v.b, h: v.h },
      };
    }
    var keuzeVlaggen = {};
    [id].concat(fout).forEach(function(x) { var w = bron.vlag(x); keuzeVlaggen[bron.naamVan(x)] = { svg: w.svg, b: w.b, h: w.h }; });
    return {
      question: "Welke vlag hoort bij " + naam + "?",
      answer: naam,
      choices: shuffle(namen),
      tekstVraag: true,
      keuzeVlaggen: keuzeVlaggen,
    };
  };
}
