// Onderdelen + adaptieve skill engine (onderdeel-onafhankelijk)
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.

import { OPTELLEN_SKILLS, OPTELLEN_ORDER } from "./skills/optellen.js";
import { AFTREK_SKILLS, AFTREK_ORDER } from "./skills/aftrekken.js";
import { MAAL_SKILLS, MAAL_ORDER } from "./skills/vermenigvuldigen.js";
import { DEEL_SKILLS, DEEL_ORDER } from "./skills/delen.js";
import { BREUK_SKILLS, BREUK_ORDER } from "./skills/breuken.js";
import { GELD_SKILLS, GELD_ORDER } from "./skills/geld.js";
import { KOMMA_SKILLS, KOMMA_ORDER } from "./skills/kommagetallen.js";
import { METEN_SKILLS, METEN_ORDER } from "./skills/meten.js";
import { TIJD_SKILLS, TIJD_ORDER } from "./skills/tijd.js";
import { PROCENT_SKILLS, PROCENT_ORDER } from "./skills/procenten.js";
import { REIS_SKILLS, REIS_ORDER } from "./skills/reizen.js";
import { WISK_GETALLEN_SKILLS, WISK_GETALLEN_ORDER } from "./skills/wiskunde-getallen.js";
import { WISK_ALGEBRA_SKILLS, WISK_ALGEBRA_ORDER } from "./skills/wiskunde-algebra.js";
import { WISK_ALGEBRA2_SKILLS, WISK_ALGEBRA2_ORDER } from "./skills/wiskunde-algebra2.js";
import { WISK_MEETKUNDE_SKILLS, WISK_MEETKUNDE_ORDER } from "./skills/wiskunde-meetkunde.js";
import { WISK_STATISTIEK_SKILLS, WISK_STATISTIEK_ORDER } from "./skills/wiskunde-statistiek.js";
import { WISK_FUNCTIES_SKILLS, WISK_FUNCTIES_ORDER } from "./skills/wiskunde-functies.js";
import { TOPO_NLBE_SKILLS, TOPO_NLBE_ORDER, TOPO_NLBE_KAARTEN, topoNlbeDelen } from "./topo/vaardigheden-nlbe.js";
import { TOPO_EUROPA_SKILLS, TOPO_EUROPA_ORDER, TOPO_EUROPA_KAARTEN } from "./topo/vaardigheden-europa.js";
import { TOPO_VLAGGEN_SKILLS, TOPO_VLAGGEN_ORDER, TOPO_VLAGGEN_KAARTEN } from "./topo/vaardigheden-vlaggen.js";
import { TOPO_ZICHTBAAR } from "./topo/zichtbaar.js";
import { GESCH_NL_SKILLS, GESCH_NL_ORDER, LADER_GESCHIEDENIS_NL } from "./kennis/vaardigheden-geschiedenis.js";
import { SPELLING_SKILLS, SPELLING_ORDER, LADER_SPELLING } from "./taal/vaardigheden-spelling.js";
import { STIJL_SKILLS, STIJL_ORDER, LADER_STIJL } from "./taal/vaardigheden-stijl.js";
import { WOORDENSCHAT_SKILLS, WOORDENSCHAT_ORDER, LADER_WOORDENSCHAT } from "./taal/vaardigheden-woordenschat.js";
import { PUZZEL_SKILLS, PUZZEL_ORDER, LADER_PUZZELS } from "./taal/vaardigheden-puzzels.js";
import { SCHRIJF_SKILLS, SCHRIJF_ORDER, LADER_SCHRIJVEN } from "./taal/vaardigheden-schrijven.js";
import { GRAMMATICA_SKILLS, GRAMMATICA_ORDER, LADER_GRAMMATICA } from "./taal/vaardigheden-grammatica.js";
import { WOORDSPELLING_SKILLS, WOORDSPELLING_ORDER, LADER_WOORDSPELLING } from "./taal/vaardigheden-woordspelling.js";
import { SPREEKWOORDEN_SKILLS, SPREEKWOORDEN_ORDER, LADER_SPREEKWOORDEN } from "./taal/vaardigheden-spreekwoorden.js";

