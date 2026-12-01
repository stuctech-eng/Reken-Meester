// Het model van het kladblok (plan K1): welke som er in de vraag staat en hoe het rooster eruitziet. Zonder React, zodat de
// test het ook zonder browser kan nagaan (tools/test-kladblok.cjs).
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.

var MIN = "\u2212", KEER = "\u00d7";

// De som in de vraag, of null. Alleen hele getallen met steeds hetzelfde teken: + of − (twee of meer getallen), × (twee).
// Ook een kolomsom van het oefenscherm ("97\n− 48") en met = aan het eind ("47 × 36 =").
export function leesSom(vraag) {
  var t = String(vraag || "").replace(/\n/g, " ").replace(/\s*=\s*$/, "").trim();
  if (!/^\d{1,7}(\s*[+−×-]\s*\d{1,7})+$/.test(t)) return null;
  var delen = t.split(/\s*([+−×-])\s*/), termen = [], op = null;
  for (var i = 0; i < delen.length; i++) {
    if (i % 2 === 0) { termen.push(String(Number(delen[i]))); continue; }
    var o = delen[i] === "-" ? MIN : delen[i];
    if (op && o !== op) return null;
    op = o;
  }
  if (op === KEER && termen.length !== 2) return null;
  return { op: op, termen: termen };
}

function rechts(tekst, W) {
  var uit = [];
  for (var i = 0; i < W; i++) uit.push("");
  for (var j = 0; j < tekst.length; j++) uit[W - tekst.length + j] = tekst.charAt(j);
  return uit;
}

// Het rooster van Onder elkaar: { W, rijen, start, labels }. Een rij: { soort: "onthoud" | "vast" | "vrij", tekens (vast),
// kleur, label, streep (streep eronder) }
export function roosterOnder(som) {
  if (!som) {
    return { W: 7, labels: false, start: { r: 1, c: 6 }, rijen: [
      { soort: "onthoud" }, { soort: "vrij", kleur: "getal" }, { soort: "vrij", kleur: "getal", streep: true }, { soort: "vrij", kleur: "uitkomst" }
    ] };
  }
  var rijen = [{ soort: "onthoud" }], W;
  if (som.op === KEER) {
    var a = som.termen[0], b = som.termen[1];
    if (b.length > a.length) { var x = a; a = b; b = x; }
    W = a.length + b.length + 1;
    rijen.push({ soort: "vast", tekens: rechts(a, W) });
    var rb = rechts(b, W); rb[0] = KEER;
    rijen.push({ soort: "vast", tekens: rb, streep: true });
    if (b.length > 1) {
      for (var i = 0; i < b.length; i++) {
        var d = Number(b.charAt(b.length - 1 - i)) * Math.pow(10, i);
        rijen.push({ soort: "vrij", kleur: "uitkomst", label: d + " " + KEER + " " + a, streep: i === b.length - 1 });
      }
      rijen.push({ soort: "vrij", kleur: "uitkomst", label: "samen" });
    } else {
      rijen.push({ soort: "vrij", kleur: "uitkomst" });
    }
    return { W: W, labels: b.length > 1, start: { r: 3, c: W - 1 }, rijen: rijen };
  }
  var lang = 0;
  som.termen.forEach(function(t) { lang = Math.max(lang, t.length); });
  W = lang + (som.op === "+" ? 2 : 1);
  som.termen.forEach(function(t, k) {
    var r = rechts(t, W);
    if (k > 0) r[0] = som.op;
    rijen.push({ soort: "vast", tekens: r, streep: k === som.termen.length - 1 });
  });
  rijen.push({ soort: "vrij", kleur: "uitkomst" });
  return { W: W, labels: false, start: { r: rijen.length - 1, c: W - 1 }, rijen: rijen };
}

export function roosterVrij(W) {
  var rijen = [];
  for (var i = 0; i < 5; i++) rijen.push({ soort: "vrij", kleur: "getal" });
  return { W: W, labels: false, start: { r: 0, c: 0 }, rijen: rijen };
}
