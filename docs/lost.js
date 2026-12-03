// The 404 page's number, in the same 5x7 dots as the clock. The dots come up a beat after the page,
// so the number prints itself in.
import { glyph } from "/glyphs.js";

const code = document.querySelector("[data-code]");
if (code) {
  const cells = [...code.dataset.code].map((ch) => {
    const i = document.createElement("i");
    const pattern = glyph(ch);
    i.append(...pattern.map(() => document.createElement("b")));
    code.append(i);
    return [[...i.children], pattern];
  });
  requestAnimationFrame(() => requestAnimationFrame(() => {
    for (const [dots, pattern] of cells) dots.forEach((b, n) => b.classList.toggle("on", pattern[n]));
  }));
}
