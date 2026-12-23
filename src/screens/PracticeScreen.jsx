import { useState, useRef, useEffect, useLayoutEffect, lazy, Suspense } from "react";
import { Screen, ProgressBar } from "../components/UI.jsx";
import { A, T } from "../styles/tokens.js";
import { getSkill, getNextSkill, getSubject, getSkillOrder } from "../core/subjects.js";
import { getTitel, calcXp } from "../core/save.js";
import { KEYPAD_SIZES, KEYPAD_MIN } from "../components/Keypad.jsx";
import { VAK_MIN_TEKEN } from "../components/answer/NumberAnswer.jsx";
import AnswerArea from "../components/answer/AnswerArea.jsx";
import { TYPE_MAX_DIGITS, quantityMaxDecimals, toonGelijkheid } from "../core/answerCheck.js";
import { resolveInput } from "../core/inputResolve.js";
import { gradeTyped } from "../core/grading.js";
import TheorieFiguur, { splitsTheorie } from "../components/TheorieFiguur.jsx";
import VraagFiguur, { bekendeVraagFiguur, heeftOnderschrift, VF_ONDER_H } from "../components/VraagFiguur.jsx";
import BottomSheet from "../components/BottomSheet.jsx";
import { KLADBLOK_LIP_H, veiligeZoneOnder, kladblokRand } from "../components/kladblokRand.js";

// Het kladblok (plan K1): pas geladen als de leerling het voor het eerst opent
var Kladblok = lazy(function() { return import("../components/Kladblok.jsx"); });
// Het schrijfblok (Nederlandse taal, fase NT6): in een modus met subject.schrijfblok in plaats van het kladblok; zelfde lip
var Schrijfblok = lazy(function() { return import("../components/Schrijfblok.jsx"); });

// NO BACKTICKS / TEMPLATE LITERALS anywhere. String concatenation only.

// Tekening bij de vraag (TK2): minstens en hoogstens zo hoog (px) tussen de vraag en het antwoord
var FIG_MIN = 100, FIG_MAX = 160;
// Omgedraaide vraagkaart (TK3): rand binnen de kaart (px) en de kleinste hoogte van de tekening daarin
var KAART_RAND = 4, KAART_FIG_MIN = 84;

// Sessievoorwaarden voor een level (zelfde regel als meetsMastery in subjects.js):
// minstens SESSION_MIN sommen van deze skill in de sessie en minstens SESSION_ACC goed.
var SESSION_MIN = 4;
var SESSION_ACC = 0.70;

// Uniek kenmerk per oefensessie (voor de concept-sessie in App); geen Math.random
var CONCEPT_COUNTER = 0;

// Naar de bovenkant van de pagina (kaartvragen, zie handleNextQuestion)
function bovenaan() {
  window.scrollTo(0, 0);
  if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
}

// Kleinste aantal goede sommen dat nog nodig is om aan de sessievoorwaarden te voldoen
// Kleinste lettergrootte voor de vraagtekst wanneer die niet in de kaart past (zie vraaggrootte)
var Q_FONT_MIN = 28;

// Weergave van de vraag: een gemengd getal ("3 3/7": een getal, een spatie en een breuk, niet direct
// na een cijfer of "/") krijgt een vaste spatie, zodat het niet over twee regels breekt. Alleen voor
// het beeld: de vraag zelf, het antwoord en het nakijken houden de gewone spatie.
var GEMENGD_RE = /(^|[^\d\/])(\d+) (\d+\/\d+)/g;
function toonVraag(vraag) {
  return String(vraag).replace(GEMENGD_RE, "$1$2\u00a0$3");
}

// Regel van een kolomsom: alleen een getal, eventueel met een rekenteken ervoor ("828", "− 194")
var COLUMN_LINE_RE = /^[\u2212\u00d7+:-]?\s?[\d.,]+$/;
// Onder deze schermhoogtes (px) gaat de oefenpagina in de compacte en de extra compacte
// stand (zie Compacte stand)
var COMPACT_MAX_H = 740;
var TINY_MAX_H    = 600;

function isCompactHeight() {
  return typeof window !== "undefined" && window.innerHeight < COMPACT_MAX_H;
}

function isTinyHeight() {
  return typeof window !== "undefined" && window.innerHeight < TINY_MAX_H;
}

function goodNeeded(sessionCorrect, sessionTotal) {
  for (var k = 0; k <= 100; k++) {
    var t = sessionTotal + k;
    if (t >= SESSION_MIN && (sessionCorrect + k) / t >= SESSION_ACC) return k;
  }
  return 0;
}

