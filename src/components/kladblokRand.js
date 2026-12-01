// De ruimte die het kladblok (plan K1) onderaan het oefenscherm inneemt als het dicht is: de lip (de balk "Kladblok")
// plus de veilige zone onderaan (iPhone). Klein bestand in de standaardbundel; het kladblok zelf laadt pas bij openen.
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.

// Hoogte van de lip: dezelfde balk als op het homescherm (streepje, tekst), zonder de tabbladen
export var KLADBLOK_LIP_H = 52;

// De veilige zone onderaan in px (0 zonder notch of buiten Safari)
export function veiligeZoneOnder() {
  if (typeof document === "undefined") return 0;
  var proef = document.createElement("div");
  proef.style.cssText = "position:fixed;visibility:hidden;padding-bottom:env(safe-area-inset-bottom, 0px)";
  document.body.appendChild(proef);
  var veilig = parseFloat(window.getComputedStyle(proef).paddingBottom) || 0;
  document.body.removeChild(proef);
  return veilig;
}

// Wat onderaan het scherm bedekt is: met kladblok de lip plus de veilige zone, anders 0 (zoals altijd)
export function kladblokRand(aan) {
  return aan ? KLADBLOK_LIP_H + veiligeZoneOnder() : 0;
}
