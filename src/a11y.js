// A control's accessible name: what a screen reader says, and what speech control listens for. When a button shows
// words, its name must contain them (WCAG 2.5.3, "label in name"), so a tip that adds to them is put after them
// ("Code: show the model's text") rather than replacing them. Shared by both builds' buttons.

/** The name for a control showing `text` (none for an icon alone), with `tip` saying more. */
function tmNameFor(text, tip) {
  const shown = String(text || '').trim();
  const more = String(tip || '').trim();
  if (!shown) return more;
  // the tip already starts with the words shown (as a whole word: "Spoofing" doesn't start with the letter "S")
  const lead = more.slice(0, shown.length);
  if (!more || (lead.toLowerCase() === shown.toLowerCase() && !/\w/.test(more.charAt(shown.length)))) return more || shown;
  return `${shown}: ${more.charAt(0).toLowerCase()}${more.slice(1)}`;
}
