//
//   ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⠀⠀⠀⡄⠀⠀⡀
//   ⠀⠀⠀⠀⠀⠀⠀⢀⡀⠀⠈⣆⠀⠀⡇⠀⣰⠁⠀⢀⡀
//   ⠀⠀⠀⠀⠀⠀⠀⠀⠙⢦⡀⠘⠀⠀⠁⠀⠃⢀⡴⠋
//   ⠀⠀⠀⠀⠀⠀⠓⠢⢄⠀⢀⣴⣿⣿⣿⣿⣦⡀⠀⡠⠔⠚
//   ⠀⠀⠀⠀⠀⣀⣀⣀⡀⠀⣾⣿⣿⣿⣿⣿⣿⣷⠀⣀⣀⣀⡀
//   ⠉⠉⡉⢉⠉⡉⢉⠉⡉⢉⠉⡉⢉⠉⡉⢉⠉⡉⢉⠉⡉⢉⠉⡉⢉⠉⠉⠉
//
// Auckland is one of the first cities on Earth to see each new day. By the time most of the
// world wakes up, it's already been light here for hours, which is why the clock below says
// "ahead" so often.
//

// Two clocks. The digital one bottom-right is always Auckland, where Jans is; the hands on the
// target show the visitor's own time, labelled with their city. The vertical rule fills over the Auckland day, and dragging
// it (or focusing it and using the arrow keys) scrubs all of it. The IANA zone handles NZ
// daylight saving.
//
// The clock also sets the print's misregistration. The second plate sits off register by the
// distance between the visitor and Auckland (further away in hours, further off), in the direction
// Auckland's hour hand points, so the page prints differently for every visitor and turns slowly
// through the day.
import { bits, glyph, GLYPHS } from "/glyphs.js";

const ZONE = "Pacific/Auckland";
const NIGHT_FROM = 23;  // Auckland counts as asleep from 23:00...
const NIGHT_UNTIL = 7;  // ...until 07:00
const DAY = 1440;       // minutes
const DRAG_STEP = 15;   // minutes per step when dragging: quarter hours, as the line under the clock counts
const KEY_STEP = 15;    // minutes per arrow key
const LAST = DAY - DRAG_STEP; // the bar stops at 23:55, so the bottom never wraps round to midnight
const EASE_BACK = 1400; // ms to return to now after letting go
const PLATE_BASE = 4;   // plate units off register for a visitor in Auckland's own time
const PLATE_PER_HOUR = 0.5;

const root = document.documentElement;
const box = document.querySelector("[data-clock]");
const timeEl = document.querySelector("[data-time]");
const labelEl = document.querySelector("[data-place]");
const diffEl = document.querySelector("[data-diff]");
const hereEl = document.querySelector("[data-here]");
const bar = document.querySelector("[data-scrub]");
const handle = bar?.querySelector(".scrub");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const pad = (n) => String(n).padStart(2, "0");

// The visitor's city, hung under the target whose hands show their time:
// "Europe/London" -> "you in london", "America/Los_Angeles" -> "you in los angeles". In NZ the
// target and the digits agree, so it's just the city.
// Zones with no city in them ("UTC", "Etc/GMT+5") get no label.
const RENAMED = { calcutta: "kolkata", saigon: "ho chi minh", kiev: "kyiv", rangoon: "yangon", katmandu: "kathmandu" };
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
if (hereEl && zone.includes("/") && !zone.startsWith("Etc/")) {
  const raw = zone.split("/").pop().replace(/_/g, " ").toLowerCase();
  const city = RENAMED[raw] ?? raw;
  const name = ["Pacific/Auckland", "NZ", "Antarctica/McMurdo"].includes(zone) ? city : `you in ${city}`;
  hereEl.textContent = name;
  hereEl.style.setProperty("--n", name.length); // site.css tightens the spacing for long names
}