// group: de hoofdgroep op Home ("rekenen", "wiskunde", "topografie", "kennis" of "taal"). sub: het tussenkopje binnen Rekenen
// ("basis", "getallen", "praktisch"); alleen voor de weergave op Home, niet voor opslag of voortgang.
export var SUBJECTS = [
  {
    id: "optellen",
    label: "Optellen",
    icon: "+",
    color: "#4f46e5",
    lightColor: "#eef2ff",
    description: "Getallen bij elkaar optellen",
    available: true,
    levels: 10,
    group: "rekenen",
    sub: "basis",
  },
  {
    id: "aftrekken",
    label: "Aftrekken",
    icon: "−",
    color: "#0891b2",
    lightColor: "#ecfeff",
    description: "Getallen van elkaar aftrekken",
    available: true,
    levels: 10,
    group: "rekenen",
    sub: "basis",
  },
  {
    id: "vermenigvuldigen",
    label: "Vermenigvuldigen",
    icon: "×",
    color: "#059669",
    lightColor: "#ecfdf5",
    description: "Tafels en vermenigvuldigen",
    available: true,
    levels: 10,
    group: "rekenen",
    sub: "basis",
  },
  {
    id: "delen",
    label: "Delen",
    icon: "÷",
    color: "#d97706",
    lightColor: "#fffbeb",
    description: "Delen en verdelen",
    available: true,
    levels: 10,
    group: "rekenen",
    sub: "basis",
  },
  {
    id: "breuken",
    label: "Breuken",
    icon: "½",
    color: "#c026d3",
    lightColor: "#fdf4ff",
    description: "Breuken begrijpen en rekenen",
    available: true,
    levels: 10,
    group: "rekenen",
    sub: "getallen",
  },
  {
    id: "geld",
    label: "Geld",
    icon: "€",
    color: "#e11d48",
    lightColor: "#fff1f2",
    description: "Rekenen met euro's en centen",
    available: true,
    levels: 10,
    group: "rekenen",
    sub: "getallen",
  },
  {
    id: "kommagetallen",
    label: "Kommagetallen",
    icon: "0,1",
    color: "#7c3aed",
    lightColor: "#f5f3ff",
    description: "Tienden en honderdsten",
    available: true,
    levels: 10,
    group: "rekenen",
    sub: "getallen",
  },
  {
    id: "meten",
    label: "Meten",
    icon: "m",
    color: "#0d9488",
    lightColor: "#f0fdfa",
    description: "Lengte, gewicht en inhoud",
    available: true,
    levels: 10,
    group: "rekenen",
    sub: "praktisch",
  },
  {
    id: "tijd",
    label: "Tijd",
    icon: "u",
    color: "#2563eb",
    lightColor: "#eff6ff",
    description: "Klok, duur en kalender",
    available: true,
    levels: 10,
    group: "rekenen",
    sub: "praktisch",
  },
  {
    id: "procenten",
    label: "Procenten",
    icon: "%",
    color: "#ea580c",
    lightColor: "#fff7ed",
    description: "Procent, verhouding en schaal",
    available: true,
    levels: 10,
    group: "rekenen",
    sub: "praktisch",
  },
  {
    id: "reizen",
    label: "Reizen",
    icon: "km",
    color: "#65a30d",
    lightColor: "#f7fee7",
    description: "Afstand, reistijd en kosten",
    available: true,
    levels: 10,
    group: "rekenen",
    sub: "praktisch",
  },
  {
    id: "wiskunde_getallen",
    label: "Getallen en rekenregels",
    icon: "x²",
    color: "#475569",
    lightColor: "#f1f5f9",
    description: "Negatief, volgorde, breuken, machten en wortels",
    available: true,
    levels: 10,
    group: "wiskunde",
  },
  {
    id: "wiskunde_algebra",
    label: "Algebra",
    icon: "x=",
    color: "#334155",
    lightColor: "#f1f5f9",
    description: "Uitdrukkingen, haakjes en vergelijkingen. Aanbevolen: eerst Getallen en rekenregels",
    available: true,
    levels: 10,
    group: "wiskunde",
  },
  {
    id: "wiskunde_algebra2",
    label: "Algebra 2",
    icon: "ax²",
    color: "#1e293b",
    lightColor: "#f1f5f9",
    description: "Haakjes keer haakjes, kwadratisch en stelsels. Aanbevolen: eerst Algebra",
    available: true,
    levels: 10,
    group: "wiskunde",
  },
  {
    id: "wiskunde_meetkunde",
    label: "Meetkunde",
    icon: "△",
    color: "#0f172a",
    lightColor: "#f1f5f9",
    description: "Hoeken, oppervlakte, cirkel, Pythagoras, inhoud en gelijkvormigheid. Aanbevolen: eerst Algebra",
    available: true,
    levels: 10,
    group: "wiskunde",
  },
  {
    id: "wiskunde_statistiek",
    label: "Statistiek en kans",
    icon: "\u2156",
    color: "#64748b",
    lightColor: "#f1f5f9",
    description: "Gegevens, diagrammen, gemiddelde en kans. Aanbevolen: eerst Breuken en Procenten",
    available: true,
    levels: 10,
    group: "wiskunde",
  },
  {
    id: "wiskunde_functies",
    label: "Functies",
    icon: "f(x)",
    color: "#4b5563",
    lightColor: "#f1f5f9",
    description: "Formules, tabellen en grafieken: lineair, kwadratisch en exponentieel. Aanbevolen: eerst Algebra",
    available: true,
    levels: 10,
    group: "wiskunde",
  },
];

