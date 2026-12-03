// For anyone who opens the browser's dev tools.
const clock = `⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⣠⡤⠶⠖⠒⠒⠒⠒⠲⠶⢤⣄⡀
⠀⠀⠀⠀⠀⠀⣀⡴⠚⠉⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠉⠓⢦⣀
⠀⠀⠀⠀⣠⠞⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠳⣄
⠀⠀⢀⡼⠁⠀⠀⠀⠀⠀⣀⡤⠖⠚⠉⠉⠉⠉⠓⠲⢤⣀⠀⠀⠀⠀⠀⠈⢧⡀
⠀⢀⡞⠀⠀⠀⠀⠀⣠⠞⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠳⣄⠀⠀⠀⠀⠀⢳⡀
⠀⡾⠀⠀⠀⠀⠀⡼⠁⠀⣴⣄⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⢧⠀⠀⠀⠀⠀⢷
⢸⠇⠀⠀⠀⠀⣸⠁⠀⠀⠈⠻⣿⣦⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⣇⠀⠀⠀⠀⠸⡇
⢸⠀⠀⠀⠀⠀⡇⠀⠀⠀⠀⠀⠈⠙⢿⣷⣄⠀⠀⠀⠀⠀⠀⠀⠀⢸⠀⠀⠀⠀⠀⡇
⢸⠀⠀⠀⠀⠀⡇⠀⠀⠀⠀⠀⠀⠀⢀⡏⠙⠿⣦⣄⡀⠀⠀⠀⠀⢸⠀⠀⠀⠀⠀⡇
⢸⡆⠀⠀⠀⠀⢹⡀⠀⠀⠀⠀⠀⠀⡼⠀⠀⠀⠀⠉⠻⢶⣤⣀⢀⡏⠀⠀⠀⠀⢰⡇
⠀⢷⠀⠀⠀⠀⠀⢳⡀⠀⠀⠀⠀⣰⠃⠀⠀⠀⠀⠀⠀⠀⠈⢙⡿⣦⡄⠀⠀⠀⡾
⠀⠈⢧⠀⠀⠀⠀⠀⠙⢦⡀⠀⢠⠇⠀⠀⠀⠀⠀⠀⠀⢀⡴⠋⠀⠀⠀⠀⠀⡼⠁
⠀⠀⠈⢳⡀⠀⠀⠀⠀⠀⠉⢳⣾⣦⣀⣀⣀⣀⡤⠴⠚⠉⠀⠀⠀⠀⠀⢀⡞⠁
⠀⠀⠀⠀⠙⢦⡀⠀⠀⠀⠀⠀⠉⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⡴⠋
⠀⠀⠀⠀⠀⠀⠉⠳⢤⣀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⡤⠞⠉
⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠙⠓⠶⠦⠤⠤⠤⠤⠴⠶⠚⠋⠁`;
console.log(`%c${clock}`, "font: 12px/1.1 ui-monospace, Menlo, monospace; color: #da5328;");
console.log("%cSo, what are you looking at?", "font: 600 22px/1.4 Georgia, serif; font-style: italic;");
console.log("%cThe clock up there is the one on the page, drawn in Braille dots. Everything here is hand-made: plain HTML, CSS and a few small scripts, no framework.", "font: 13px/1.6 system-ui, sans-serif;");
console.log("%cA few things to try: click the time. Type something, anywhere. Say hi. Or type jans.help() here.", "font: 13px/1.6 system-ui, sans-serif;");

// A few controls for anyone already in here: jans.say("hello"), jans.draw(...), jans.palette("sky"),
// jans.run(). They talk to the rest of the page the same way the page talks to itself, by events.
const dotsEl = document.querySelector(".dots");
const noDots = "There's no dot grid on this page. Try the home page.";
const jans = {
  help() {
    console.log([
      'jans.say("kia ora")       scrolls words across the dots',
      'jans.draw(rows)           draws 15 rows of 15, "#" for a dot, "." for none',
      'jans.palette("sky")       changes the colours; jans.palette() lists them',
      "jans.run()                prints the page, as a print run",
    ].join("\n"));
    return "Have fun.";
  },
  say(text = "hi") {
    if (!dotsEl) return noDots;
    dotsEl.dispatchEvent(new CustomEvent("scroll-word", { detail: String(text).toLowerCase() }));
    dotsEl.dispatchEvent(new Event("played"));
    return `Saying "${text}".`;
  },
  draw(...rows) {
    if (!dotsEl) return noDots;
    const cells = rows.join("").replace(/\s/g, "");
    if (cells.length !== 225 || /[^#.]/.test(cells)) return "That needs 15 rows of 15, made of # and . only.";
    dotsEl.dispatchEvent(new CustomEvent("picture", { detail: { dots: [...cells].map((c) => c === "#"), hold: 5000 } }));
    dotsEl.dispatchEvent(new Event("played"));
    return "Drawn. It stays for five seconds.";
  },
  palette(name) {
    const ask = { name: String(name ?? "").toLowerCase(), names: [], done: false }; // palette.js fills it in
    document.dispatchEvent(new CustomEvent("set-palette", { detail: ask }));
    if (ask.done) return `Now printing in ${ask.name}.`;
    return `Pick one of: ${ask.names.join(", ")}.`;
  },
  run() {
    print();
    return "Off to the press.";
  },
};
globalThis.jans = jans;

// The keys that open the dev tools, view the source or save the page get a reply instead, and dots
// rain down the grid (eggs.js). It's a joke, not a lock: the browser's menus still open all of them.
const grid = document.querySelector(".dots");
const REPLIES = {
  tools: "Nice try. The hood's already open, and everything's right here.",
  source: "View source? There's a clock at the very top of the HTML, and a map at the very bottom.",
  save: "No need to save it. It'll be right here tomorrow.",
};
function reply(kind) {
  console.log(`%c${REPLIES[kind]}`, "font: italic 15px/1.5 Georgia, serif;");
  grid?.dispatchEvent(new Event("rain"));
}
addEventListener("keydown", (e) => {
  const mod = e.metaKey || e.ctrlKey;
  let kind = "";
  if (e.key === "F12") kind = "tools";
  else if (mod && (e.shiftKey || e.altKey) && ["KeyI", "KeyJ", "KeyC"].includes(e.code)) kind = "tools";
  else if (mod && !e.shiftKey && e.code === "KeyU") kind = "source";
  else if (mod && !e.shiftKey && e.code === "KeyS") kind = "save";
  if (!kind) return;
  e.preventDefault();
  reply(kind);
});

// Oh, still going? That's all of it. Thanks for reading this far.