const fmt = new Intl.DateTimeFormat("en-NZ", {
  timeZone: ZONE,
  year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

function auckland(now) {
  const p = Object.fromEntries(fmt.formatToParts(now).map((x) => [x.type, x.value]));
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour, m: +p.minute };
}

// How far Auckland is from the visitor: minutes ahead (to the nearest quarter hour) and whole
// calendar days ahead. The two wall clocks are compared as if both were UTC.
function gap(now, a) {
  const there = Date.UTC(a.y, a.mo - 1, a.d, a.h, a.m);
  const here = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes());
  const dayThere = Date.UTC(a.y, a.mo - 1, a.d);
  const dayHere = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return {
    offset: Math.round((there - here) / 60000 / 15) * 15,
    days: Math.sign(dayThere - dayHere),
  };
}

const FRACTIONS = { 15: "¼", 30: "½", 45: "¾" };

// Visitors in New Zealand need no time difference. Their time zone tells us; it
// never leaves the browser. Others on the same clock (Fiji some months) just share the time.
const IN_NZ = ["Pacific/Auckland", "NZ", "Antarctica/McMurdo"].includes(zone);

function inWords({ offset, days }) {
  if (offset === 0) return IN_NZ ? "" : "Same time as you"; // in NZ the place line already says it
  const abs = Math.abs(offset);
  const amount = `${Math.floor(abs / 60) || ""}${FRACTIONS[abs % 60] ?? ""}hr`; // "18hr", "½hr", "5¾hr"
  if (offset > 0) return `${amount} ahead${days > 0 ? ", already tomorrow" : ""}`;
  return `${amount} behind${days < 0 ? ", still yesterday" : ""}`;
}

// How far the slider has moved the clock from now: "In 5hr", "2½hr ago", "Now"
function away(ms) {
  const mins = Math.round(Math.abs(ms) / 60_000 / 15) * 15;
  if (mins === 0) return "Now";
  const amount = `${Math.floor(mins / 60) || ""}${FRACTIONS[mins % 60] ?? ""}hr`;
  return ms > 0 ? `In ${amount}` : `${amount} ago`;
}

// Auckland time is drawn as a 5x7 dot matrix, in the same round dots as the dot grid.
// The dots stay in place and switch on and off, so digits morph into each other.
const COLON = bits("0 0 1 0 1 0 0");
const BLANK = bits("0".repeat(35)); // the tens of the hour, from 1 to 9 o'clock
// am and pm (and D H for a long commit count), as two small letters stacked beside the digits; a
// space leaves them blank
const LETTERS = Object.fromEntries([..."APMHD "].map((c) => [c, glyph(c)]));
const NO_COLON = bits("0".repeat(7));

// 12-hour time, as Auckland says it: "7:05pm"
const twelve = (h) => h % 12 || 12;
const say = (h, m) => `${twelve(h)}:${pad(m)}${h < 12 ? "am" : "pm"}`;

const SPIN_STEP = 55;   // ms per number on a rolling reel
const SPIN_FIRST = 520; // ms until the first reel stops
const SPIN_NEXT = 210;  // ms between the reels stopping

