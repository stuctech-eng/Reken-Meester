// Sjabloon S1 benoem (plan T1 par. 1.5; plan T3 par. 3.4): een gebied is gemarkeerd op de kaart, kies of typ de naam.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Onderdeel: { sjabloon: "benoem", kaart, laag, prefix, vraag, typen }. De vraag:
//   question   o.vraag ("Welke provincie is oranje?"); is het gemarkeerde item water in een laag met vlakken (bron.isWater), dan
//              tekent de kaart het blauw met een oranje rand en wordt "is oranje?" "heeft een oranje rand?" (Dick 02-12-2026)
//   answer     de naam van het gemarkeerde gebied (naamVan)
//   choices    hoogstens 4 namen uit dezelfde vraagset, met een buur als die er is (plan T4 par. 8; smallChoices: namen in de
//              kleinere letter van het keuzeraster)
//   kaart      { kaart, laag, antwoordId, focus, stand: "toon" }: het oefenscherm toont de kaart boven het antwoord, met het gebied
//              gemarkeerd; tikken kiest niets (zoomen en slepen wel)
//   typen      alleen met o.typen: inputType "naam" en nakijkregel "naam_varianten" (plan T3 par. 3.3), met de namen die de regel
//              nodig heeft: namen.juist = de voorkeursnaam en de goedgekeurde varianten; namen.anderen = per ander gebied van de laag
//              zijn namen. Zonder Typen (of zonder o.typen) is het kiezen.
//   keuzeIds   T5c-3 (nb23, optioneel): de foute keuzes komen uit deze items in plaats van uit de laag (de vier grensgebieden
//              staan elk in een andere laag); alleen kiezen
//   startZoom  E1-3 (eu01, optioneel): de kaart begint op deze zoomstap, met het gemarkeerde gebied in het midden; zo kan de
//              leerling meteen slepen (op de kleine wereldkaart past bij x1 alles en valt er niets te slepen; Dick 01-12-2026)

import { shuffle } from "../../skills/helpers.js";
import { vraagIds, alleenVan, beginbeeld } from "./wijs-aan.js";
import { kiesFout } from "./foutkeuze.js";

export function maakBenoem(bron) {
  return function(o, id) {
    var l = bron.laag(o.kaart, o.laag), ids = vraagIds(l, o.prefix, o.zonder, alleenVan(bron, o));
    if (ids.indexOf(id) < 0) throw new Error("gebied " + id + " hoort niet bij de laag " + o.laag);
    var naam = bron.naamVan(id);
    var pool = o.keuzeIds ? o.keuzeIds : ids;
    var anderen = kiesFout(pool.filter(function(x) { return x !== id; }), o.keuzeIds ? [] : bron.buren(id), 3).map(function(x) { return bron.naamVan(x); });
    var water = l.soort === "vlak" && bron.isWater && bron.isWater(id);
    var q = {
      question: water ? o.vraag.replace(/ is oranje\?$/, " heeft een oranje rand?") : o.vraag,
      answer: naam,
      choices: shuffle([naam].concat(anderen)),
      tekstVraag: true,
      smallChoices: true,
      kaart: { kaart: o.kaart, laag: o.laag, antwoordId: id, focus: beginbeeld(bron, o, ids), stand: "toon" },
    };
    if (o.startZoom) q.kaart.startZoom = o.startZoom;
    if (o.samen) q.kaart.samen = o.samen;
    // o.alleenTypen (T5a, nb24, Meesterschap): altijd typen, ook als de modus op Kiezen staat (het oefenscherm, alleenTypen)
    if (o.alleenTypen) q.alleenTypen = true;
    if (o.typen || o.alleenTypen) {
      q.inputType = "naam";
      q.gradingRule = "naam_varianten";
      q.namen = {
        juist: bron.namenVan(id),
        anderen: l.items.filter(function(it) { return it.id !== id; }).map(function(it) { return bron.namenVan(it.id); }),
      };
    }
    return q;
  };
}
