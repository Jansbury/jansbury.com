//
//   ⣿⣿⣿⣿⠀⠀⡏⠉⠉⢹⠀⠀⡏⠉⠉⢹⠀⠀⡏⠉⠉⢹⠀⠀⡏⠉⠉⢹
//   ⣿⣿⣿⣿⠀⠀⣇⣀⣀⣸⠀⠀⣇⣀⣀⣸⠀⠀⣇⣀⣀⣸⠀⠀⣇⣀⣀⣸
//
// Five squares, one filled: the colour that's up. Press the real ones, top right, and the
// next one takes its turn.
//

// Each visit is a new print run: a random palette and a random headline, never the same as the
// last visit. The three squares top-right step through the rest by hand, and the headline also
// moves on by itself every few seconds.
// Loaded as a plain blocking script in <head> so the palette is set before the first paint
// (no flash of the default orange); wrapped in a function to keep its names out of the global scope.
(() => {
const order = ["orange", "amber", "red", "green", "sky"];
const themeColour = { orange: "#da5328", amber: "#e2ae4a", red: "#ef6a7a", green: "#52c08f", sky: "#72b4f0" };
const KEY = "jansbury-last-palette";

const root = document.documentElement;
const meta = document.querySelector('meta[name="theme-color"]');

function readLast() {
  try { return localStorage.getItem(KEY); } catch { return null; }
}
function saveLast(name) {
  try { localStorage.setItem(KEY, name); } catch { /* storage blocked: repeats are possible */ }
}

function apply(name) {
  root.dataset.theme = name;
  if (meta) meta.content = themeColour[name];
  saveLast(name);
}

const last = readLast();
const choices = order.filter((name) => name !== last);
apply(choices[Math.floor(Math.random() * choices.length)]);

// Each switch is a new print run: the page cuts straight to the next colour, and the second
// plate (the ring colour, under the headline and logo) is knocked a little further
// out of register, on top of the offset clock.js sets from the time. The knocks add up, within a
// cap. Values are in the same units as the clock's (site.css turns them into pixels).
const STEP = 3;
const LIMIT = 12;
let mx = 0, my = 0;

function knock() {
  const angle = Math.random() * Math.PI * 2;
  mx += Math.cos(angle) * STEP;
  my += Math.sin(angle) * STEP;
  const far = Math.hypot(mx, my);
  if (far > LIMIT) { mx *= LIMIT / far; my *= LIMIT / far; }
  root.style.setProperty("--mx", mx.toFixed(1));
  root.style.setProperty("--my", my.toFixed(1));
}

// The headline is reprinted too: each visit, and each switch, says a different thing Jans does.
// In the second line, *asterisks* mark the italic words and _underscores_ letters that stay
// lower case in the capitals (the s in "UIs").
const LINES = [
  ["designs", "UI_s_\u00a0*&* UX flows"],
  ["builds", "Software\u00a0*&* tools"],
  ["solves", "Complex problems"],
  ["develops", "Brand identities"],
  ["automates", "The boring jobs"],
  ["tinkers", "With Arduinos"],
  ["makes", "Stuff\u00a0*&* things"],
];
const LINE_KEY = "jansbury-last-line";
let line = 0;

// The headline takes turns between capitals and ordinary case, starting either way
let caps = Math.random() < .5;

const WIPE_OUT = 200; // ms; matches the wipe-out animation in site.css
const WIPE_IN = 800;  // ms; the longer wipe-in (640ms after an 80ms delay) has finished by then
let swap = 0;

// A long word can't wrap, so a line that would run off a narrow screen ("Brand identities") comes
// down a size until it fits; every other line keeps the size the layout gives it
function fit() {
  const what = document.querySelector("[data-what]");
  if (!what) return;
  what.style.fontSize = "";
  const over = what.scrollWidth / what.clientWidth;
  if (over > 1) what.style.fontSize = `${(1 / over).toFixed(3)}em`;
}
addEventListener("resize", fit);
document.fonts?.ready.then(fit); // measured again once the display face has loaded

function setLine(n, wipe = false) {
  line = n;
  const does = document.querySelector("[data-does]");
  const what = document.querySelector("[data-what]");
  if (!does || !what) return;
  try { localStorage.setItem(LINE_KEY, n); } catch { /* storage blocked: repeats are possible */ }
  const wrap = (tag, text, className) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    el.textContent = text;
    return el;
  };
  const write = () => {
    caps = !caps;
    does.closest(".line")?.classList.toggle("is-plain", !caps);
    does.textContent = LINES[n][0];
    what.replaceChildren(...LINES[n][1].split("*").flatMap((part, i) => {
      if (i % 2) return [wrap("em", part)];
      return part.split("_").map((bit, j) => (j % 2 ? wrap("span", bit, "lc") : bit));
    }));
    fit();
  };
  clearTimeout(swap);
  if (!wipe) {
    // A change by hand cuts straight over, even if a wipe was under way. "is-set" holds the words
    // still: without it, dropping the wipe would replay the second line's load animation.
    for (const el of [does, what]) {
      if (el.classList.contains("is-leaving") || el.classList.contains("is-reprint")) el.classList.add("is-set");
      el.classList.remove("is-leaving", "is-reprint");
    }
    write();
    return;
  }
  // The old words wipe away to the right, then the new ones wipe in from the left
  for (const el of [does, what]) {
    el.classList.remove("is-reprint", "is-set");
    el.classList.add("is-leaving");
  }
  swap = setTimeout(() => {
    write();
    for (const el of [does, what]) {
      el.classList.replace("is-leaving", "is-reprint");
    }
    // Once the words are in, drop the wipe and its clip. Phones can leave a wipe stalled part way
    // (a backgrounded tab, a scroll), which cut the headline off mid-word ("Brand identi")
    swap = setTimeout(() => {
      for (const el of [does, what]) if (el.classList.contains("is-reprint")) el.classList.replace("is-reprint", "is-set");
    }, WIPE_IN);
  }, WIPE_OUT);
}

// Left alone, the headline moves on every few seconds until it has shown each line once, then it
// stays put. Nothing is scheduled while the pointer is on the headline or the tab is hidden, and
// it never moves for visitors who prefer reduced motion.
const CYCLE = 6000;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let cycle = 0;
let left = 0;
let held = false;

function schedule() {
  clearTimeout(cycle);
  if (left > 0 && !held && !document.hidden && !calm.matches) cycle = setTimeout(advance, CYCLE);
}

function advance() {
  left--;
  setLine((line + 1) % LINES.length, true);
  schedule();
}

function startCycle() {
  left = LINES.length - 1;
  schedule();
}

// The squares preview what's coming: the next three background colours, shown on them while they
// are pointed at, focused or hinting (site.css)
function preview(pips) {
  const at = order.indexOf(root.dataset.theme);
  [1, 2, 3].forEach((k) => pips?.style.setProperty(`--n${k}`, `var(--${order[(at + k) % order.length]})`));
}

function reprint() {
  apply(order[(order.indexOf(root.dataset.theme) + 1) % order.length]);
  preview(document.querySelector("[data-palette-switch]"));
  setLine((line + 1) % LINES.length);
  knock();
  startCycle(); // a full pause, then another round
}

// jans.palette("sky") in the console (main.js) asks for a colour by name; the answer goes back in
// the same object
document.addEventListener("set-palette", (e) => {
  const ask = e.detail;
  ask.names = [...order];
  if (!order.includes(ask.name)) return;
  apply(ask.name);
  preview(document.querySelector("[data-palette-switch]"));
  knock();
  ask.done = true;
});

document.addEventListener("DOMContentLoaded", () => {
  // Open on a random line, never the one from the last visit
  let lastLine = null;
  try { lastLine = localStorage.getItem(LINE_KEY); } catch { /* storage blocked */ }
  const fresh = LINES.map((_, i) => i).filter((i) => String(i) !== lastLine);
  setLine(fresh[Math.floor(Math.random() * fresh.length)]);

  const headline = document.querySelector(".line");
  // A click (or tap) on the headline moves it on to the next thing Jans does, with the same wipe;
  // not when the click was to select some of it
  headline?.addEventListener("click", () => {
    if (String(getSelection?.() ?? "")) return;
    setLine((line + 1) % LINES.length, !calm.matches);
  });
  headline?.addEventListener("pointerenter", () => { held = true; schedule(); });
  headline?.addEventListener("pointerleave", () => { held = false; schedule(); });
  document.addEventListener("visibilitychange", schedule);
  calm.addEventListener("change", schedule);
  startCycle();

  const pips = document.querySelector("[data-palette-switch]");
  preview(pips);
  pips?.addEventListener("click", reprint);
  // A mouse or touch press shouldn't leave the focus ring behind (it shows after typing to the
  // dots, since the browser then treats the page as keyboard-driven); Tab still focuses it.
  pips?.addEventListener("pointerdown", (e) => e.preventDefault());
});
})();