// Topografie (plan T3): zichtbaar volgens zichtbaar.js (sinds 25-11-2026 ook in productie). kaarten: de kaarten die de app laadt voordat het
// oefenscherm opent (laden.js, ModusLader in App.jsx).
// delenVoor (T5c): welke delen van de kaart het oefenscherm daarbij laadt (kaartdelen.js), per stand van de vaardigheden.
if (TOPO_ZICHTBAAR) {
  SUBJECTS.push({
    id: "topo_nlbe",
    label: "Nederland en België",
    icon: "NL",
    color: "#15803d",
    lightColor: "#f0fdf4",
    description: "Provincies, steden en buren aanwijzen op de kaart",
    available: true,
    levels: 10,
    group: "topografie",
    kaarten: TOPO_NLBE_KAARTEN,
    delenVoor: topoNlbeDelen,
  });
  // E1 (plan E1): de modus Europa, deel E1-1 (eu02 tot en met eu10); de kaart in een keer (geen delen)
  SUBJECTS.push({
    id: "topo_europa",
    label: "Europa",
    icon: "EU",
    color: "#1d4ed8",
    lightColor: "#eff6ff",
    description: "Landen en hoofdsteden van Europa op de kaart",
    available: true,
    levels: 10,
    group: "topografie",
    kaarten: TOPO_EUROPA_KAARTEN,
  });
  // V1 (plan T1 deel 4): de modus Vlaggen, vl01 en vl02 (de vlaggen van Europa); de vlaggen laden bij het openen (laden.js)
  SUBJECTS.push({
    id: "topo_vlaggen",
    label: "Vlaggen",
    icon: "VL",
    color: "#b91c1c",
    lightColor: "#fef2f2",
    description: "De vlaggen van Europa herkennen",
    available: true,
    levels: 2,
    group: "topografie",
    kaarten: TOPO_VLAGGEN_KAARTEN,
  });
}

// Kennis & Geschiedenis (plan G1): de modus Nederlandse geschiedenis, deel G1-1 (gs01 en gs02). lader: laden en de sessie starten
// (kennis/laden.js; ModusLader, App en SubjectScreen gebruiken die in plaats van de kaarten). geenKladblok: geen kladblok, en na een
// fout antwoord schuift het scherm naar beneden, zoals bij Topografie (PracticeScreen).
SUBJECTS.push({
  id: "gs_nederland",
  label: "Nederlandse geschiedenis",
  icon: "NL",
  color: "#92400e",
  lightColor: "#fffbeb",
  description: "De Canon van Nederland: tijdvakken, vensters en jaartallen",
  available: true,
  levels: 2,
  group: "kennis",
  lader: LADER_GESCHIEDENIS_NL,
  geenKladblok: true,
});