// Builds the matrix inside `el` and returns a function that draws on it: four digits (a space is
// blank), with or without the colon between them, two small letters beside them, and the same thing
// as text for screen readers.
function createMatrix(el) {
  const spoken = document.createElement("span"); // the time as text, for screen readers
  spoken.className = "sr";
  const matrix = document.createElement("span");
  matrix.className = "dm";
  matrix.setAttribute("aria-hidden", "true");
  const glyph = (count, extra) => {
    const g = document.createElement("i");
    if (extra) g.className = extra;
    g.append(...Array.from({ length: count }, () => document.createElement("b")));
    matrix.append(g);
    return [...g.children];
  };
  const light = (cells, pattern) => cells.forEach((b, i) => b.classList.toggle("on", pattern[i]));
  const digits = [glyph(35), glyph(35)];
  const colon = glyph(7, "colon");
  digits.push(glyph(35), glyph(35));
  const ap = document.createElement("span");
  ap.className = "dm__ap";
  const half = [0, 1].map(() => {
    const g = document.createElement("i");
    g.append(...Array.from({ length: 35 }, () => document.createElement("b")));
    ap.append(g);
    return [...g.children];
  });
  matrix.append(ap);
  el.replaceChildren(spoken, matrix);

  let shown = "    "; // the four digits last drawn, which a spin lands on
  let spinning = 0;
  const digit = (n, d) => light(digits[n], d === " " ? BLANK : GLYPHS[d]);
  const draw = (four, top, bottom, text, withColon = true) => {
    if (spoken.textContent === text) return;
    spoken.textContent = text;
    shown = four;
    [...four].forEach((d, n) => { if (!spinning) digit(n, d); });
    light(colon, withColon ? COLON : NO_COLON);
    light(half[0], LETTERS[top]);
    light(half[1], LETTERS[bottom]);
  };
  // A click spins the digits like a slot machine's reels: all four roll, and they stop one at a
  // time, left to right, on whatever the clock says by then. The screen reader text never changes.
  draw.spin = () => {
    if (spinning) return;
    matrix.classList.add("is-spinning");
    const start = performance.now();
    const roll = Math.floor(Math.random() * 10);
    spinning = setInterval(() => {
      const t = performance.now() - start;
      let rolling = 0;
      [...shown].forEach((d, n) => {
        if (t < SPIN_FIRST + n * SPIN_NEXT) { rolling++; digit(n, String((roll + Math.floor(t / SPIN_STEP) + n * 3) % 10)); }
        else digit(n, d);
      });
      if (!rolling) { clearInterval(spinning); spinning = 0; matrix.classList.remove("is-spinning"); }
    }, SPIN_STEP);
  };
  return draw;
}
const draw = timeEl ? createMatrix(timeEl) : null;
const drawTime = (h, m) =>
  draw(String(twelve(h)).padStart(2, " ") + pad(m), h < 12 ? "A" : "P", "M", say(h, m));

// The digits count the minutes since Jans last pushed code, to any of his repos, going up one a
// minute: "37", "38"... Past 9999 minutes (about a week), days and hours instead, with D H beside
// them. The deploy writes the time into last-push.json (.github/workflows/pages.yml). Until it
// arrives, or if it can't be read, the digits are Auckland's time. Auckland's time is still there:
// in words above the digits, and in the digits themselves while the day bar is dragged.
let pushed = 0;
if (box) { // only a page with the clock on it asks
  fetch("/last-push.json", { cache: "no-cache" })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => { pushed = Date.parse(data?.at) || 0; if (pushed) render(); })
    .catch(() => { /* no file yet: Auckland time it is */ });
}
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
// Draws the count and returns the line that goes under it
const MAX_MINUTES = 9999; // as many as four digits hold
function drawSince(now) {
  const mins = Math.max(0, Math.floor((now - pushed) / 60_000));
  if (mins <= MAX_MINUTES) {
    draw(String(mins).padStart(4, " "), " ", " ", `${plural(mins, "minute")} since my last git commit`, false);
    return mins === 1 ? "Minute since my last git commit" : "Minutes since my last git commit";
  }
  const h = Math.floor(mins / 60);
  const d = Math.min(99, Math.floor(h / 24));
  draw(String(d).padStart(2, " ") + pad(h % 24), "D", "H", `${plural(d, "day")} ${plural(h % 24, "hour")} since my last git commit`, false);
  return "Days and hours since my last git commit";
}

// The temperature in Auckland now, from Open-Meteo (free, no key, sends nothing about the visitor:
// the request carries only Auckland's coordinates). The reading, and when the next request is due,
// are kept in the browser, so reloads, return visits and other tabs show it at once and never ask
// early: a good reading lasts an hour; after a failure (a request that hangs is cut off after 8s)
// the next try waits a minute, then five, then a quarter hour. Until one succeeds, the label has no
// temperature.
const WEATHER = "https://api.open-meteo.com/v1/forecast?latitude=-36.85&longitude=174.76&current=temperature_2m";
const WEATHER_EVERY = 60 * 60_000;
const WEATHER_RETRY = [60_000, 5 * 60_000, 15 * 60_000];
const WEATHER_TIMEOUT = 8000;
const WEATHER_STALE = 3 * 60 * 60_000; // an older reading isn't shown
const WEATHER_KEY = "auckland-weather"; // localStorage: { t: °C or null, at, next: ms, failures }
let weather = { t: null, at: 0, next: 0, failures: 0 };
try {
  const kept = JSON.parse(localStorage.getItem(WEATHER_KEY));
  // Ignore anything stored by a clock that has since been set back
  if (kept && kept.next - Date.now() <= WEATHER_EVERY) weather = kept;
} catch { /* storage blocked or empty: ask */ }
let temperature = Date.now() - weather.at < WEATHER_STALE ? weather.t : null; // °C, unrounded

