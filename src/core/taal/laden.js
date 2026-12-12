// Nederlandse taal (plan NT1 par. 11): laden bij het openen van een modus. Dit kleine bestand staat in de standaardbundel; de motor,
// de regels en de gegevens laden pas hier, met import(). Zelfde opzet als kennis/laden.js, maar daar los van: de modus Nederlandse
// geschiedenis blijft zo ongewijzigd (plan NT1 par. 11). Het samenvoegen van beide laders hoort bij NT3 (gedeelde kennis-motor).
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// maakLader(bronId) geeft de lader van een modus (subject.lader): laad() laadt (een keer; een mislukte lading mag opnieuw),
// start(items, datum) start de sessie met de opgeslagen itemstand.

var BRONBESTAND = {
  "spelling-werkwoorden": function() { return import("./werkwoorden.js"); },
};

var BEZIG = {}, MOTOR = {};

export function laadTaal(bronId) {
  if (!BEZIG[bronId]) {
    BEZIG[bronId] = Promise.resolve().then(function() {
      if (!BRONBESTAND[bronId]) throw new Error("onbekende taalbron: " + bronId);
      return Promise.all([import("./motor.js"), BRONBESTAND[bronId]()]);
    }).then(function(m) {
      MOTOR[bronId] = m[0].maakMotor(m[1]);
      return MOTOR[bronId];
    }, function(e) { delete BEZIG[bronId]; throw e; });
  }
  return BEZIG[bronId];
}

export function taal(bronId) {
  if (!MOTOR[bronId]) throw new Error("Nederlandse taal is nog niet geladen");
  return MOTOR[bronId];
}

export function maakLader(bronId) {
  return {
    laad: function() { return laadTaal(bronId); },
    start: function(items, datum) { taal(bronId).startSessie(items, datum); },
  };
}