// autoNextLabel / onAutoNext (optioneel, alleen in Auto-modus): na een behaald level sluit
// "Ga verder" de sessie eenmalig af en geeft het resultaat aan onAutoNext in plaats van onFinish.
// onProgress (optioneel): na elk antwoord het actuele sessieresultaat, voor de concept-sessie.
// fixedSkillId (optioneel): los oefenen. Alleen deze vaardigheid, geen promotie en geen
// terugval; App slaat het resultaat niet op.
// answerMode (optioneel): "typen" = antwoord intypen met het cijferblok, waar dat kan (zie
// answerCheck.js); anders (ook zonder waarde) de vier keuzes zoals altijd.
// kladblok (optioneel, plan K1): true = onderaan de lip "Kladblok" (instelling, standaard aan). Wat het oefenscherm meet
// (past het cijferblok, de tekening), houdt dan rekening met de lip; de compacte stand blijft op de schermhoogte (de lip
// verandert de opmaak niet). Niet bij aanwijzen op de kaart. Zonder kladblok verandert er niets.
export default function PracticeScreen({ subjectId, level, skillStats, onBack, onFinish, autoNextLabel, onAutoNext, onProgress, fixedSkillId, answerMode, kladblok }) {
  var skillOrder = getSkillOrder(subjectId);

  // ── Compacte stand ────────────────────────────────────────────
  // Op een laag scherm (iPhone SE/8, of Safari met adresbalk) worden witruimte, knoppen en
  // de startgrootte van de vraag kleiner, zodat de antwoordknoppen in beeld blijven.
  // Op een hoger scherm verandert er niets. Opnieuw bepaald bij draaien en bij het
  // in- en uitklappen van de adresbalk (resize).
  // Extra compact (onder TINY_MAX_H: iPhone SE in Safari met adresbalk, of met weergavezoom):
  // nog iets kleiner, zodat ook lange vragen met de knoppen in beeld passen.
  var compactState = useState(isCompactHeight);
  var compact      = compactState[0];
  var setCompact   = compactState[1];
  var tinyState    = useState(isTinyHeight);
  var tiny         = tinyState[0];
  var setTiny      = tinyState[1];

  useEffect(function() {
    function check() { setCompact(isCompactHeight()); setTiny(isTinyHeight()); }
    check();
    window.addEventListener("resize", check);
    window.addEventListener("orientationchange", check);
    return function() {
      window.removeEventListener("resize", check);
      window.removeEventListener("orientationchange", check);
    };
  }, []);

  // ── Initialisatie helpers ─────────────────────────────────────
  function initSkillId() {
    if (fixedSkillId) return fixedSkillId;
    var res = getNextSkill(subjectId, skillStats || {});
    return res ? res.skillId : skillOrder[0];
  }

  function makeQuestion(skillId) {
    var skill = getSkill(subjectId, skillId);
    if (!skill) skill = getSkill(subjectId, skillOrder[0]);
    var q = skill.generate();
    q.skillId = skillId;
    q.skill   = skill;
    herhaalVan(q);
    return q;
  }

  // Topografie (plan T4 par. 5.2): een herhalingsvraag uit een eerdere vaardigheid (vanSkillId) telt bij die vaardigheid.
  // Zonder vanSkillId (rekenen, wiskunde) verandert er niets.
  function herhaalVan(q) {
    if (!q.vanSkillId) return;
    var van = getSkill(subjectId, q.vanSkillId);
    if (!van) return;
    q.skillId = q.vanSkillId;
    q.skill   = van;
  }

  // ── State ──────────────────────────────────────────────────────
  var startSkillId = initSkillId();

  var curQState         = useState(function() { return makeQuestion(startSkillId); });
  var currentQuestion   = curQState[0];
  var setCurrentQuestion = curQState[1];

  var selState    = useState(null);
  var selected    = selState[0];
  var setSelected = selState[1];

  // Antwoord typen: de ingetypte cijfers van de huidige vraag (alleen in het geheugen)
  var typedState  = useState("");
  var typed       = typedState[0];
  var setTyped    = typedState[1];

  // Vraagnummer: telt elke getoonde vraag (ook als dezelfde vraag terugkomt); het breukvak krijgt
  // dit als key en begint daardoor bij elke vraag leeg
  var vraagNrState = useState(0);
  var vraagNr      = vraagNrState[0];
  var setVraagNr   = vraagNrState[1];

  // Passend cijferblok (zie hieronder): null = vaste maten; { keyH, gap, vakH } = kleiner;
  // "kiezen" = past ook dan niet, deze vraag toont de keuzes. Per vraag opnieuw bepaald.
  var fitState    = useState(null);
  var typeFit     = fitState[0];
  var setTypeFit  = fitState[1];

  var fbState     = useState(null);
  var feedback    = fbState[0];
  var setFeedback = fbState[1];

  var fbLvlState  = useState(0);
  var fbLevel     = fbLvlState[0];
  var setFbLevel  = fbLvlState[1];

  // uitlegVisible: kaart zichtbaar na fout (blijft staan tot "Volgende vraag" getikt)
  // Bijna goed (namen typen, Topografie): de melding "let op de spelling" bij deze vraag (telt als fout)
  var spelState = useState(false), spelMelding = spelState[0], setSpelMelding = spelState[1];
  // Topografie (plan T5 par. 4.7): de uitleg bij een verwisseling, uit de gegevens (skill.uitlegBijFout); anders null
  var fuState = useState(null), foutUitleg = fuState[0], setFoutUitleg = fuState[1];
  var uitlegVisState = useState(false);
  var uitlegVisible  = uitlegVisState[0];
  var setUitlegVisible = uitlegVisState[1];

  var resState    = useState([]);
  var results     = resState[0];
  var setResults  = resState[1];
  var totalXpRef  = useRef(0);

  var showLUState   = useState(false);
  var showLevelUp   = showLUState[0];
  var setShowLevelUp = showLUState[1];

  // helpOpen: uitlegvenster via de 💡-knop. Vóór het antwoorden: uitleg + voorbeeld (de werkwijze,
  // zonder het antwoord van deze som). Na het antwoorden ook de tip met de getallen van deze som.
  var helpState   = useState(false);
  var helpOpen    = helpState[0];
  var setHelpOpen = helpState[1];

  // Kladblok (plan K1): open of dicht, en of het bij deze vraag al open is geweest (dan blijft het geladen, met wat erop
  // staat). Bij elke nieuwe vraag weer dicht en leeg.
  var klOpenState = useState(false), klOpen = klOpenState[0], setKlOpen = klOpenState[1];
  var klOoitState = useState(false), klOoit = klOoitState[0], setKlOoit = klOoitState[1];
  // De hoogte als het open is: tot net onder de vraagkaart, zodat de vraag in beeld blijft (tussen 320 en 560 px)
  var klHState = useState(360), klHoogte = klHState[0], setKlHoogte = klHState[1];
  useEffect(function() { setKlOpen(false); setKlOoit(false); }, [vraagNr]);
  function zetKladblok(v) {
    if (v) {
      var kaart = qRef.current && qRef.current.parentElement;
      var onder = kaart ? kaart.getBoundingClientRect().bottom : window.innerHeight / 2;
      setKlHoogte(Math.max(320, Math.min(560, Math.floor(window.innerHeight - onder - 8))));
      setKlOoit(true);
    }
    setKlOpen(v);
  }

  // theorieOpen: de theorie in het 💡-venster (alleen bij een vaardigheid met theorie); bij elke
  // nieuwe vraag weer dicht
  var theorieState   = useState(false);
  var theorieOpen    = theorieState[0];
  var setTheorieOpen = theorieState[1];

  // figPlek: waar de tekening bij deze vraag (vraag.figuur, TK2) staat. null = nog niet gemeten (geen
  // tekening); { h } = tussen de vraag en het antwoord, h px hoog; "knop" = alleen een knop die het
  // 💡-venster opent; "venster" = alleen in het 💡-venster (geen ruimte voor een knop). Per vraag opnieuw.
  var figState    = useState(null);
  var figPlek     = figState[0];
  var setFigPlek  = figState[1];

  // Vraagkaart omdraaien (TK3): staat de tekening niet in de vraag (figPlek "knop" of "venster"), dan toont
  // een tik op de vraagkaart de tekening op dezelfde plek. kaartMaat: de gemeten hoogte van de kaart (px, met breuken),
  // die tijdens het omdraaien vast blijft; kaartOm: de kaart toont de tekening. Terug naar de vraag bij een
  // antwoord, een nieuwe vraag en een andere schermgrootte.
  var kaartMaatState = useState(null);
  var kaartMaat      = kaartMaatState[0];
  var setKaartMaat   = kaartMaatState[1];
  var kaartOmState   = useState(false);
  var kaartOm        = kaartOmState[0];
  var setKaartOm     = kaartOmState[1];

  var luDataState   = useState(null);
  var levelUpData   = luDataState[0];
  var setLevelUpData = luDataState[1];

  // Fout bij het maken van een volgende vraag (klik of timer): React vangt een fout in een klik
  // of timer niet op. advanceToNext bewaart hem hier; bij het tekenen wordt hij opnieuw gegooid,
  // zodat de foutopvang (ErrorBoundary) de foutkaart toont in plaats van een hangend scherm.
  var nextErrState  = useState(null);
  var nextErr       = nextErrState[0];
  var setNextErr    = nextErrState[1];
  if (nextErr) throw nextErr;

  // ── Refs (geen re-render) ─────────────────────────────────────
  var activeSkillIdRef           = useRef(startSkillId);
  var sessionSkillStatsRef       = useRef({});
  var skillErrorsRef             = useRef({});
  var recentRef                  = useRef({});
  var fallbackActiveRef          = useRef(false);
  var fallbackReturnSkillRef     = useRef(null);
  var liveCorrectOnFallbackRef   = useRef(0);
  var promotedThisSession        = useRef(new Set());
  var promotionSnapRef           = useRef({});
  var lastQuestionRef            = useRef(currentQuestion.question);
  var nextSkillIdRef             = useRef(startSkillId);
  var timeRef                    = useRef(Date.now());
  var advanceTimerRef            = useRef(null);
  var autoNextDoneRef            = useRef(false);
  var conceptIdRef               = useRef(null);
  if (conceptIdRef.current === null) {
    CONCEPT_COUNTER++;
    conceptIdRef.current = "c" + Date.now() + "-" + CONCEPT_COUNTER;
  }

  // Concept-sessie: na elk antwoord het actuele resultaat doorgeven (vangnet bij afsluiten)
  useEffect(function() {
    if (results.length > 0 && onProgress) onProgress(buildResult());
  }, [results]);

  // Initialiseer sessionSkillStats voor alle skills
  useEffect(function() {
    skillOrder.forEach(function(id) {
      sessionSkillStatsRef.current[id] = { correct: 0, total: 0 };
    });
  }, []);

  // Bij verlaten van het scherm: lopende auto-advance stoppen (geen niet-getoonde vraag maken)
  useEffect(function() {
    return function() {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, []);

  // ── Helpers ───────────────────────────────────────────────────
  // Alleen skills in de actieve skillvolgorde tellen (zelfde regel als App.handleFinish)
  function getLiveTotal() {
    var stored = Object.keys(skillStats || {}).filter(function(id) {
      return skillStats[id] && skillStats[id].mastered && skillOrder.indexOf(id) !== -1;
    }).length;
    var genuinelyNew = 0;
    promotedThisSession.current.forEach(function(id) {
      if (skillOrder.indexOf(id) === -1) return;
      if (!(skillStats && skillStats[id] && skillStats[id].mastered)) {
        genuinelyNew++;
      }
    });
    return stored + genuinelyNew;
  }

  function generateNext(skillId) {
    var skill = getSkill(subjectId, skillId);
    if (!skill) skill = getSkill(subjectId, skillOrder[0]);
    var q = skill.generate();
    if (q.question === lastQuestionRef.current) {
      q = skill.generate();
    }
    q.skillId = skillId;
    q.skill   = skill;
    herhaalVan(q);
    lastQuestionRef.current = q.question;
    return q;
  }

  function advanceToNext(nextSkillId) {
    // Kaartvraag (Topografie): de volgende vraag begint bovenaan, ook als de pagina naar beneden gescrold staat (na een fout: de
    // tip en "Volgende vraag"; na een goed antwoord: als de leerling gescrold heeft). Hier, meteen bij de tik of de timer, en nog
    // eens in KaartAntwoord na het tekenen. Andere vragen: ongewijzigd
    if (currentQuestion && currentQuestion.kaart) bovenaan();
    setHelpOpen(false);
    setTheorieOpen(false);
    var nextQ;
    try {
      nextQ = generateNext(nextSkillId);
    } catch (e) {
      setNextErr(e || new Error("onbekende fout bij de volgende vraag"));
      return;
    }
    setCurrentQuestion(nextQ);
    setVraagNr(function(n) { return n + 1; });
    setSelected(null);
    setTyped("");
    setTypeFit(null);
    setFigPlek(null);
    setKaartMaat(null);
    setKaartOm(false);
    setFeedback(null);
    setFbLevel(0);
    setUitlegVisible(false);
    setSpelMelding(false);
    setFoutUitleg(null);
    timeRef.current = Date.now();
  }

  // ── Stop-functie ──────────────────────────────────────────────
  function handleStop() {
    onFinish(buildResult());
  }

  // ‹ geeft hetzelfde sessieresultaat mee als ✕; App bepaalt of er wordt opgeslagen
  function handleBack() {
    onBack(buildResult());
  }

  function buildResult() {
    var ss    = sessionSkillStatsRef.current;
    var total = 0;
    var cor   = 0;
    skillOrder.forEach(function(id) {
      total += (ss[id] ? ss[id].total : 0);
      cor   += (ss[id] ? ss[id].correct : 0);
    });
    var avgTime = 0;
    var rr = results;
    if (rr.length > 0) {
      avgTime = Math.round(rr.reduce(function(s, r) { return s + r.timeMs; }, 0) / rr.length);
    }
    var uit = {
      subjectId:         subjectId,
      level:             level,
      totalCorrect:      cor,
      totalQuestions:    total,
      totalXp:           totalXpRef.current,
      avgTime:           avgTime,
      results:           rr,
      sessionSkillStats: ss,
      dominantSkillId:   activeSkillIdRef.current,
      promotionSnapshots: promotionSnapRef.current,
      conceptId:          conceptIdRef.current,
    };
    // Topografie (plan T4 par. 4.5): per geoefende vaardigheid met een itemVoorwaarde haar kennisitems; zonder zulke vaardigheden
    // (rekenen, wiskunde) blijft het resultaat zoals het was
    var skillItems = null;
    Object.keys(ss).forEach(function(id) {
      var sk = getSkill(subjectId, id);
      if (sk && sk.itemVoorwaarde && sk.kennisSleutels && ss[id].total > 0) { skillItems = skillItems || {}; skillItems[id] = sk.kennisSleutels(); }
    });
    if (skillItems) uit.skillItems = skillItems;
    // Meesterschap (plan T5 par. 4.3): de itemVoorwaarde telt dan alleen goed zonder opties
    var mstr = null;
    Object.keys(skillItems || {}).forEach(function(id) { var sk = getSkill(subjectId, id); if (sk && sk.meesterschap) { mstr = mstr || {}; mstr[id] = true; } });
    if (mstr) uit.skillMeesterschap = mstr;
    return uit;
  }

  // ── Level-up overlay doorgaan ──────────────────────────────────
  function handleLevelUpContinue() {
    if (autoNextLabel && onAutoNext) {
      // Auto: precies één wissel per behaald level, ook bij dubbel tikken
      if (autoNextDoneRef.current) return;
      autoNextDoneRef.current = true;
      onAutoNext(buildResult());
      return;
    }
    setShowLevelUp(false);
    advanceToNext(activeSkillIdRef.current);
  }

  // ── Antwoord typen ─────────────────────────────────────────────
  // Het getypte getal gaat door dezelfde verwerking als een aangetikte keuze (handleChoice):
  // goed als het gelijk is aan het antwoord, anders fout, met dezelfde hulp en voortgang.
  // typed: de ingetypte cijfers, met "-" vooraan als de leerling het teken heeft omgedraaid
  // (alleen bij inputConfig.allowNegative) en een "," bij een kommagetal (inputType "decimal", "money",
  // of "quantity" met allowDecimal).
  // Het maximum telt alleen de cijfers; na de komma hoogstens maxDecimals cijfers.
  function handleTypedDigit(d) {
    if (selected !== null) return;
    setTyped(function(prev) {
      var teken   = prev.charAt(0) === "-" ? "-" : "";
      var cijfers = teken ? prev.slice(1) : prev;
      if (cijfers.replace(",", "").length >= TYPE_MAX_DIGITS) return prev;
      var k = cijfers.indexOf(",");
      if (k >= 0 && cijfers.length - k - 1 >= maxDecimalen()) return prev;
      return teken + (cijfers === "0" ? d : cijfers + d);
    });
  }
  function maxDecimalen() {
    if (inputInfo.inputType === "quantity") return quantityMaxDecimals(inputInfo.inputConfig);
    return inputInfo.inputConfig.maxDecimals === undefined ? (inputInfo.inputType === "money" ? 2 : 3) : inputInfo.inputConfig.maxDecimals;
  }
  function kommaToegestaan() {
    return inputInfo.inputType === "decimal" || inputInfo.inputType === "money" || (inputInfo.inputType === "quantity" && quantityMaxDecimals(inputInfo.inputConfig) > 0);
  }
  // Komma: hoogstens één; vooraan wordt het "0,"
  function handleTypedComma() {
    if (selected !== null || !kommaToegestaan()) return;
    setTyped(function(prev) {
      if (prev.indexOf(",") >= 0) return prev;
      var teken   = prev.charAt(0) === "-" ? "-" : "";
      var cijfers = teken ? prev.slice(1) : prev;
      return teken + (cijfers === "" ? "0," : cijfers + ",");
    });
  }
  function handleTypedSign() {
    if (selected !== null || !inputInfo.inputConfig.allowNegative) return;
    setTyped(function(prev) { return prev.charAt(0) === "-" ? prev.slice(1) : "-" + prev; });
  }
  function handleTypedBackspace() {
    if (selected !== null) return;
    setTyped(function(prev) { return prev.slice(0, -1); });
  }
  // Breuk en twee vakjes: het breukvak geeft de ruwe invoer ("g t/n", "t/n" of "g"), de twee vakjes geven
  // "a|b"; zelfde verwerking als hieronder
  function handleBreukSubmit(ruw) {
    if (selected !== null) return;
    var res = gradeTyped(inputInfo.gradingRule, ruw, currentQuestion, inputInfo.inputConfig);
    if (!res.geldig) return;
    if (res.bijna) setSpelMelding(true);
    handleChoice(res.goed ? currentQuestion.answer : res.waarde);
  }
  function handleTypedSubmit() {
    var res = gradeTyped(inputInfo.gradingRule, typed, currentQuestion, inputInfo.inputConfig);
    if (!res.geldig) return;
    handleChoice(res.goed ? currentQuestion.answer : res.waarde);
  }

  // ── "Volgende vraag" knop (na fout) ───────────────────────────
  function handleNextQuestion() {
    advanceToNext(nextSkillIdRef.current);
  }

  // ── Antwoord verwerken ─────────────────────────────────────────
  function handleChoice(choice) {
    if (selected !== null) return;

    var answerSkillId = currentQuestion.skillId;
    var timeMs        = Date.now() - timeRef.current;
    var isCorrect     = choice === currentQuestion.answer;

    setSelected(choice);
    setFeedback(isCorrect ? "correct" : "wrong");

    if (!sessionSkillStatsRef.current[answerSkillId]) {
      sessionSkillStatsRef.current[answerSkillId] = { correct: 0, total: 0 };
    }
    sessionSkillStatsRef.current[answerSkillId].total += 1;
    if (isCorrect) sessionSkillStatsRef.current[answerSkillId].correct += 1;

    var earnedXp = calcXp(level, isCorrect, timeMs);
    totalXpRef.current += earnedXp;

    var antwoordRegel = {
      correct:  isCorrect,
      timeMs:   timeMs,
      answer:   currentQuestion.answer,
      chosen:   choice,
      question: currentQuestion.question,
      skillId:  answerSkillId,
      terms:    currentQuestion.terms || null,
      xp:       earnedXp,
    };
    // Topografie (plan T4 par. 5.2): het kennisitem van het antwoord, met de invoer die de leerling had (kaart, typen of kiezen)
    var kennisRegel = currentQuestion.skill && currentQuestion.skill.opAntwoord ? currentQuestion.skill.opAntwoord(currentQuestion, isCorrect, invoerSoort) : null;
    if (kennisRegel) antwoordRegel.kennis = kennisRegel;
    if (!isCorrect && currentQuestion.skill && currentQuestion.skill.uitlegBijFout) setFoutUitleg(currentQuestion.skill.uitlegBijFout(currentQuestion, choice));
    var newResults = results.concat([antwoordRegel]);
    setResults(newResults);

    if (!isCorrect) {
      skillErrorsRef.current[answerSkillId] = (skillErrorsRef.current[answerSkillId] || 0) + 1;
      var errCount = skillErrorsRef.current[answerSkillId];
      setFbLevel(errCount >= 3 ? 3 : errCount >= 2 ? 2 : 1);
      setUitlegVisible(true);
    } else {
      setFbLevel(0);
      setUitlegVisible(false);
    }

    var recentList = (recentRef.current[answerSkillId] || []).concat([isCorrect]);
    if (recentList.length > 10) recentList = recentList.slice(recentList.length - 10);
    recentRef.current[answerSkillId] = recentList;

    // Next activeSkillId bepalen
    var nextSkillId = activeSkillIdRef.current;

    // Terugval-check (niet bij los oefenen)
    if (!fixedSkillId && !fallbackActiveRef.current) {
      var window5 = recentList.slice(-5);
      var foutInWindow = window5.filter(function(c) { return !c; }).length;
      if (foutInWindow >= 3) {
        var curIdx = skillOrder.indexOf(answerSkillId);
        if (curIdx > 0) {
          fallbackActiveRef.current       = true;
          fallbackReturnSkillRef.current  = answerSkillId;
          liveCorrectOnFallbackRef.current = 0;
          nextSkillId = skillOrder[curIdx - 1];
          activeSkillIdRef.current = nextSkillId;
        }
      }
    }

    // Terugkeer uit terugval
    if (fallbackActiveRef.current && isCorrect && answerSkillId === activeSkillIdRef.current) {
      liveCorrectOnFallbackRef.current++;
      if (liveCorrectOnFallbackRef.current >= 3) {
        fallbackActiveRef.current = false;
        nextSkillId = fallbackReturnSkillRef.current;
        activeSkillIdRef.current = nextSkillId;
        liveCorrectOnFallbackRef.current = 0;
        fallbackReturnSkillRef.current   = null;
      }
    }

    // Promotie-check (niet bij los oefenen)
    if (!fixedSkillId && !fallbackActiveRef.current && isCorrect && !promotedThisSession.current.has(answerSkillId)) {
      var storedSkill     = (skillStats && skillStats[answerSkillId]) || {};
      if (!storedSkill.mastered) {
        var storedCorrect   = storedSkill.correct || 0;
        var sessionCorrect  = sessionSkillStatsRef.current[answerSkillId].correct;
        var sessionTotal    = sessionSkillStatsRef.current[answerSkillId].total;
        var cumulativeC     = storedCorrect + sessionCorrect;
        var sessionAcc      = sessionTotal > 0 ? sessionCorrect / sessionTotal : 0;
        var checkSkill      = getSkill(subjectId, answerSkillId);
        var minC            = checkSkill ? (checkSkill.minCorrect || 8) : 8;

        // Topografie (plan T4 par. 4.5): ook de itemVoorwaarde op de stand van nu; zonder extraVoorwaarde geldt de bestaande regel
        var extraOk         = !(checkSkill && checkSkill.extraVoorwaarde) || checkSkill.extraVoorwaarde();

        if (cumulativeC >= minC && sessionTotal >= SESSION_MIN && sessionAcc >= SESSION_ACC && extraOk) {
          promotedThisSession.current.add(answerSkillId);
          promotionSnapRef.current[answerSkillId] = { correct: sessionCorrect, total: sessionTotal };

          var promIdx = skillOrder.indexOf(answerSkillId);
          var nextIdx = promIdx + 1;
          nextSkillId = nextIdx < skillOrder.length ? skillOrder[nextIdx] : answerSkillId;
          activeSkillIdRef.current = nextSkillId;
          nextSkillIdRef.current   = nextSkillId;

          var liveTotal   = getLiveTotal();
          var newTitelObj = getTitel(liveTotal, skillOrder.length);
          setLevelUpData({
            skillLabel: checkSkill ? checkSkill.label : answerSkillId,
            newTitel:   newTitelObj.label,
            liveTotal:  liveTotal,
          });
          setShowLevelUp(true);
          return;
        }
      }
    }

    nextSkillIdRef.current = nextSkillId;

    // Auto-advance alleen bij correct antwoord
    if (isCorrect) {
      advanceTimerRef.current = setTimeout(function() {
        advanceTimerRef.current = null;
        advanceToNext(nextSkillId);
      }, 900);
    }
    // Bij fout: wachten op "Volgende vraag" tik
  }

  // ── Afgeleide waarden ─────────────────────────────────────────
  var currentSkill = currentQuestion.skill || getSkill(subjectId, currentQuestion.skillId || skillOrder[0]);

  var storedCorrectForSkill  = (skillStats && skillStats[currentQuestion.skillId] && skillStats[currentQuestion.skillId].correct) || 0;
  var sessionCorrectForSkill = sessionSkillStatsRef.current[currentQuestion.skillId]
    ? sessionSkillStatsRef.current[currentQuestion.skillId].correct
    : 0;
  var skillTarget   = currentSkill ? (currentSkill.minCorrect || 8) : 8;
  var skillProgress = Math.min(storedCorrectForSkill + sessionCorrectForSkill, skillTarget);

  // Voortgangsregel onder de kop: opgeslagen + deze sessie, alleen weergave
  var sessionTotalForSkill = sessionSkillStatsRef.current[currentQuestion.skillId]
    ? sessionSkillStatsRef.current[currentQuestion.skillId].total
    : 0;
  var skillMastered = !!(skillStats && skillStats[currentQuestion.skillId] && skillStats[currentQuestion.skillId].mastered)
    || promotedThisSession.current.has(currentQuestion.skillId);
  var stillNeeded = goodNeeded(sessionCorrectForSkill, sessionTotalForSkill);
  var progressText;
  if (fixedSkillId) {
    progressText = "Los oefenen · telt niet mee";
  } else if (skillMastered) {
    progressText = "Beheerst ✓";
  } else if (storedCorrectForSkill + sessionCorrectForSkill >= skillTarget && stillNeeded > 0) {
    progressText = skillTarget + " van " + skillTarget + " goed · nog " + stillNeeded + (stillNeeded === 1 ? " goede som deze keer" : " goede sommen deze keer");
  } else {
    progressText = "Opgeslagen voortgang: " + skillProgress + " van " + skillTarget + " goed";
  }
  var progressPct = fixedSkillId ? 0 : skillMastered ? 100 : Math.round(skillProgress / skillTarget * 100);

  var showUitlegBlock = feedback === "wrong" && fbLevel > 0 && currentSkill && uitlegVisible;

  // Typen: alleen als gekozen voor deze modus én deze vraag getypt mag worden (anders keuzes).
  // Past het cijferblok niet op het scherm, dan toont deze vraag toch de keuzes (typeFit).
  var inputInfo   = resolveInput(subjectId, currentQuestion.skillId, currentQuestion);
  // alleenTypen (Topografie, plan T5 par. 4.3: Meesterschap): typen, ook als de modus op Kiezen staat
  var typeAllowed = (answerMode === "typen" || !!currentQuestion.alleenTypen) && (inputInfo.inputType === "number" || inputInfo.inputType === "decimal" || inputInfo.inputType === "money" || inputInfo.inputType === "percent" || inputInfo.inputType === "quantity" || inputInfo.inputType === "fraction" || inputInfo.inputType === "pair" || inputInfo.inputType === "naam");
  var typeMode    = typeAllowed && typeFit !== "kiezen";
  // De invoer van deze vraag zoals de leerling hem ziet (ook voor het kennisitem, plan T4 par. 3)
  var invoerSoort = inputInfo.inputType === "kaart" ? "kaart" : typeMode ? inputInfo.inputType : "choice";
  // Kladblok (plan K1): niet bij Topografie (een modus met kaarten): daar valt niets uit te rekenen (Dick 01-12-2026), en bij
  // aanwijzen heeft de kaart de hele hoogte nodig
  // Kennis & Geschiedenis (plan G1, geenKladblok): ook geen kladblok, en na een fout naar beneden, zoals Vlaggen
  var topoModus = !!(getSubject(subjectId) && (getSubject(subjectId).kaarten || getSubject(subjectId).geenKladblok));
  // Topografie zonder kaart (Vlaggen): na een fout naar beneden, zodat de tip en "Volgende vraag" in beeld komen, zoals
  // KaartAntwoord dat bij een kaart doet (na het inschuiven van de tip, daarom met een korte wachttijd; Dick 02-12-2026)
  useEffect(function() {
    if (!topoModus || feedback !== "wrong" || (currentQuestion && currentQuestion.kaart)) return undefined;
    var t = setTimeout(function() { var h = document.scrollingElement ? document.scrollingElement.scrollHeight : document.body.scrollHeight; window.scrollTo({ top: h, behavior: "smooth" }); }, 250);
    return function() { clearTimeout(t); };
  }, [feedback, topoModus]);
  // Schrijfblok (NT6): een modus met subject.schrijfblok krijgt de lip met het schrijfblok, ook al heeft hij geen kladblok;
  // dezelfde instelling (Kladblok tonen) zet beide aan of uit
  var schrijfModus = !!(getSubject(subjectId) && getSubject(subjectId).schrijfblok);
  var metKladblok = !!kladblok && (!topoModus || schrijfModus) && invoerSoort !== "kaart";
  var lipH = metKladblok ? KLADBLOK_LIP_H : 0;
  var kpBase      = KEYPAD_SIZES[tiny ? "tiny" : compact ? "compact" : "normal"];
  var kpSize      = (typeFit && typeFit !== "kiezen") ? typeFit : kpBase;

  var isMultiLineQuestion = String(currentQuestion.question).indexOf("\n") !== -1;
  // Kolomsom: een vraag met regeleinden waarvan elke regel een getal is. Andere vragen met
  // regeleinden (stippen, stroken, hokjes met tekst) staan gecentreerd en zonder streep.
  var isColumnSum = isMultiLineQuestion && String(currentQuestion.question).split("\n").every(function(line) {
    return COLUMN_LINE_RE.test(line.trim());
  });

  // Vraaggrootte: past de vraag niet in de kaart (een lang woord of een brede regel), dan
  // wordt alleen dan de letter kleiner, tot hoogstens Q_FONT_MIN. Past hij wel, dan blijft
  // alles precies zoals het was (60 px, of 44 px voor vragen met regeleinden; in de compacte
  // stand 48 px en 36 px, in de extra compacte stand 40 px en 32 px).
  // Gemeten vóór het eerste beeld (useLayoutEffect), opnieuw als de letters geladen zijn
  // (document.fonts.ready) en bij een andere schermbreedte. qFont staat niet in de
  // afhankelijkheden, dus het meten veroorzaakt geen lus.
  var qRef       = useRef(null);
  var qFontState = useState(null);
  var qFont      = qFontState[0];
  var setQFont   = qFontState[1];
  // Een vraag zonder gewone spatie is één geheel: de generator koppelt de delen met vaste spaties
  // ("(5x\u00a0+\u00a03)(x\u00a0+\u00a05)\u00a0="). Zo'n vraag breekt niet af (ook niet tussen ")" en "("); past hij
  // niet, dan maakt de meting hieronder de letter kleiner. Vragen met gewone spaties breken af zoals altijd.
  var isOneUnit  = !isMultiLineQuestion && String(currentQuestion.question).indexOf(" ") < 0;
  // Tekstvraag (vraag.tekstVraag, alleen Meetkunde): een hele zin; kleinere letter, zodat de vraag en het
  // cijferblok op het scherm passen. Andere vragen hebben dit veld niet en blijven precies gelijk.
  var isTekstVraag = !!currentQuestion.tekstVraag && !isMultiLineQuestion;
  // Aanwijzen op de kaart (Topografie): een lagere vraagkaart met kleinere tekst, zodat de kaart (het antwoord) hoger wordt
  // en de doelen groter (Dick 01-12-2026). Andere vragen: ongewijzigd.
  var kaartVraag = invoerSoort === "kaart";
  var qBase      = isTekstVraag ? (kaartVraag ? (tiny ? 18 : compact ? 20 : 22) : tiny ? 20 : compact ? 22 : 26) : isMultiLineQuestion ? (tiny ? 32 : compact ? 36 : 44) : (tiny ? 40 : compact ? 48 : 60);

  useLayoutEffect(function() {
    var el = qRef.current;
    if (!el) return undefined;
    var active = true;
    function needWidth() { return Math.max(el.scrollWidth, el.getBoundingClientRect().width); }
    function fit() {
      if (!active || !el.parentElement) return;
      var parent = el.parentElement;
      var cs     = window.getComputedStyle(parent);
      var avail  = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      el.style.fontSize = qBase + "px";
      var f = qBase;
      if (needWidth() > avail + 0.5) {
        f = Math.max(Q_FONT_MIN, Math.floor(qBase * avail / needWidth()));
        el.style.fontSize = f + "px";
        while (f > Q_FONT_MIN && needWidth() > avail + 0.5) { f -= 1; el.style.fontSize = f + "px"; }
      }
      setQFont(f === qBase ? null : f);
    }
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    window.addEventListener("resize", fit);
    return function() { active = false; window.removeEventListener("resize", fit); };
  }, [currentQuestion.question, qBase]);

  // Passend cijferblok: bij Typen moet ✓ (Controleer) zonder scrollen in beeld staan. Gemeten
  // vóór het eerste beeld: de onderkant van ✓ vanaf de bovenkant van de pagina, tegen de echte
  // schermhoogte. Past het niet, dan eerst kleinere tussenruimte, dan een lager antwoordvak, dan
  // lagere toetsen (nooit onder KEYPAD_MIN, toetsen minstens 44 px). Past het dan nog niet, dan
  // toont deze vraag de keuzes; die gaan door dezelfde verwerking (handleChoice). Alleen bij
  // Typen; Kiezen meet hier niets. De opgeslagen keuze Typen blijft ongewijzigd.
  var kpWrapRef = useRef(null);
  useLayoutEffect(function() {
    if (!typeAllowed || feedback || typeFit === "kiezen") return undefined;
    var wrap = kpWrapRef.current;
    if (!wrap) return undefined;
    var ok = wrap.querySelector("[aria-label='Controleer']");
    if (!ok) return undefined;
    var over = ok.getBoundingClientRect().bottom + window.scrollY - (window.innerHeight - kladblokRand(metKladblok));
    if (over <= 0.5) return undefined;
    if (typeFit) { setTypeFit("kiezen"); return undefined; }
    var need = Math.ceil(over);
    // Met tekentoets in het antwoordvak blijft het vak hoog genoeg voor een toets van 44 px (plus de rand)
    // Het breukvak heeft een vaste hoogte (twee vakken van minstens 44 px): daar valt niets te winnen;
    // de twee vakjes (pair) ook (een rij vakken van minstens 44 px)
    var vakMin = (inputInfo.inputType === "fraction" || inputInfo.inputType === "pair") ? kpBase.vakH : (inputInfo.inputConfig.allowNegative || kommaToegestaan()) ? VAK_MIN_TEKEN : KEYPAD_MIN.vakH;
    var room = 4 * (kpBase.keyH - KEYPAD_MIN.keyH) + 3 * (kpBase.gap - KEYPAD_MIN.gap) + (kpBase.vakH - vakMin);
    if (need > room) { setTypeFit("kiezen"); return undefined; }
    var gap = kpBase.gap, vakH = kpBase.vakH, keyH = kpBase.keyH;
    while (need > 0 && gap > KEYPAD_MIN.gap) { gap -= 1; need -= 3; }
    if (need > 0) { var v = Math.min(need, vakH - vakMin); vakH -= v; need -= v; }
    if (need > 0) { keyH = Math.max(KEYPAD_MIN.keyH, keyH - Math.ceil(need / 4)); }
    setTypeFit({ keyH: keyH, gap: gap, vakH: vakH });
    return undefined;
  }, [currentQuestion, qFont, typeFit, typeAllowed, feedback, tiny, compact]);

  // Andere schermgrootte (draaien, venster): opnieuw bepalen. Na het antwoorden niet: dan meet het oefenscherm niet opnieuw (feedback),
  // dus zou de tekening verdwijnen, en een resize komt dan vaak alleen doordat de pagina langer wordt (de uitleg) of de balk van
  // Safari in- of uitklapt (Vlaggen: de vlag bleef na een fout antwoord weg; Dick 02-12-2026)
  var feedbackRef = useRef(feedback);
  feedbackRef.current = feedback;
  useEffect(function() {
    function reset() { if (feedbackRef.current) return; setTypeFit(null); setFigPlek(null); setKaartMaat(null); setKaartOm(false); }
    window.addEventListener("resize", reset);
    return function() { window.removeEventListener("resize", reset); };
  }, []);

  // Tekening bij de vraag (TK2): pas na de meting van het cijferblok (typeFit) hierboven, en zonder die
  // te veranderen. Eerst staat alles zoals altijd (zonder tekening); dan wordt gemeten hoeveel ruimte er
  // onder het antwoordgedeelte over is (tot de onderkant van het scherm, min de veilige zone). Past een
  // tekening van minstens 100 px, dan komt die tussen de vraag en het antwoord (hoogstens 160 px);
  // anders een knop van 48 px die het 💡-venster opent, of (ook daarvoor geen ruimte) alleen het venster.
  // De ruimte voor de regel die na het antwoorden in de vraagkaart verschijnt, blijft vrij (zie onder).
  // typeFit wordt hier nooit gezet en de tekening telt nooit mee in zijn meting (figPlek is dan null).
  useLayoutEffect(function() {
    if (figPlek !== null || feedback || !bekendeVraagFiguur(currentQuestion.figuur)) return undefined;
    // Het antwoordgedeelte: het element direct na de vraagkaart (cijferblok of keuzes; de tekening en de
    // knop staan er op dit moment nog niet tussen)
    var kaart = qRef.current && qRef.current.parentElement;
    var wrap = kaart && kaart.nextElementSibling;
    if (!wrap) return undefined;
    if (typeAllowed && typeFit !== "kiezen") {
      var ok = wrap.querySelector("[aria-label='Controleer']");
      // Het cijferblok past nog niet: de meting van typeFit is nog bezig, daarna opnieuw
      if (ok && ok.getBoundingClientRect().bottom + window.scrollY - (window.innerHeight - kladblokRand(metKladblok)) > 0.5) return undefined;
    }
    var veilig = veiligeZoneOnder();
    var vrij = window.innerHeight - veilig - lipH - (wrap.getBoundingClientRect().bottom + window.scrollY);
    // Na het antwoorden komt er een regel in de vraagkaart ("✓ Goed zo!" of "✖ Antwoord: …"); die ruimte
    // houden we vrij, zodat het antwoord ook daarna in beeld blijft. Gemeten met een onzichtbare proefregel
    // in dezelfde opmaak, in de kaart zelf (vóór het tekenen weer weg).
    var naAntwoord = 0;
    // Zelfde tekst als de zichtbare regel (toonGelijkheid, answerCheck.js), zodat de gemeten hoogte klopt
    ["✓ Goed zo!", "✖  Antwoord: " + toonGelijkheid(currentQuestion.answer)].forEach(function(t) {
      var regel = document.createElement("div");
      regel.style.cssText = "margin-top:16px;font-size:" + T.xl + "px;font-weight:800;visibility:hidden";
      regel.textContent = t;
      kaart.appendChild(regel);
      naAntwoord = Math.max(naAntwoord, regel.offsetHeight + 16);
      kaart.removeChild(regel);
    });
    var tussen = tiny ? 8 : compact ? 10 : 16;
    var ruimte = vrij - naAntwoord - tussen - 8 - (heeftOnderschrift(currentQuestion.figuur) ? VF_ONDER_H : 0);
    if (ruimte >= FIG_MIN) setFigPlek({ h: Math.min(FIG_MAX, Math.floor(ruimte)) });
    else setFigPlek(vrij - naAntwoord - tussen - 8 >= 48 ? "knop" : "venster");
    return undefined;
  }, [currentQuestion, qFont, typeFit, typeAllowed, feedback, tiny, compact, figPlek]);

  // Vraagkaart omdraaien (TK3): de hoogte van de kaart meten zodra vaststaat dat de tekening niet in de vraag
  // staat. Alleen lezen; typeFit en figPlek blijven onaangeroerd. Past er geen tekening van minstens 84 px in
  // (kaart min rand en rand, min de regel "niet op schaal"), dan kan de kaart niet om (0).
  useLayoutEffect(function() {
    if (kaartMaat !== null || feedback || !(figPlek === "knop" || figPlek === "venster")) return undefined;
    var kaart = qRef.current && qRef.current.parentElement;
    if (!kaart) return undefined;
    var h = kaart.getBoundingClientRect().height;   // met breuken: zo verschuift er bij het vastzetten niets
    var ruimte = h - 2 * KAART_RAND - 4 - (heeftOnderschrift(currentQuestion.figuur) ? VF_ONDER_H : 0);
    setKaartMaat(ruimte >= KAART_FIG_MIN ? h : 0);
    return undefined;
  }, [figPlek, kaartMaat, feedback, currentQuestion]);
  // Na het antwoorden (goed of fout) staat de kaart weer op de vraag, vóór het tekenen
  useLayoutEffect(function() {
    if (feedback && kaartOm) setKaartOm(false);
    return undefined;
  }, [feedback, kaartOm]);
  var kanOm = !!kaartMaat && !feedback;
  function draaiKaart() { if (kanOm) setKaartOm(!kaartOm); }

  // ── Render ────────────────────────────────────────────────────
  return (
    <Screen bg={A.bg} style={{ fontFamily: "'Nunito', 'Inter', system-ui, sans-serif" }}>

      {/* Top bar */}
      <div style={{
        background: A.bg,
        padding: "env(safe-area-inset-top, 0px) 0 0 0",
        borderBottom: "1px solid " + A.border,
        flexShrink: 0,
      }}>
        {/* Nav rij */}
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: compact ? "8px 16px" : "12px 20px",
        }}>
          {/* Terug / Sluiten knop */}
          <button
            onClick={handleBack}
            style={{
              background: A.bgCard,
              border: "1.5px solid " + A.border,
              borderRadius: A.r999,
              width: 36,
              height: 36,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
              color: A.textMid,
              cursor: "pointer",
              boxShadow: A.shadow,
              WebkitTapHighlightColor: "transparent",
            }}
          >
            {"‹"}
          </button>

          {/* Skill naam */}
          <div style={{ textAlign: "center", flex: 1, margin: "0 12px" }}>
            <div style={{ fontSize: T.sm, fontWeight: 800, color: A.primary, letterSpacing: 0.5 }}>
              {getSubject(subjectId) ? getSubject(subjectId).label.toUpperCase() : "OPTELLEN"}
            </div>
            {currentSkill && (
              <div style={{ fontSize: T.xs, color: A.textSoft, fontWeight: 600, marginTop: 1 }}>
                {currentSkill.label}
              </div>
            )}
          </div>

          {/* Uitleg knop */}
          <button
            onClick={function() { setHelpOpen(true); }}
            aria-label={"Hoe doe ik dit?"}
            style={{
              background: A.bgCard,
              border: "1.5px solid " + A.border,
              borderRadius: A.r999,
              width: 36,
              height: 36,
              marginRight: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 17,
              cursor: "pointer",
              boxShadow: A.shadow,
              WebkitTapHighlightColor: "transparent",
            }}
          >
            {"💡"}
          </button>

          {/* Stop knop */}
          <button
            onClick={handleStop}
            style={{
              background: A.bgCard,
              border: "1.5px solid " + A.border,
              borderRadius: A.r999,
              width: 36,
              height: 36,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 15,
              fontWeight: 700,
              color: A.textSoft,
              cursor: "pointer",
              boxShadow: A.shadow,
              WebkitTapHighlightColor: "transparent",
            }}
          >
            {"✕"}
          </button>
        </div>

        {/* Voortgang van deze vaardigheid (opgeslagen + nu) en sessieteller (alleen deze keer) */}
        <div style={{ padding: compact ? "0 16px 8px" : "0 20px 12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: T.xs, color: A.textMid, fontWeight: 700, lineHeight: 1.3 }}>
                {progressText}
              </div>
              <div style={{ height: 4, background: A.border, borderRadius: A.r999, overflow: "hidden", marginTop: 4 }}>
                <div style={{ height: "100%", width: progressPct + "%", background: A.primary, borderRadius: A.r999, transition: "width 0.3s" }} />
              </div>
            </div>
            <span style={{ fontSize: T.xs, color: A.primary, fontWeight: 800, flexShrink: 0, whiteSpace: "nowrap" }}>
              {results.filter(function(r) { return r.correct; }).length + " goed deze keer"}
            </span>
          </div>
        </div>
      </div>

      {/* Scrollbaar content */}
      <div style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        padding: tiny ? "8px 12px 16px" : compact ? "12px 16px 20px" : "20px 20px 32px",
        gap: kaartVraag ? (tiny ? 8 : 10) : tiny ? 8 : compact ? 10 : 16,
        overflowY: "auto",
        WebkitOverflowScrolling: "touch",
      }}>

        {/* Vraagkaart. Met een tekening die niet in de vraag past (TK3) is de kaart een knop: tik, Enter of
            spatie toont de tekening op dezelfde plek, met precies dezelfde hoogte (kaartMaat, vast). */}
        <div
          role={kanOm ? "button" : undefined}
          tabIndex={kanOm ? 0 : undefined}
          aria-pressed={kanOm ? kaartOm : undefined}
          aria-label={kanOm ? (kaartOm ? "Vraag tonen" : "Tekening tonen") : undefined}
          onClick={kanOm ? draaiKaart : undefined}
          onKeyDown={kanOm ? function(e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); draaiKaart(); } } : undefined}
          style={kanOm ? {
          background: A.bgCard,
          borderRadius: A.r20,
          padding: kaartOm ? KAART_RAND : tiny ? "14px 12px 12px" : compact ? "20px 16px 18px" : "36px 24px 28px",
          textAlign: "center",
          boxShadow: A.shadowMd,
          border: "2px solid " + A.border,
          position: "relative",
          boxSizing: "border-box",
          height: kaartOm ? kaartMaat : undefined,
          cursor: "pointer",
          WebkitTapHighlightColor: "transparent",
        } : {
          background: A.bgCard,
          borderRadius: A.r20,
          padding: kaartVraag ? (tiny ? "10px 12px" : "12px 16px") : tiny ? "14px 12px 12px" : compact ? "20px 16px 18px" : "36px 24px 28px",
          textAlign: "center",
          boxShadow: A.shadowMd,
          border: "2px solid " + (
            feedback === "correct" ? A.successBorder
            : feedback === "wrong"   ? A.errorBorder
            : A.border
          ),
          transition: "border-color 0.2s",
        }}>

          {/* Omgedraaid (TK3): de tekening, zo hoog als de kaart min de rand; de vraag blijft verborgen staan */}
          {kanOm && kaartOm && (
            <VraagFiguur figuur={currentQuestion.figuur} hoogte={kaartMaat - 2 * KAART_RAND - 4 - (heeftOnderschrift(currentQuestion.figuur) ? VF_ONDER_H : 0)} />
          )}
          {kanOm && (
            <span aria-hidden="true" style={{ position: "absolute", top: 3, right: 10, fontSize: 11, fontWeight: 800, color: A.primary, opacity: 0.8, pointerEvents: "none" }}>
              {kaartOm ? "↩ vraag" : "📐 tik"}
            </span>
          )}

          {/* Strategie label (voor antwoord) */}
          {currentSkill && currentSkill.strategy && !feedback && (
            <div style={{
              display: kaartOm ? "none" : undefined,
              fontSize: 10,
              fontWeight: 800,
              color: A.primary,
              letterSpacing: 1.2,
              textTransform: "uppercase",
              marginBottom: kaartVraag ? 4 : tiny ? 4 : compact ? 8 : 14,
              opacity: 0.7,
            }}>
              {currentSkill.strategy}
            </div>
          )}

          {/* De som — een kolomsom (regels met alleen getallen): regels rechts uitgelijnd, cijfers
              even breed, streep onder de laatste regel. Andere vragen met regeleinden (plaatje +
              vraag): gecentreerd, zonder streep. Zonder regeleinde: ongewijzigd. */}
          <div ref={qRef} style={kaartOm ? { display: "none" } : isMultiLineQuestion && !isColumnSum ? {
            fontSize: qFont || 44,
            fontWeight: 900,
            color: A.text,
            lineHeight: 1.15,
            whiteSpace: "pre-line",
            textAlign: "center",
          } : isMultiLineQuestion ? {
            display: "inline-block",
            fontSize: qFont || 44,
            fontWeight: 900,
            color: A.text,
            lineHeight: 1.15,
            whiteSpace: "pre-line",
            textAlign: "right",
            fontVariantNumeric: "tabular-nums",
            borderBottom: "3px solid " + A.text,
            paddingBottom: 4,
          } : isTekstVraag ? {
            fontSize: qFont || qBase,
            fontWeight: 800,
            color: A.text,
            lineHeight: 1.3,
            // Aanwijzen: altijd minstens twee regels hoog, zodat de kaart bij elke vraag even hoog is (hetzelfde beginbeeld)
            minHeight: kaartVraag ? Math.ceil(2 * 1.3 * qBase) : undefined,
            display: kaartVraag ? "flex" : undefined,
            alignItems: kaartVraag ? "center" : undefined,
            justifyContent: kaartVraag ? "center" : undefined,
          } : {
            fontSize: qFont || 60,
            fontWeight: 900,
            color: A.text,
            letterSpacing: -1.5,
            lineHeight: 1.05,
            whiteSpace: isOneUnit ? "nowrap" : undefined,
          }}>
            {toonVraag(currentQuestion.question)}
          </div>

          {/* Feedback na antwoord */}
          {feedback && (
            <div style={{
              marginTop: 16,
              fontSize: T.xl,
              fontWeight: 800,
              color: feedback === "correct" ? A.success : A.error,
              animation: "acPopIn 0.18s ease",
            }}>
              {feedback === "correct"
                ? ("✓ Goed zo!")
                : ("✖  Antwoord: " + toonGelijkheid(currentQuestion.answer))
              }
              {feedback === "wrong" && spelMelding && (
                <div style={{ fontSize: T.md, fontWeight: 700, marginTop: 4 }}>{"Bijna goed, let op de spelling."}</div>
              )}
              {feedback === "wrong" && foutUitleg && (
                <div data-foutuitleg="1" style={{ fontSize: T.md, fontWeight: 700, marginTop: 4 }}>{foutUitleg}</div>
              )}
            </div>
          )}
        </div>

        {/* Tekening bij de vraag (TK2): alleen als hij past (figPlek); anders draait de vraagkaart om (TK3) */}
        {figPlek && figPlek.h && (
          <VraagFiguur figuur={currentQuestion.figuur} hoogte={figPlek.h} />
        )}

        {/* Antwoordgebied: cijferblok als deze vraag getypt wordt, de kaart bij aanwijzen (Topografie), anders de vier keuzes */}
        <AnswerArea
          ref={kpWrapRef}
          inputType={invoerSoort}
          vraag={currentQuestion}
          size={tiny ? "tiny" : compact ? "compact" : "normal"}
          fit={kpSize}
          feedback={feedback}
          selected={selected}
          disabled={selected !== null}
          typed={typed}
          onDigit={handleTypedDigit}
          onBackspace={handleTypedBackspace}
          onSubmit={handleTypedSubmit}
          onSign={handleTypedSign}
          onComma={handleTypedComma}
          inputConfig={inputInfo.inputConfig}
          canSubmit={/^-?\d+(,\d+)?$/.test(typed)}
          onChoice={handleChoice}
          onSubmitBreuk={handleBreukSubmit}
          breukKey={"vraag-" + vraagNr}
          formuleEenRegel={subjectId === "wiskunde_algebra" || subjectId === "wiskunde_algebra2" || subjectId === "wiskunde_functies"}
        />

        {/* Uitlegkaart — verschijnt na fout, blijft tot "Volgende vraag" */}
        {showUitlegBlock && (
          <div style={{
            animation: "acSlideUp 0.22s ease",
          }}>
            {/* TIP blok */}
            <div style={{
              borderRadius: A.r16,
              border: "1.5px solid " + A.tipBorder,
              background: A.tipBg,
              padding: "14px 16px",
              borderLeft: "4px solid " + A.success,
            }}>
              <div style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 10,
                marginBottom: fbLevel >= 2 ? 10 : 0,
              }}>
                <span style={{ fontSize: 18, flexShrink: 0, marginTop: 1 }}>{"💡"}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: T.xs, fontWeight: 800, color: A.tipTxt, letterSpacing: 0.8, marginBottom: 3 }}>
                    {"TIP — " + currentSkill.strategy.toUpperCase()}
                  </div>
                  <div style={{ fontSize: T.sm, color: A.tipTxt, lineHeight: 1.55, fontWeight: 600 }}>
                    {typeof currentSkill.tip === "function" ? currentSkill.tip(currentQuestion.terms, currentQuestion.answer) : currentSkill.tip}
                  </div>
                </div>
              </div>

              {/* UITLEG (bij 2+ fouten op deze skill) */}
              {fbLevel >= 2 && (
                <div style={{
                  borderTop: "1px solid " + A.uitlegBorder,
                  paddingTop: 10,
                  marginTop: 2,
                }}>
                  <div style={{ fontSize: T.xs, fontWeight: 800, color: A.uitlegTxt, letterSpacing: 0.8, marginBottom: 4 }}>
                    {"UITLEG"}
                  </div>
                  <div style={{ fontSize: T.sm, color: A.uitlegTxt, lineHeight: 1.55 }}>
                    {currentSkill.uitleg}
                  </div>

                  {/* VOORBEELD (bij 3+ fouten) */}
                  {fbLevel >= 3 && (
                    <div style={{
                      marginTop: 10,
                      padding: "10px 12px",
                      background: A.voorbeeldBg,
                      border: "1.5px solid " + A.voorbeeldBorder,
                      borderRadius: A.r12,
                    }}>
                      <div style={{ fontSize: T.xs, fontWeight: 800, color: A.voorbeeldTxt, letterSpacing: 0.8, marginBottom: 4 }}>
                        {"VOORBEELD"}
                      </div>
                      <div style={{ fontSize: T.sm, color: A.voorbeeldTxt, lineHeight: 1.55, whiteSpace: "pre-line" }}>
                        {currentSkill.voorbeeld}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Volgende vraag knop */}
            <button
              onClick={handleNextQuestion}
              style={{
                marginTop: 12,
                width: "100%",
                padding: "17px 24px",
                background: A.primary,
                color: "#ffffff",
                border: "none",
                borderRadius: A.r16,
                fontSize: T.lg,
                fontWeight: 800,
                cursor: "pointer",
                WebkitTapHighlightColor: "transparent",
                boxShadow: A.shadowMd,
                letterSpacing: 0.2,
              }}
            >
              {"Volgende vraag →"}
            </button>
          </div>
        )}

        {/* Bij correct: subtiele doorgaan-indicator */}
        {feedback === "correct" && (
          <div style={{
            textAlign: "center",
            fontSize: T.sm,
            color: A.success,
            fontWeight: 700,
            animation: "acFadeIn 0.3s ease",
          }}>
            {"✓ Volgende vraag..."}
          </div>
        )}
      </div>

      {/* Uitlegvenster (💡) — over het scherm heen, verandert de opmaak eronder niet */}
      {helpOpen && currentSkill && !showLevelUp && (
        <div
          onClick={function() { setHelpOpen(false); }}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(26,29,58,0.45)",
            zIndex: 90,
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            animation: "acFadeIn 0.15s ease",
          }}
        >
          <div
            onClick={function(e) { e.stopPropagation(); }}
            role="dialog"
            aria-label={"Hoe doe ik dit?"}
            style={{
              background: A.bgCard,
              width: "100%",
              maxWidth: 520,
              maxHeight: "85dvh",
              overflowY: "auto",
              WebkitOverflowScrolling: "touch",
              borderRadius: A.r20 + "px " + A.r20 + "px 0 0",
              padding: "20px 20px calc(20px + env(safe-area-inset-bottom))",
              boxShadow: A.shadowMd,
              animation: "acSlideUp 0.22s ease",
            }}
          >
            <div style={{ fontSize: T.lg, fontWeight: 900, color: A.text, marginBottom: 2 }}>
              {"💡 Hoe doe ik dit?"}
            </div>
            <div style={{ fontSize: T.xs, fontWeight: 800, color: A.primary, letterSpacing: 0.8, textTransform: "uppercase", marginBottom: 14 }}>
              {currentSkill.label + (currentSkill.strategy ? " · " + currentSkill.strategy : "")}
            </div>

            {/* Tekening bij deze vraag (TK2): altijd hier, ook als hij in de vraag staat; zonder antwoord */}
            {bekendeVraagFiguur(currentQuestion.figuur) && (
              <div style={{
                borderRadius: A.r12,
                border: "1.5px solid " + A.border,
                background: A.bgCard,
                padding: "10px 12px",
                marginBottom: 10,
              }}>
                <div style={{ fontSize: T.xs, fontWeight: 800, color: A.primary, letterSpacing: 0.8, marginBottom: 6 }}>
                  {"📐 TEKENING BIJ DEZE VRAAG"}
                </div>
                <VraagFiguur figuur={currentQuestion.figuur} hoogte={150} />
              </div>
            )}

            {/* Tip met de getallen van deze som: pas na het antwoorden (verklapt anders het antwoord) */}
            {feedback && (
              <div style={{
                borderRadius: A.r12,
                border: "1.5px solid " + A.tipBorder,
                background: A.tipBg,
                padding: "10px 12px",
                marginBottom: 10,
              }}>
                <div style={{ fontSize: T.xs, fontWeight: 800, color: A.tipTxt, letterSpacing: 0.8, marginBottom: 4 }}>
                  {"BIJ DEZE SOM"}
                </div>
                <div style={{ fontSize: T.sm, color: A.tipTxt, lineHeight: 1.55, fontWeight: 600 }}>
                  {typeof currentSkill.tip === "function" ? currentSkill.tip(currentQuestion.terms, currentQuestion.answer) : currentSkill.tip}
                </div>
              </div>
            )}

            <div style={{
              borderRadius: A.r12,
              border: "1.5px solid " + A.uitlegBorder,
              background: A.uitlegBg,
              padding: "10px 12px",
              marginBottom: 10,
            }}>
              <div style={{ fontSize: T.xs, fontWeight: 800, color: A.uitlegTxt, letterSpacing: 0.8, marginBottom: 4 }}>
                {"UITLEG"}
              </div>
              <div style={{ fontSize: T.sm, color: A.uitlegTxt, lineHeight: 1.55 }}>
                {currentSkill.uitleg}
              </div>
            </div>

            {currentSkill.voorbeeld && (
              <div style={{
                borderRadius: A.r12,
                border: "1.5px solid " + A.voorbeeldBorder,
                background: A.voorbeeldBg,
                padding: "10px 12px",
              }}>
                <div style={{ fontSize: T.xs, fontWeight: 800, color: A.voorbeeldTxt, letterSpacing: 0.8, marginBottom: 4 }}>
                  {"VOORBEELD"}
                </div>
                <div style={{ fontSize: T.sm, color: A.voorbeeldTxt, lineHeight: 1.55, whiteSpace: "pre-line" }}>
                  {currentSkill.voorbeeld}
                </div>
              </div>
            )}

            {/* Theorie (alleen als de vaardigheid theorie heeft): ingeklapt achter een knop */}
            {currentSkill.theorie && (
              <div style={{
                marginTop: 10,
                borderRadius: A.r12,
                border: "1.5px solid " + A.border,
                background: A.bgCardHigh,
                overflow: "hidden",
              }}>
                <button
                  type="button"
                  aria-expanded={theorieOpen}
                  onClick={function(e) { e.stopPropagation(); setTheorieOpen(!theorieOpen); }}
                  style={{
                    width: "100%",
                    minHeight: 48,
                    padding: "12px 14px",
                    background: "transparent",
                    border: "none",
                    textAlign: "left",
                    fontSize: T.sm,
                    fontWeight: 800,
                    color: A.text,
                    cursor: "pointer",
                    WebkitTapHighlightColor: "transparent",
                  }}
                >
                  {(theorieOpen ? "▾ " : "▸ ") + "Theorie: waarom klopt dit?"}
                </button>
                {theorieOpen && (
                  <div style={{ padding: "0 14px 12px", fontSize: T.sm, color: A.text, lineHeight: 1.6 }}>
                    {/* Tekst met tekeningen op de plek van de merktekens [fig:<id>] (zie TheorieFiguur) */}
                    {splitsTheorie(currentSkill.theorie).map(function(deel, i) {
                      return deel.figuur
                        ? <TheorieFiguur key={"f" + i} id={deel.figuur} />
                        : <div key={"t" + i} style={{ whiteSpace: "pre-line" }}>{deel.tekst}</div>;
                    })}
                  </div>
                )}
              </div>
            )}

            <button
              onClick={function() { setHelpOpen(false); }}
              style={{
                marginTop: 14,
                width: "100%",
                minHeight: 48,
                padding: "14px 20px",
                background: A.primary,
                color: "#ffffff",
                border: "none",
                borderRadius: A.r16,
                fontSize: T.md,
                fontWeight: 800,
                cursor: "pointer",
                WebkitTapHighlightColor: "transparent",
              }}
            >
              {"Ik snap het"}
            </button>
          </div>
        </div>
      )}

      {/* Level-up overlay */}
      {showLevelUp && levelUpData && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(26,29,58,0.65)",
          zIndex: 100,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "0 24px",
          backdropFilter: "blur(4px)",
        }}>
          <div style={{
            background: A.bgCard,
            borderRadius: A.r20,
            padding: "40px 28px",
            textAlign: "center",
            boxShadow: A.shadowLg,
            maxWidth: 340,
            width: "100%",
            border: "2px solid " + A.primary,
            animation: "acPopIn 0.22s ease",
          }}>
            <div style={{ fontSize: 56, marginBottom: 14, lineHeight: 1 }}>
              {"🎓"}
            </div>
            <div style={{ fontSize: T.xxl, fontWeight: 900, color: A.text, marginBottom: 6 }}>
              {"Skill beheerst!"}
            </div>
            <div style={{
              fontSize: T.lg,
              fontWeight: 800,
              color: A.primary,
              marginBottom: 8,
            }}>
              {levelUpData.skillLabel}
            </div>
            <div style={{
              display: "inline-block",
              background: A.primaryLight,
              border: "1px solid " + A.border,
              borderRadius: A.r999,
              padding: "4px 14px",
              fontSize: T.sm,
              color: A.primary,
              fontWeight: 700,
              marginBottom: 24,
            }}>
              {levelUpData.liveTotal + " van " + skillOrder.length + " — " + levelUpData.newTitel + " " + (getSubject(subjectId) ? getSubject(subjectId).label.toLowerCase() : "optellen")}
            </div>
            <button
              onClick={handleLevelUpContinue}
              style={{
                background: A.primary,
                color: "#ffffff",
                border: "none",
                borderRadius: A.r16,
                padding: "17px 32px",
                fontSize: T.lg,
                fontWeight: 800,
                cursor: "pointer",
                width: "100%",
                boxShadow: A.shadowMd,
                WebkitTapHighlightColor: "transparent",
              }}
            >
              {autoNextLabel && onAutoNext ? (typeof autoNextLabel === "function" ? autoNextLabel(buildResult()) : autoNextLabel) : "Ga verder →"}
            </button>
          </div>
        </div>
      )}

      {/* Kladblok (plan K1): onderaan de lip; omhoog geschoven (of getikt) bedekt het de onderste helft, zodat de vraag in
          beeld blijft. Ruimte eronder, zodat de pagina niet onder de lip verdwijnt. */}
      {metKladblok && (
        <div aria-hidden="true" style={{ height: "calc(" + KLADBLOK_LIP_H + "px + env(safe-area-inset-bottom, 0px))", flexShrink: 0 }} />
      )}
      {metKladblok && (
        <BottomSheet
          tipText={schrijfModus ? "Schrijfblok" : "Kladblok"}
          icoon={schrijfModus ? "✍️" : "✏️"}
          tipKleur={A.primary}
          peekH={KLADBLOK_LIP_H}
          fullH={klHoogte + "px"}
          veiligeRand={true}
          backdrop={false}
          sleepAlleenBalk={true}
          open={klOpen}
          onOpenChange={zetKladblok}
          ariaLabel={schrijfModus ? "Schrijfblok" : "Kladblok"}
        >
          {klOoit && (
            <Suspense fallback={<div role="status" style={{ padding: 16, textAlign: "center", fontWeight: 800 }}>{schrijfModus ? "Schrijfblok laden…" : "Kladblok laden…"}</div>}>
              {schrijfModus ? <Schrijfblok key={"schrijfblok-" + vraagNr} hoogte={klHoogte} onKlaar={function() { setKlOpen(false); }} /> :
                <Kladblok key={"kladblok-" + vraagNr} vraag={currentQuestion.question} hoogte={klHoogte} onKlaar={function() { setKlOpen(false); }} />}
            </Suspense>
          )}
        </BottomSheet>
      )}

      <style>
        {"@keyframes acPopIn { from { transform: scale(0.82); opacity: 0; } to { transform: scale(1); opacity: 1; } }" +
        "@keyframes acSlideUp { from { transform: translateY(12px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }" +
        "@keyframes acFadeIn { from { opacity: 0; } to { opacity: 1; } }" +
        "button:active { transform: scale(0.97) !important; }"}
      </style>
    </Screen>
  );
}