function keep(next, at = weather.at) {
  weather = { t: temperature, at, next, failures: weather.failures };
  try { localStorage.setItem(WEATHER_KEY, JSON.stringify(weather)); } catch { /* not kept */ }
}

// Auckland's is in °C, as it is there. Visitors who think in Fahrenheit (the US and a few others)
// also get it converted, under the clock. The region comes from the browser's language when it names one
// ("en-US", not just "en"), otherwise from the time zone.
const FAHRENHEIT = new Set(["US", "PR", "GU", "VI", "AS", "MP", "UM", "BS", "BZ", "KY", "LR", "PW", "FM", "MH"]);
const US_ZONE = /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Sitka|Nome|Yakutat|Metlakatla|Adak|Menominee|Puerto_Rico|Indiana\/.+|Kentucky\/.+|North_Dakota\/.+)|Pacific\/(Honolulu|Guam|Saipan|Pago_Pago)|US\/.+)$/;
const region = (navigator.languages ?? [navigator.language])
  .map((tag) => { try { return new Intl.Locale(tag).region; } catch { return undefined; } })
  .find(Boolean);
// For visitors in New Zealand, the temperature as the weather it is: what you'd wear out the door.
// Jandals are what the rest of the world calls flip-flops; a jersey is a jumper.
const WEATHER_WORDS = [
  [26, "Scorcher"],
  [20, "Jandal weather"],
  [15, "Hoodie weather"],
  [10, "Jersey weather"],
  [-Infinity, "Beanie weather"],
];
function weatherFor(t) {
  const n = Math.round(t);
  return `${WEATHER_WORDS.find(([from]) => n >= from)[1]}, ${n}°`;
}

// Someone in New Zealand lives in °C, whatever language their browser is set to
const fahrenheit = !IN_NZ && (region ? FAHRENHEIT.has(region) : US_ZONE.test(zone));
async function checkWeather() {
  if (Date.now() < weather.next) return;
  keep(Date.now() + WEATHER_TIMEOUT + 2000); // claim this request, so other tabs and reloads wait for it
  try {
    const res = await fetch(WEATHER, {
      referrerPolicy: "no-referrer", credentials: "omit",
      signal: AbortSignal.timeout?.(WEATHER_TIMEOUT), // older browsers just wait
    });
    const t = res.ok ? (await res.json())?.current?.temperature_2m : undefined;
    if (typeof t !== "number") throw new Error(`no temperature (${res.status})`);
    temperature = t;
    weather.failures = 0;
    keep(Date.now() + WEATHER_EVERY, Date.now());
    render();
  } catch {
    // Offline, slow or blocked: keep any earlier reading and try again after a wait
    const wait = WEATHER_RETRY[Math.min(weather.failures++, WEATHER_RETRY.length - 1)];
    keep(Date.now() + wait);
  }
}

// The seconds hand sweeps by itself (site.css); this starts it at the right point, once. Changing
// it later would make a running sweep jump.
{
  const t = new Date();
  root.style.setProperty("--sec", `${-(t.getSeconds() + t.getMilliseconds() / 1000)}s`);
}