// Nederlandse taal (plan NT1): de modus Spelling, met de werkwoordspelling (NT1 en NT2). lader en geenKladblok zoals bij
// Nederlandse geschiedenis (taal/laden.js).
SUBJECTS.push({
  id: "nl_spelling",
  label: "Spelling",
  icon: "Aa",
  color: "#1e3a8a",
  lightColor: "#eff6ff",
  description: "Werkwoorden: d, t of dt, verleden tijd en voltooid deelwoord",
  available: true,
  levels: 3,
  group: "taal",
  lader: LADER_SPELLING,
  geenKladblok: true,
});

// Nederlandse taal (plan NT1, fase NT3): de modus Taalgebruik en stijl, op de kennis-motor (kennis/laden.js, bron "stijl-nl")
SUBJECTS.push({
  id: "nl_stijl",
  label: "Taalgebruik en stijl",
  icon: "¶",
  color: "#0f766e",
  lightColor: "#f0fdfa",
  description: "Dubbelop, verhaspelingen, tautologie en pleonasme",
  available: true,
  levels: 2,
  group: "taal",
  lader: LADER_STIJL,
  geenKladblok: true,
});

// Nederlandse taal (plan NT1, fase NT4): de modus Woordenschat, op de kennis-motor (kennis/laden.js, bron "woordenschat-nl")
SUBJECTS.push({
  id: "nl_woordenschat",
  label: "Woordenschat",
  icon: "\u201c\u201d",
  color: "#7c2d12",
  lightColor: "#fff7ed",
  description: "Bijna vergeten woorden, synoniemen en uitdrukkingen",
  available: true,
  levels: 3,
  group: "taal",
  lader: LADER_WOORDENSCHAT,
  geenKladblok: true,
});

// Nederlandse taal (plan NT1, fase NT5): de modus Woordpuzzels, op de kennis-motor (kennis/laden.js, bron "puzzels-nl")
SUBJECTS.push({
  id: "nl_puzzels",
  label: "Woordpuzzels",
  icon: "\u25a6",
  color: "#4c1d95",
  lightColor: "#f5f3ff",
  description: "Husselwoorden, uitdrukkingen afmaken en kruiswoord",
  available: true,
  levels: 3,
  group: "taal",
  lader: LADER_PUZZELS,
  geenKladblok: true,
});

// Nederlandse taal (plan NT1, fase NT6): de modus Schrijven, op de kennis-motor (kennis/laden.js, bron "schrijven-nl"), met het
// schrijfblok (PracticeScreen, Schrijfblok.jsx) in plaats van het kladblok
SUBJECTS.push({
  id: "nl_schrijven",
  label: "Schrijven",
  icon: "\u270d\ufe0f",
  color: "#9d174d",
  lightColor: "#fdf2f8",
  description: "Aanhef, slotgroet, u of je, en een schrijfblok om zelf te schrijven",
  available: true,
  levels: 2,
  group: "taal",
  lader: LADER_SCHRIJVEN,
  geenKladblok: true,
  schrijfblok: true,
});

// Nederlandse taal (plan NT1, fase NT7): de modus Grammatica, op de kennis-motor (kennis/laden.js, bron "grammatica-nl")
SUBJECTS.push({
  id: "nl_grammatica",
  label: "Grammatica",
  icon: "\u00a7",
  color: "#065f46",
  lightColor: "#ecfdf5",
  description: "Persoonsvorm en onderwerp, die of dat, hun of hen, dan of als",
  available: true,
  levels: 2,
  group: "taal",
  lader: LADER_GRAMMATICA,
  geenKladblok: true,
});

// Nederlandse taal (plan NT1, fase NT8): de modus Woordspelling, op de kennis-motor (kennis/laden.js, bron "woordspelling-nl")
SUBJECTS.push({
  id: "nl_woordspelling",
  label: "Woordspelling",
  icon: "ij",
  color: "#1e40af",
  lightColor: "#eff6ff",
  description: "Ei of ij, au of ou, de tussen-n en hoofdletters",
  available: true,
  levels: 2,
  group: "taal",
  lader: LADER_WOORDSPELLING,
  geenKladblok: true,
});

