// Kennis & Geschiedenis (plan G1 par. 5): van een vraag uit de gegevens een vraag voor het oefenscherm maken. Alleen in de bundel die
// pas bij het openen van de modus laadt (motor.js).
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// De vier soorten (plan G1 par. 5): jaartal, feit en tijdvak met 4 keuzes (3 afleiders), eerder met 2 keuzes (1 afleider). De
// afleiders staan vast in de gegevens; hier worden alleen de keuzes geschud. Altijd kiezen (inputType "choice"): typen hoort bij
// Meesterschap (later, plan G1 par. 4).

import { shuffle } from "../skills/helpers.js";

// Het aantal afleiders per soort, en de letter van het kennisitem (plan G1 par. 6)
// twee (Nederlandse taal, NT3): twee keuzes, zoals de goede en de foute zin (1 afleider)
// drie (Nederlandse taal, NT7): drie keuzes, zoals die, dat of wat (2 afleiders)
export var AFLEIDERS = { jaartal: 3, feit: 3, tijdvak: 3, eerder: 1, twee: 1, drie: 2 };
export var LETTER = { jaartal: "j", feit: "f", tijdvak: "t", eerder: "e", twee: "k", drie: "d" };

// Een keuze die langer is dan dit: de kleinere letter op de knoppen (vraag.smallChoices, ChoiceGrid)
var LANG = 12;

export function maakVraag(v) {
  var nodig = AFLEIDERS[v.soort];
  if (nodig === undefined) throw new Error("onbekende soort vraag: " + v.soort + " (" + v.id + ")");
  if (!v.afleiders || v.afleiders.length !== nodig) throw new Error("vraag " + v.id + ": " + nodig + " afleiders nodig");
  var keuzes = [v.antwoord].concat(v.afleiders.map(function(a) { return a.tekst; }));
  var q = {
    question: v.vraag,
    answer: v.antwoord,
    choices: shuffle(keuzes),
    inputType: "choice",
    gradingRule: "choice_exact",
    tekstVraag: true,
    smallChoices: keuzes.some(function(k) { return String(k).length > LANG; }),
  };
  // v.typen (Nederlandse taal, NT3): de vraag mag ook getypt worden (schakelaar Kiezen | Typen van de modus); v.typen zijn de goede
  // antwoorden, de afleiders zijn fout zonder de melding "bijna goed" (naam_varianten). Bij Kiezen blijven het de keuzes.
  if (v.typen) {
    q.inputType = "naam";
    q.gradingRule = "naam_varianten";
    q.typHint = "Typ het woord";
    q.namen = { juist: v.typen.slice(), anderen: v.afleiders.map(function(a) { return [a.tekst]; }) };
    // v.alleenTypen (Meesterschap, NT4): altijd typen, los van de schakelaar
    if (v.alleenTypen) q.alleenTypen = true;
  }
  return q;
}