// The hour and minute hands move with a little character (site.css gives them a springy settle).
// Their angles keep counting past 360deg, so a move always takes the short way round.
// `handsHeld` stops render() moving them: before the target has appeared, and while the rest of
// the clock eases back after a drag (the hands spring straight back instead).
const turned = { hr: null, mn: null };
let handsHeld = true;
function turn(name, deg) {
  const prev = turned[name];
  // The first move goes forward from 12, so the hands sweep round to the time on load
  const next = prev === null ? deg : prev + ((((deg - prev) % 360) + 540) % 360) - 180;
  turned[name] = next;
  root.style.setProperty(`--${name}`, `${next}deg`);
}
function setHands(now) {
  turn("hr", ((now.getHours() % 12) + now.getMinutes() / 60) * 30);
  turn("mn", now.getMinutes() * 6);
}
// Point at the target (or tap it) and the hands swing round to 4:20, and the dot grid scrolls
// "somewhere" across, until you move away (or tap again, or tap elsewhere). The seconds hand keeps going.
const face = document.querySelector(".target");
let fourTwenty = false;
function showFourTwenty(on) {
  if (on === fourTwenty) return;
  fourTwenty = on;
  const grid = document.querySelector(".dots");
  if (on) { turn("hr", 4 * 30 + 10); turn("mn", 20 * 6); grid?.dispatchEvent(new CustomEvent("scroll-word", { detail: "somewhere" })); }
  else { setHands(new Date(Date.now() + shift)); grid?.dispatchEvent(new Event("stop-word")); }
}
// A click on the target (a double tap on touch screens, where one tap is 4:20) runs a time-lapse:
// the hands whirl through a whole twelve hours, the minute hand round twelve times to the hour
// hand's once, and settle back on now. The dot grid says what just happened.
const LAPSE = 2800; // ms; site.css times the whirl to match
let lapsing = false;
function timeLapse() {
  if (lapsing || still.matches) return;
  lapsing = true;
  fourTwenty = false;
  root.classList.add("is-lapsing");
  const now = new Date(Date.now() + shift);
  const lap = (name, deg, laps) => {
    turn(name, deg); // lands on now the short way...
    turned[name] += laps * 360; // ...then goes the long way, laps times round
    root.style.setProperty(`--${name}`, `${turned[name]}deg`);
  };
  lap("hr", ((now.getHours() % 12) + now.getMinutes() / 60) * 30, 1);
  lap("mn", now.getMinutes() * 6, 12);
  document.querySelector(".dots")?.dispatchEvent(new CustomEvent("scroll-word", { detail: "time flies" }));
  setTimeout(() => { root.classList.remove("is-lapsing"); lapsing = false; render(); }, LAPSE);
}

if (face) {
  let lastPointer = "";
  face.addEventListener("pointerdown", (e) => { lastPointer = e.pointerType; });
  face.addEventListener("click", () => { if (lastPointer === "mouse") timeLapse(); });
  face.addEventListener("dblclick", () => { if (lastPointer !== "mouse") timeLapse(); });
  face.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") showFourTwenty(true); });
  face.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") showFourTwenty(false); });
  face.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") showFourTwenty(!fourTwenty); });
  document.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" && !face.contains(e.target)) showFourTwenty(false);
  });
}

// The target cuts in at 900ms (site.css); the hands set off just after
setTimeout(() => { handsHeld = false; render(); }, still.matches ? 0 : 950);

// Scrubbing shifts every clock by `shift` ms; letting go eases it back to 0.
let shift = 0;
let scrubbing = false;
let easing = 0;

// What Jans is likely up to, in Auckland time: asleep at night, at work on weekday working hours,
// out enjoying the weekend on Saturday and Sunday days. A guess from the clock, not a status.
const WORK_FROM = 9;   // 09:00...
const WORK_UNTIL = 17; // ...to 17:00, Monday to Friday
function doing(a, night) {
  if (night) return "Asleep";
  const day = new Date(Date.UTC(a.y, a.mo - 1, a.d)).getUTCDay(); // 0 Sunday ... 6 Saturday
  if (day === 0 || day === 6) return "Enjoying the weekend";
  if (a.h >= WORK_FROM && a.h < WORK_UNTIL) return "At work";
  return "";
}

