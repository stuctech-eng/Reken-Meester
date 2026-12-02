// Een vlag als afbeelding (modus Vlaggen): de SVG uit vlaggen/vlaggen-<set>.js als data-URI in een img of een SVG-image, dus zonder
// scripts of opmaak van de pagina. Gebruikt door VraagFiguur (vlag bij de vraag) en ChoiceGrid (vier vlaggen als keuze).
// NO BACKTICKS / TEMPLATE LITERALS anywhere in this file.

export function vlagUri(svg) { return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); }
// de rand om een vlag: een witte vlag (Cyprus) of een witte baan aan de rand blijft zo zichtbaar
export var VLAG_RAND = "#94a3b8";
