// Testgegevens voor Kennis & Geschiedenis: een kleine bron met een vraag per status. Alleen voor de tests, nooit in de app.
// De inhoud is opzettelijk neutraal (geen historische bewering die in de app komt).
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.

export function maakFixture(echt) {
  var canon = echt.vensters[39];
  function vraag(id, status, vaardigheid, extra) {
    var v = {
      id: id, vaardigheid: vaardigheid, venster: canon.nr, soort: "feit",
      vraag: "Testvraag " + id + "?", antwoord: "A " + id,
      afleiders: [{ tekst: "B " + id, reden: "test" }, { tekst: "C " + id, reden: "test" }, { tekst: "D " + id, reden: "test" }],
      feit: "Testfeit " + id + ".", datering: null, uitleg: "Testuitleg " + id + ".",
      bronnen: [{ naam: "Canon van Nederland, venster " + canon.naam, url: canon.canonUrl, geraadpleegd: "2026-12-08" }, { naam: "Testbron", url: "https://example.org/test", geraadpleegd: "2026-12-08" }],
      status: status, statusDatum: "2026-12-08",
      controle: status === "akkoord" ? { eigenAntwoord: "A " + id, eigenBronnen: ["https://example.org/test"], redenering: "test", beoordeling: "test", uitkomst: "gelijk", afhandeling: "" } : null,
    };
    if (status === "afgekeurd") v.reden = "test";
    for (var k in (extra || {})) v[k] = extra[k];
    return v;
  }
  return {
    id: "test", naam: "Test", tijdvakken: echt.tijdvakken, hoofdlijnen: echt.hoofdlijnen, vensters: echt.vensters,
    vragen: [
      vraag("t-akkoord-1", "akkoord", "gs01"),
      vraag("t-akkoord-2", "akkoord", "gs01"),
      vraag("t-akkoord-3", "akkoord", "gs02"),
      vraag("t-concept", "concept", "gs01"),
      vraag("t-zelf", "zelf gecontroleerd", "gs01"),
      vraag("t-afgekeurd", "afgekeurd", "gs01"),
      vraag("t-jaar-1", "akkoord", "gs03", { soort: "jaartal", antwoord: "1900", afleiders: [{ tekst: "1901", reden: "test" }, { tekst: "1902", reden: "test" }, { tekst: "1903", reden: "test" }], datering: { soort: "exact", bron: "https://example.org/test" }, controle: { eigenAntwoord: "1900", eigenBronnen: ["https://example.org/test"], redenering: "test", beoordeling: "test", uitkomst: "gelijk", afhandeling: "" } }),
      vraag("t-jaar-2", "akkoord", "gs03", { soort: "jaartal", antwoord: "1910", afleiders: [{ tekst: "1911", reden: "test" }, { tekst: "1912", reden: "test" }, { tekst: "1913", reden: "test" }], datering: { soort: "exact", bron: "https://example.org/test" }, controle: { eigenAntwoord: "1910", eigenBronnen: ["https://example.org/test"], redenering: "test", beoordeling: "test", uitkomst: "gelijk", afhandeling: "" } }),
      // eerder (G1-3): twee vensters (hier tweemaal hetzelfde) en een paar van goedgekeurde jaartalvragen
      vraag("t-eerder", "akkoord", "gs02", { soort: "eerder", venster: null, vensters: [canon.nr, canon.nr], paar: ["t-jaar-1", "t-jaar-2"], afleiders: [{ tekst: "B t-eerder", reden: "test" }], uitleg: "Testuitleg 1900 en 1910." }),
    ],
  };
}