// Nederlandse taal (plan NT1, fase NT9): de modus Spreekwoorden, op de kennis-motor (kennis/laden.js, bron "spreekwoorden-nl")
SUBJECTS.push({
  id: "nl_spreekwoorden",
  label: "Spreekwoorden",
  icon: "\u00bb",
  color: "#92400e",
  lightColor: "#fffbeb",
  description: "Wat betekent het, maak het af, en welk spreekwoord past?",
  available: true,
  levels: 2,
  group: "taal",
  lader: LADER_SPREEKWOORDEN,
  geenKladblok: true,
});

export function getSubject(id) {
  return SUBJECTS.find(function(s) { return s.id === id; }) || SUBJECTS[0];
}

// ─────────────────────────────────────────────────────────────────
// SKILL-REGISTER PER ONDERDEEL
//
// Elk onderdeel levert zijn eigen skills en volgorde aan.
// Nieuw onderdeel = eigen bestand in ./skills/ + één regel hier.
// Onbekend onderdeel valt terug op optellen (zelfde gedrag als getSubject).
// ─────────────────────────────────────────────────────────────────

export var SUBJECT_SKILLS = {
  optellen: { skills: OPTELLEN_SKILLS, order: OPTELLEN_ORDER },
  aftrekken: { skills: AFTREK_SKILLS, order: AFTREK_ORDER },
  vermenigvuldigen: { skills: MAAL_SKILLS, order: MAAL_ORDER },
  delen: { skills: DEEL_SKILLS, order: DEEL_ORDER },
  breuken: { skills: BREUK_SKILLS, order: BREUK_ORDER },
  geld: { skills: GELD_SKILLS, order: GELD_ORDER },
  kommagetallen: { skills: KOMMA_SKILLS, order: KOMMA_ORDER },
  meten: { skills: METEN_SKILLS, order: METEN_ORDER },
  tijd: { skills: TIJD_SKILLS, order: TIJD_ORDER },
  procenten: { skills: PROCENT_SKILLS, order: PROCENT_ORDER },
  reizen: { skills: REIS_SKILLS, order: REIS_ORDER },
  wiskunde_getallen: { skills: WISK_GETALLEN_SKILLS, order: WISK_GETALLEN_ORDER },
  wiskunde_algebra: { skills: WISK_ALGEBRA_SKILLS, order: WISK_ALGEBRA_ORDER },
  wiskunde_algebra2: { skills: WISK_ALGEBRA2_SKILLS, order: WISK_ALGEBRA2_ORDER },
  wiskunde_meetkunde: { skills: WISK_MEETKUNDE_SKILLS, order: WISK_MEETKUNDE_ORDER },
  wiskunde_statistiek: { skills: WISK_STATISTIEK_SKILLS, order: WISK_STATISTIEK_ORDER },
  wiskunde_functies: { skills: WISK_FUNCTIES_SKILLS, order: WISK_FUNCTIES_ORDER },
};
if (TOPO_ZICHTBAAR) SUBJECT_SKILLS.topo_nlbe = { skills: TOPO_NLBE_SKILLS, order: TOPO_NLBE_ORDER };
if (TOPO_ZICHTBAAR) SUBJECT_SKILLS.topo_europa = { skills: TOPO_EUROPA_SKILLS, order: TOPO_EUROPA_ORDER };
if (TOPO_ZICHTBAAR) SUBJECT_SKILLS.topo_vlaggen = { skills: TOPO_VLAGGEN_SKILLS, order: TOPO_VLAGGEN_ORDER };
SUBJECT_SKILLS.gs_nederland = { skills: GESCH_NL_SKILLS, order: GESCH_NL_ORDER };
SUBJECT_SKILLS.nl_spelling = { skills: SPELLING_SKILLS, order: SPELLING_ORDER };
SUBJECT_SKILLS.nl_stijl = { skills: STIJL_SKILLS, order: STIJL_ORDER };
SUBJECT_SKILLS.nl_woordenschat = { skills: WOORDENSCHAT_SKILLS, order: WOORDENSCHAT_ORDER };
SUBJECT_SKILLS.nl_puzzels = { skills: PUZZEL_SKILLS, order: PUZZEL_ORDER };
SUBJECT_SKILLS.nl_schrijven = { skills: SCHRIJF_SKILLS, order: SCHRIJF_ORDER };
SUBJECT_SKILLS.nl_grammatica = { skills: GRAMMATICA_SKILLS, order: GRAMMATICA_ORDER };
SUBJECT_SKILLS.nl_woordspelling = { skills: WOORDSPELLING_SKILLS, order: WOORDSPELLING_ORDER };
SUBJECT_SKILLS.nl_spreekwoorden = { skills: SPREEKWOORDEN_SKILLS, order: SPREEKWOORDEN_ORDER };

