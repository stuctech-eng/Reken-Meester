// Kennis & Geschiedenis (plan G1 par. 5): van een vraag uit de gegevens een vraag voor het oefenscherm maken. Alleen in de bundel die
// pas bij het openen van de modus laadt (motor.js).
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// De vier soorten (plan G1 par. 5): jaartal, feit en tijdvak met 4 keuzes (3 afleiders), eerder met 2 keuzes (1 afleider). De
// afleiders staan vast in de gegevens; hier worden alleen de keuzes geschud. Altijd kiezen (inputType "choice"): typen hoort bij
// Meesterschap (later, plan G1 par. 4).

import { shuffle } from "../skills/helpers.js";

// Het aantal afleiders per soort, en de letter van het kennisitem (plan G1 par. 6)
// zin (Nederlandse taal, NT3): twee zinnen, de goede en de foute (1 afleider)
export var AFLEIDERS = { jaartal: 3, feit: 3, tijdvak: 3, eerder: 1, zin: 1 };
export var LETTER = { jaartal: "j", feit: "f", tijdvak: "t", eerder: "e", zin: "z" };

// Een keuze die langer is dan dit: de kleinere letter op de knoppen (vraag.smallChoices, ChoiceGrid)
var LANG = 12;

export function maakVraag(v) {
  var nodig = AFLEIDERS[v.soort];
  if (nodig === undefined) throw new Error("onbekende soort vraag: " + v.soort + " (" + v.id + ")");
  if (!v.afleiders || v.afleiders.length !== nodig) throw new Error("vraag " + v.id + ": " + nodig + " afleiders nodig");
  var keuzes = [v.antwoord].concat(v.afleiders.map(function(a) { return a.tekst; }));
  return {
    question: v.vraag,
    answer: v.antwoord,
    choices: shuffle(keuzes),
    inputType: "choice",
    gradingRule: "choice_exact",
    tekstVraag: true,
    smallChoices: keuzes.some(function(k) { return String(k).length > LANG; }),
  };
}