function render() {
  const now = new Date(Date.now() + shift);
  const a = auckland(now);
  const minute = a.h * 60 + a.m;
  const apart = gap(now, a);

  // Hands: the visitor's local time
  if (!handsHeld && !fourTwenty && !lapsing) setHands(now);
  root.style.setProperty("--day", (minute / DAY).toFixed(4));

  // The plate (site.css turns units into pixels for the screen size)
  const far = PLATE_BASE + (Math.abs(apart.offset) / 60) * PLATE_PER_HOUR;
  const hand = (((a.h % 12) + a.m / 60) * Math.PI) / 6;
  root.style.setProperty("--tx", (Math.sin(hand) * far).toFixed(2));
  root.style.setProperty("--ty", (-Math.cos(hand) * far).toFixed(2));

  const night = a.h >= NIGHT_FROM || a.h < NIGHT_UNTIL;
  root.toggleAttribute("data-night", night);

  if (handle) {
    handle.setAttribute("aria-valuenow", minute);
    handle.setAttribute("aria-valuetext", `${say(a.h, a.m)} in Auckland`);
  }
  if (box) {
    // Live time only: a scrubbed hour shouldn't show today's temperature
    const temp = temperature === null || shift ? "" : `, ${Math.round(temperature)}°C`;
    // The digits count since the last commit; while the day bar is dragged they're the dragged-to
    // Auckland time instead, and if the commit time never arrived they're the time now
    const counting = pushed > 0 && !shift;
    const counted = counting ? drawSince(Date.now()) : (drawTime(a.h, a.m), "");

    // Above the digits: what Jans is likely up to, on its own line, then where and when.
    // In New Zealand "auckland" already hangs under the target, so the place isn't said twice and
    // the temperature comes as the weather a Kiwi would call it. Elsewhere it's Auckland's time in
    // words (the digits are busy counting), or just the place when the digits show the time.
    const status = doing(a, night);
    const line = (text) => { // its own line; the smallest screens leave it out (site.css)
      const el = document.createElement("span");
      el.className = "time__s";
      el.textContent = text;
      return el;
    };
    const where = IN_NZ
      ? (temperature === null || shift ? "" : weatherFor(temperature))
      : (counting ? `${say(a.h, a.m)} in Auckland` : "Auckland, NZ") + temp;
    if (status && where) labelEl.replaceChildren(line(status), where);
    else labelEl.replaceChildren(status || where || "Kia ora");
    root.style.setProperty("--k-extra", status && where ? 1 : 0); // the extra line, so the layouts make room (site.css)

    // Under the digits: what they count, how far Auckland is from the visitor, and °F for those who
    // think in it. While the day bar is dragged, how far it has gone instead ("In 5hr", "2½hr ago")
    // and what time that is for visitors elsewhere, padded to the same number of lines so the clock
    // doesn't jump.
    const resting = [
      counted,
      inWords(apart),
      temperature === null || !fahrenheit ? "" : `${Math.round(temperature)}°C is ${Math.round(temperature * 9 / 5 + 32)}°F to you`,
    ].filter(Boolean);
    const dragged = away(shift) + (apart.offset !== 0 ? `, ${say(now.getHours(), now.getMinutes())} for you` : "");
    const lines = shift ? [dragged, ...Array(Math.max(0, resting.length - 1)).fill(" ")] : resting;
    diffEl.textContent = lines.join("\n");
    // Lines past the first, so the narrow layout can make room for them (site.css)
    root.style.setProperty("--diff-extra", Math.max(0, lines.length - 1));
    box.hidden = false;
  }
}

// Redraw exactly as each minute turns. Nothing ticks while the tab is hidden; it catches up
// straight away when the tab comes back.
let minuteTimer = 0;
function everyMinute() {
  clearTimeout(minuteTimer);
  if (document.hidden) return;
  render();
  if (box) checkWeather();
  minuteTimer = setTimeout(everyMinute, 60_000 - (Date.now() % 60_000) + 50);
}
everyMinute();
document.addEventListener("visibilitychange", everyMinute);

// ---------- The day bar as a slider ----------
function scrubToMinute(target) {
  cancelAnimationFrame(easing);
  scrubbing = true;
  root.classList.add("is-scrubbing");
  const a = auckland(new Date());
  shift = (Math.min(LAST, Math.max(0, target)) - (a.h * 60 + a.m)) * 60_000;
  render();
}

function scrubToPoint(y) {
  const r = bar.getBoundingClientRect();
  const frac = Math.min(1, Math.max(0, (y - r.top) / r.height));
  scrubToMinute(Math.round((frac * DAY) / DRAG_STEP) * DRAG_STEP);
}

function release() {
  if (!scrubbing) return;
  scrubbing = false;
  root.classList.remove("is-scrubbing");
  if (still.matches) { shift = 0; render(); return; }
  // The whole clock, hands and digits together, glides back to now: slow at both ends
  root.classList.add("is-easing");
  const from = shift;
  const start = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - start) / EASE_BACK);
    shift = from * (1 - (k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2));
    render();
    if (k < 1) easing = requestAnimationFrame(step);
    else root.classList.remove("is-easing");
  };
  easing = requestAnimationFrame(step);
}

