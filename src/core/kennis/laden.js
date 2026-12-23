// Kennis & Geschiedenis (plan G1 par. 7): laden bij het openen van een modus. Dit kleine bestand staat in de standaardbundel; de
// motor en de gegevens (motor.js, sjablonen.js en de bron) laden pas hier, met import(). Naar het voorbeeld van topo/laden.js,
// maar daar los van (G1 technisch onderzoek par. 7: de kern van Topografie blijft ongewijzigd).
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// maakLader(bronId) geeft de lader van een modus (subject.lader): laad() laadt (een keer; een mislukte lading mag opnieuw),
// start(items, datum) start de sessie met de opgeslagen itemstand. ModusLader, App en SubjectScreen gebruiken die alleen bij een
// modus met een lader.

var BRONBESTAND = {
  "geschiedenis-nl": function() { return import("./geschiedenis-nl.js"); },
  // Nederlandse taal, Taalgebruik en stijl (NT3): dezelfde motor, met eigen voorvoegsel en bronregel (bron.voorvoegsel, bron.bronVorm)
  "stijl-nl": function() { return import("../taal/stijl.js"); },
  // Nederlandse taal, Woordenschat (NT4)
  "woordenschat-nl": function() { return import("../taal/woordenschat.js"); },
  // Nederlandse taal, Woordpuzzels (NT5)
  "puzzels-nl": function() { return import("../taal/puzzels.js"); },
  // Nederlandse taal, Schrijven (NT6)
  "schrijven-nl": function() { return import("../taal/schrijven.js"); },
  // Nederlandse taal, Grammatica (NT7)
  "grammatica-nl": function() { return import("../taal/grammatica.js"); },
  "woordspelling-nl": function() { return import("../taal/woordspelling.js"); },
  "spreekwoorden-nl": function() { return import("../taal/spreekwoorden.js"); },
};

var BEZIG = {}, MOTOR = {};

export function laadKennis(bronId) {
  if (!BEZIG[bronId]) {
    BEZIG[bronId] = Promise.resolve().then(function() {
      if (!BRONBESTAND[bronId]) throw new Error("onbekende kennisbron: " + bronId);
      return Promise.all([import("./motor.js"), BRONBESTAND[bronId]()]);
    }).then(function(m) {
      MOTOR[bronId] = m[0].maakMotor(m[1].default);
      return MOTOR[bronId];
    }, function(e) { delete BEZIG[bronId]; throw e; });
  }
  return BEZIG[bronId];
}

export function kennis(bronId) {
  if (!MOTOR[bronId]) throw new Error("kennisbron " + bronId + " is nog niet geladen");
  return MOTOR[bronId];
}

export function maakLader(bronId) {
  return {
    laad: function() { return laadKennis(bronId); },
    start: function(items, datum) { kennis(bronId).startSessie(items, datum); },
  };
}