function getSubjectSkills(subjectId) {
  if (Object.prototype.hasOwnProperty.call(SUBJECT_SKILLS, subjectId)) {
    return SUBJECT_SKILLS[subjectId];
  }
  return SUBJECT_SKILLS.optellen;
}

export function getSkillList(subjectId) {
  return getSubjectSkills(subjectId).skills;
}

export function getSkillOrder(subjectId) {
  return getSubjectSkills(subjectId).order;
}

export function getSkill(subjectId, id) {
  var skills = getSkillList(subjectId);
  return skills.find(function(s) { return s.id === id; }) || skills[0];
}

export function getSkillByIndex(subjectId, idx) {
  var id = getSkillOrder(subjectId)[idx];
  return id ? getSkill(subjectId, id) : null;
}

// ── ADAPTIVE: welke skill als volgende? ──────────────────────────
// skillStats: { [skillId]: { correct: n, attempts: n, mastered: bool } }
// Geeft terug: { skillId, reason }

export function getNextSkill(subjectId, skillStats) {
  skillStats = skillStats || {};
  var order = getSkillOrder(subjectId);

  // Zoek de eerste skill in de volgorde die nog niet beheerst is
  for (var i = 0; i < order.length; i++) {
    var id    = order[i];
    var skill = getSkill(subjectId, id);
    var stats = skillStats[id] || { correct: 0, attempts: 0, mastered: false };

    if (stats.mastered) continue;

    // Als vorige skill ook niet beheerst: herhaal die eerst
    if (i > 0) {
      var prevId    = order[i - 1];
      var prevStats = skillStats[prevId] || { correct: 0, attempts: 0, mastered: false };
      if (!prevStats.mastered) {
        return { skillId: prevId, reason: "herhaling" };
      }
    }

    return { skillId: id, reason: stats.attempts === 0 ? "nieuw" : "oefenen" };
  }

  // Alles beheerst: gecontroleerd stoppen
  return { skillId: null, reason: "voltooid" };
}

// ── PROGRESS CHECK ────────────────────────────────────────────────
// Controleer of een skill beheerst is na een sessie-update.
// Geeft de bijgewerkte skillStats terug.

// Masteryregel: minCorrect correct (opgeslagen + sessie) EN minstens 4 vragen in de sessie
// EN minstens 70% accuracy in de sessie (zelfde regel als de promotie in PracticeScreen)
function meetsMastery(skill, storedCorrect, sessionCorrect, sessionTotal) {
  var sessionAcc = sessionTotal > 0 ? (sessionCorrect / sessionTotal) : 0;
  return (storedCorrect + sessionCorrect) >= (skill.minCorrect || 8) && sessionTotal >= 4 && sessionAcc >= 0.70;
}

