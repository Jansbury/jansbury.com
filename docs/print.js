//
//   ⠀⠀⠀⡇⠀⠀⠀⠀⢀⣠⣖⣷⣄⡀⠀⠀⠀⠀⢸
//   ⠤⠤⠄⡥⠤⠤⠤⠤⠤⠬⠷⠿⠥⠤⠤⠤⠤⠤⢬⠠⠤⠤
//   ⠀⠀⠀⡇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢸
//   ⠀⠀⠀⡇⠀⣤⣤⣤⣤⣤⣤⣤⣤⣤⣤⡄⠀⠀⢸
//   ⠀⠀⠀⡇⠀⣤⣤⣤⣤⣤⣤⣤⣤⡄⠀⠀⠀⠀⢸
//   ⠀⠀⠀⡇⠀⣤⣤⣤⣤⣤⣤⣤⣤⣤⣤⣤⡄⠀⢸
//   ⠀⠀⠀⡇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢸
//   ⠀⠀⠀⡇⠀⠀⠀⠀⠀⠀⠀⠀⣀⡤⠤⣄⡀⠀⢸
//   ⠀⠀⠀⡇⠀⠀⠀⠀⠀⠀⠀⡼⢡⣶⣶⣦⠹⡄⢸
//   ⠀⠀⠀⡇⠀⠀⠀⠀⠀⠀⠀⢧⠸⣿⣿⡿⢠⠇⢸
//   ⠀⠀⠀⡇⠀⠀⠀⠀⠀⠀⠀⠈⠓⠦⠤⠖⠋⠀⢸
//   ⠀⠀⠀⡇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢸
//   ⠒⠒⠂⡓⠒⠓⠓⠓⠓⠓⠓⠓⠓⠓⠓⠓⠓⠒⢚⠐⠒⠒
//   ⠀⠀⠀⡇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢸
//
// One sheet, trimmed: crop marks at the corners, the registration mark at the top, the
// headline, the target. What comes out of your printer, more or less.
//

// Printing the page makes it a proper print run. Around the edge: crop marks at the corners,
// registration marks on each side (printed twice, the second in the ring colour and off register by
// exactly as much as the headline is, so every copy shows its own misprint), a colour bar of the
// site's inks, and a slug line saying which run this is, when and what.
//
// The run number counts how many times this browser has printed the page. It's kept in the browser
// and goes nowhere else. On screen none of this shows (site.css).
const KEY = "jansbury-print-run";
const INKS = ["orange", "amber", "red", "green", "sky", "signal", "black", "bone"];
const root = document.documentElement;

const make = (className, parent) => {
  const el = document.createElement(parent ? "span" : "div");
  el.className = className;
  parent?.append(el);
  return el;
};
const press = make("press");
press.setAttribute("aria-hidden", "true");
for (const corner of ["tl", "tr", "bl", "br"]) make(`press__crop press__crop--${corner}`, press);
for (const plate of ["press__reg is-plate", "press__reg"]) {
  for (const side of ["t", "r", "b", "l"]) make(`${plate} press__reg--${side}`, press);
}
const bar = make("press__bar", press);
for (const ink of INKS) make("", bar).style.background = `var(--${ink})`;
const slug = make("press__slug", press);
document.addEventListener("DOMContentLoaded", () => document.body.append(press));

function readRun() {
  try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; }
}

const when = new Intl.DateTimeFormat("en-NZ", {
  timeZone: "Pacific/Auckland", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit",
});

// "jansbury.com · Print run 7 · 3 December 2026, 4:49 pm in Auckland · Amber · Second plate 5.5 units off register"
function writeSlug(run) {
  const style = getComputedStyle(root);
  const unit = (name) => parseFloat(style.getPropertyValue(name)) || 0;
  const off = Math.hypot(unit("--tx") + unit("--mx"), unit("--ty") + unit("--my"));
  const theme = root.dataset.theme ?? "";
  slug.textContent = [
    "jansbury.com",
    `Print run ${run}`,
    `${when.format(new Date())} in Auckland`,
    theme.charAt(0).toUpperCase() + theme.slice(1),
    `Second plate ${off.toFixed(1)} units off register`,
  ].join(" · ");
}

// Shown ready for the next run; printing makes it count. Some browsers send both a beforeprint
// event and a print media change for one print, so each print counts once.
writeSlug(readRun() + 1);
let printing = false;
function before() {
  if (printing) return;
  printing = true;
  const run = readRun() + 1;
  try { localStorage.setItem(KEY, run); } catch { /* not kept: every print is run 1 */ }
  writeSlug(run);
}
function after() {
  printing = false;
  writeSlug(readRun() + 1);
}
addEventListener("beforeprint", before);
addEventListener("afterprint", after);
matchMedia("print").addEventListener?.("change", (e) => (e.matches ? before() : after()));