if (handle) {
  let dragging = false;
  handle.addEventListener("pointerdown", (e) => {
    dragging = true;
    handle.setPointerCapture(e.pointerId);
    scrubToPoint(e.clientY);
  });
  handle.addEventListener("pointermove", (e) => { if (dragging) scrubToPoint(e.clientY); });
  // Fires on release and on cancel alike
  handle.addEventListener("lostpointercapture", () => { dragging = false; release(); });

  const KEYS = {
    ArrowUp: -KEY_STEP, ArrowLeft: -KEY_STEP, ArrowDown: KEY_STEP, ArrowRight: KEY_STEP,
    PageUp: -60, PageDown: 60,
  };
  handle.addEventListener("keydown", (e) => {
    const current = +handle.getAttribute("aria-valuenow");
    if (e.key in KEYS) scrubToMinute(current + KEYS[e.key]);
    else if (e.key === "Home") scrubToMinute(0);
    else if (e.key === "End") scrubToMinute(LAST);
    else if (e.key === "Escape") { release(); return; }
    else return;
    e.preventDefault();
  });
  handle.addEventListener("blur", release);
}

// Still here? The seconds hand has been going round the whole time you've been reading.

// Pointing at the digits scrolls Auckland's time across the dot grid: "it's 5:06pm here"
if (timeEl) {
  const grid = document.querySelector(".dots");
  timeEl.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse") return;
    const a = auckland(new Date(Date.now() + shift));
    grid?.dispatchEvent(new CustomEvent("scroll-word", { detail: `it's ${say(a.h, a.m)} here` }));
  });
  timeEl.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") grid?.dispatchEvent(new Event("stop-word")); });

  // Clicking (or tapping) the time spins its digits, and the dot grid draws Auckland's time as a
  // clock face: the rim, and the two hands from the middle
  timeEl.addEventListener("click", () => {
    if (!still.matches) draw?.spin();
    grid?.dispatchEvent(new CustomEvent("picture", { detail: { dots: clockFace(auckland(new Date(Date.now() + shift))), hold: 3200 } }));
    grid?.dispatchEvent(new Event("played"));
  });
}

// The 15 by 15 dot grid as a clock face at Auckland time `a`
function clockFace(a) {
  const SIZE = 15, mid = (SIZE - 1) / 2;
  const on = new Set();
  const dot = (x, y) => on.add(Math.round(y) * SIZE + Math.round(x));
  for (let i = 0; i < 360; i += 3) {
    const r = (i * Math.PI) / 180;
    dot(mid + 7 * Math.sin(r), mid - 7 * Math.cos(r));
  }
  const hand = (turns, length) => {
    const r = turns * 2 * Math.PI;
    for (let k = 0; k <= length; k += .25) dot(mid + k * Math.sin(r), mid - k * Math.cos(r));
  };
  hand(((a.h % 12) + a.m / 60) / 12, 3.6);
  hand(a.m / 60, 5.6);
  return Array.from({ length: SIZE * SIZE }, (_, i) => on.has(i));
}

// The city name hangs under the target; where a long headline reaches it, it steps aside
const vertEl = document.querySelector(".vert");
const headline = document.querySelector(".line");
if (vertEl && headline && "ResizeObserver" in window) {
  const clear = () => {
    vertEl.classList.remove("is-crowded");
    const a = vertEl.getBoundingClientRect(), b = headline.getBoundingClientRect();
    const words = [...headline.querySelectorAll(".l")].some((el) => {
      const r = document.createRange(); r.selectNodeContents(el);
      return [...r.getClientRects()].some((c) => c.right > a.left && c.left < a.right && c.bottom > a.top && c.top < a.bottom);
    });
    vertEl.classList.toggle("is-crowded", words && b.width > 0);
  };
  new ResizeObserver(clear).observe(headline);
  new MutationObserver(clear).observe(headline, { childList: true, subtree: true, characterData: true });
  addEventListener("resize", clear);
}
