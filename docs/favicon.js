// The tab's icon is a tiny clock: Auckland's hour over its minutes, in the same 5x7 dots as the
// clock on the page, on a square of the palette's colour. It turns over with the minute, follows the
// colour squares, and rests while the tab is hidden. Browsers that keep their own icon (Safari) just
// show the usual one.
import { glyph } from "/glyphs.js";

const SIZE = 64; // canvas pixels; the browser scales it to the tab
const CELL = 4;  // pixels per dot: two digits side by side are 11 dots wide, hour over minutes 15 tall
const root = document.documentElement;
const fmt = new Intl.DateTimeFormat("en-NZ", {
  timeZone: "Pacific/Auckland", hour: "numeric", minute: "2-digit", hourCycle: "h12",
});

const canvas = document.createElement("canvas");
canvas.width = canvas.height = SIZE;
const ctx = canvas.getContext("2d");
let link = null;
let drawn = "";

function draw() {
  if (!ctx || document.hidden) return;
  const parts = Object.fromEntries(fmt.formatToParts(new Date()).map((p) => [p.type, p.value]));
  const style = getComputedStyle(root);
  const field = style.getPropertyValue("--field").trim();
  const ink = style.getPropertyValue("--ink-full").trim();
  const key = `${parts.hour}:${parts.minute} ${field} ${ink}`;
  if (key === drawn) return;
  drawn = key;

  ctx.clearRect(0, 0, SIZE, SIZE);
  ctx.fillStyle = field;
  ctx.beginPath();
  ctx.roundRect(0, 0, SIZE, SIZE, 12); // the same corner as favicon.svg
  ctx.fill();
  ctx.fillStyle = ink;
  const left = (SIZE - 11 * CELL) / 2, top = (SIZE - 15 * CELL) / 2;
  const rows = [parts.hour.padStart(2, " "), parts.minute];
  rows.forEach((pair, r) => [...pair].forEach((ch, c) => {
    if (ch === " ") return; // 1 to 9 o'clock: the tens are blank, as on the page
    glyph(ch).forEach((on, i) => {
      if (!on) return;
      ctx.beginPath();
      ctx.arc(left + (c * 6 + (i % 5) + .5) * CELL, top + (r * 8 + Math.floor(i / 5) + .5) * CELL, CELL * .42, 0, Math.PI * 2);
      ctx.fill();
    });
  }));

  if (!link) {
    // The usual icons step aside so the browser takes this one
    document.querySelectorAll('link[rel="icon"]').forEach((el) => el.remove());
    link = document.createElement("link");
    link.rel = "icon";
    link.type = "image/png";
    document.head.append(link);
  }
  link.href = canvas.toDataURL("image/png");
}

let timer = 0;
function everyMinute() {
  clearTimeout(timer);
  draw();
  if (!document.hidden) timer = setTimeout(everyMinute, 60_000 - (Date.now() % 60_000) + 50);
}
if (ctx?.roundRect) {
  everyMinute();
  document.addEventListener("visibilitychange", everyMinute);
  new MutationObserver(draw).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
}