// promotionSnap (optioneel): { correct, total } van deze skill in de sessie op het moment
// van de live-promotie. De engine toetst die momentopname aan dezelfde masteryregel,
// zodat latere fouten in dezelfde sessie een geldige promotie niet ongedaan maken.
// voorwaardeOk (optioneel, alleen Topografie, plan T4 par. 4.5): false = de itemVoorwaarde is niet vervuld, dan wordt de
// vaardigheid in deze sessie niet beheerst. Afwezig (rekenen en wiskunde): de regel van voor T4.
export function updateSkillStats(subjectId, skillStats, skillId, sessionCorrect, sessionTotal, promotionSnap, voorwaardeOk) {
  skillStats = skillStats || {};
  var existing = skillStats[skillId] || { correct: 0, attempts: 0, mastered: false };
  var skill    = getSkill(subjectId, skillId);

  var newCorrect  = existing.correct  + sessionCorrect;
  var newAttempts = existing.attempts + sessionTotal;

  var mastered = existing.mastered
    || (voorwaardeOk !== false && (meetsMastery(skill, existing.correct, sessionCorrect, sessionTotal)
    || (promotionSnap ? meetsMastery(skill, existing.correct, promotionSnap.correct, promotionSnap.total) : false)));

  var updated = {};
  for (var k in skillStats) { updated[k] = skillStats[k]; }
  updated[skillId] = {
    correct:  newCorrect,
    attempts: newAttempts,
    mastered: mastered,
  };
  return updated;
}

// ── LEGACY: niveau-gebaseerde structuur (voor SubjectScreen backward compat) ──
// We houden OPTELLEN_LEVELS als display-hulp maar de echte logica loopt via skills.

export var OPTELLEN_LEVELS = [
  { level: 1,  label: "Kleine sommen",         desc: "Optellen tot 10"                  },
  { level: 2,  label: "Sommen tot 18",          desc: "Enkelvoudige cijfers"             },
  { level: 3,  label: "Tientallen",             desc: "Plus 10, 20, 30…"            },
  { level: 4,  label: "Tot 20",                 desc: "Zonder en met tiental-overstap"   },
  { level: 5,  label: "Twee cijfers",           desc: "Tot 100, zonder overstap"         },
  { level: 6,  label: "Met overstap",           desc: "Tot 100, met overstap"            },
  { level: 7,  label: "Drie getallen",          desc: "Hergroeperen en slim rekenen"     },
  { level: 8,  label: "Grote getallen",         desc: "Honderdtallen en gemengd"         },
  { level: 9,  label: "Vier termen",            desc: "Tien-paren zoeken"               },
  { level: 10, label: "Alles gecombineerd",     desc: "Mix van alle vaardigheden"        },
];

export var LEVEL_XP = [0, 50, 110, 190, 290, 410, 550, 710, 890, 1090];

export function checkLevelUnlock(subjectData) {
  var xp      = subjectData.xp || 0;
  var current = (subjectData.unlockedLevels || [1]).slice();
  for (var lvl = 2; lvl <= 10; lvl++) {
    var threshold = LEVEL_XP[lvl - 1];
    if (current.indexOf(lvl) === -1 && xp >= threshold) {
      current.push(lvl);
    }
  }
  return current;
}

// ── GENERATE QUESTION (for backward compat + direct use) ─────────
// Kiest een skill op basis van de adaptive engine en genereert een vraag.
// Geeft terug: { ...question, skillId, skill }

export function generateAdaptive(subjectId, skillStats) {
  var next  = getNextSkill(subjectId, skillStats);
  var skill = getSkill(subjectId, next.skillId);
  var q     = skill.generate();
  q.skillId = next.skillId;
  q.skill   = skill;
  q.reason  = next.reason;
  return q;
}

// Legacy wrapper — gebruikt adaptive engine
export function generateOptellen(level) {
  // Map legacy level 1-10 naar een skill
  var skillMap = [
    "s01_single_easy",   // 1
    "s02_single_medium", // 2
    "s03_plus_ten",      // 3
    "s04_round_tens",    // 4
    "s05_no_carry_20",   // 5
    "s06_carry_10",      // 6
    "s07_no_carry_100",  // 7
    "s08_carry_100",     // 8
    "s09_three_terms",   // 9
    "s10_hundreds",      // 10
  ];
  var idx   = Math.max(0, Math.min(level - 1, skillMap.length - 1));
  var skill = getSkill("optellen", skillMap[idx]);
  var q     = skill.generate();
  q.skillId = skill.id;
  q.skill   = skill;
  return q;
}