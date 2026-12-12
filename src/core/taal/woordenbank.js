// Nederlandse taal: de taalbank, deel woorden (plan NT1 par. 3). Het formaat en een kleine start (fase NT3); de echte woordenschat
// komt in NT4. Nog door geen enkele modus gebruikt; alle items staan op concept tot een vraag ze gebruikt en ze blind zijn gecontroleerd.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.
//
// Velden per woord:
//   id                 vaste id, los van domein en tekst ("w-<lemma>"); een nieuwe versie houdt dezelfde id
//   lemma, woordsoort  het woord zoals in de Woordenlijst, en de woordsoort (zelfstandig naamwoord, werkwoord, ...)
//   lidwoord, meervoud bij een zelfstandig naamwoord (null als nog niet nagekeken)
//   betekenis          eigen omschrijving (geen tekst uit een woordenboek overnemen)
//   synoniemen         [{ woord, context, voorbeeldzin }]: een synoniem geldt alleen in de genoemde context
//   tegenstelling      null of een vooraf gecontroleerd woord
//   register           neutraal, formeel, informeel, ouderwets of vaktaal
//   voorbeeldzin       eigen zin
//   uitspraak, verbuiging, woordfamilie: ruimte voor later (null of [])
//   kennissoort        woord (wat betekent het); versie, status, statusDatum, wijzigingscategorie zoals bij de stijlfouten
//   bronnen            [{ naam, url, geraadpleegd, passage }]

var WOORDEN = [
  {
    id: "w-pleonasme", lemma: "pleonasme", woordsoort: "zelfstandig naamwoord", lidwoord: "het", meervoud: null,
    betekenis: "Een woordgroep waarin een woord iets noemt wat al in een ander woord zit, zoals natte regen.",
    synoniemen: [], tegenstelling: null, register: "vaktaal", voorbeeldzin: "Een ronde cirkel is een bekend pleonasme.",
    uitspraak: null, verbuiging: null, woordfamilie: ["pleonastisch"],
    kennissoort: "woord", versie: 1, status: "concept", statusDatum: "2026-12-12", wijzigingscategorie: null,
    bronnen: [{ naam: "Onze Taal, Pleonasmen", url: "https://onzetaal.nl/educatie/ik-zit-op-de/basisschool/bijzondere-woorden/pleonasmen", geraadpleegd: "2026-12-12", passage: "Een pleonasme noemt een eigenschap die vanzelf al bij het hoofdwoord hoort." }],
  },
  {
    id: "w-tautologie", lemma: "tautologie", woordsoort: "zelfstandig naamwoord", lidwoord: "de", meervoud: null,
    betekenis: "Twee woorden of woordgroepen die allebei hetzelfde hele begrip noemen, zoals enkel en alleen.",
    synoniemen: [], tegenstelling: null, register: "vaktaal", voorbeeldzin: "Blij en verheugd is een tautologie.",
    uitspraak: null, verbuiging: null, woordfamilie: [],
    kennissoort: "woord", versie: 1, status: "concept", statusDatum: "2026-12-12", wijzigingscategorie: null,
    bronnen: [{ naam: "Algemeen letterkundig lexicon, tautologie (DBNL)", url: "https://www.dbnl.org/tekst/dela012alge01_01/dela012alge01_01_03190.php", geraadpleegd: "2026-12-12", passage: "Een begrip wordt twee keer volledig uitgedrukt, bijvoorbeeld enkel en alleen." }],
  },
  {
    id: "w-contaminatie", lemma: "contaminatie", woordsoort: "zelfstandig naamwoord", lidwoord: "de", meervoud: null,
    betekenis: "Een verkeerde vorm die ontstaat als je twee woorden of uitdrukkingen met bijna dezelfde betekenis door elkaar haalt.",
    synoniemen: [{ woord: "verhaspeling", context: "als taalkundige term", voorbeeldzin: "Zich beseffen is een verhaspeling van beseffen en zich realiseren." }],
    tegenstelling: null, register: "vaktaal", voorbeeldzin: "Zich irriteren is een bekende contaminatie.",
    uitspraak: null, verbuiging: null, woordfamilie: [],
    kennissoort: "woord", versie: 1, status: "concept", statusDatum: "2026-12-12", wijzigingscategorie: null,
    bronnen: [{ naam: "Team Taaladvies, contaminatie (taalkundige term)", url: "https://www.vlaanderen.be/team-taaladvies/taaladviezen/contaminatie-taalkundige-term", geraadpleegd: "2026-12-12", passage: "Twee woorden of uitdrukkingen met een verwante betekenis worden door elkaar gehaald; synoniem: verhaspeling." }],
  },
  {
    id: "w-verhaspeling", lemma: "verhaspeling", woordsoort: "zelfstandig naamwoord", lidwoord: "de", meervoud: null,
    betekenis: "Een vorm die ontstaat als je twee woorden of uitdrukkingen door elkaar haalt; als taalkundige term hetzelfde als contaminatie.",
    synoniemen: [{ woord: "contaminatie", context: "als taalkundige term", voorbeeldzin: "Door de war is een contaminatie van in de war en door elkaar." }],
    tegenstelling: null, register: "neutraal", voorbeeldzin: "Onafgezien van is een verhaspeling.",
    uitspraak: null, verbuiging: null, woordfamilie: ["verhaspelen"],
    kennissoort: "woord", versie: 1, status: "concept", statusDatum: "2026-12-12", wijzigingscategorie: null,
    bronnen: [{ naam: "Team Taaladvies, contaminatie (taalkundige term)", url: "https://www.vlaanderen.be/team-taaladvies/taaladviezen/contaminatie-taalkundige-term", geraadpleegd: "2026-12-12", passage: "Contaminatie, synoniem: verhaspeling." }],
  },
];

export default { id: "woorden-nl", woorden: WOORDEN };
