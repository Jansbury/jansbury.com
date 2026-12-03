// The dot grid is a small display, 15 by 15. At rest every dot is the same size. Hover it (or tap on
// touch screens) and it draws a picture: the dots stay where they are, the ones the picture needs
// swell and the rest fade to a faint grid, in a wave out from the middle, so one picture morphs into
// the next. The first time it says "Hi"; each time after, the next picture.
//
// Other parts of the page draw on it too, by sending it events:
//   "scroll-word" / "stop-word"   a word scrolls across like a shop sign (clock.js)
//   "picture"                     shows the 225 dots in detail.dots for detail.hold ms (clock.js)
//   "rain"                        a few seconds of falling dots (main.js, for the dev tools keys)
//   "hint" / "unhint"             the next picture, by itself (hints.js)
// and it sends "played" whenever someone plays with it, so hints.js leaves it alone for a while.
//
// And it listens to the keyboard: type, and each letter comes up big; stop, and the whole word
// scrolls past. A few words get an answer.
import { glyph } from "/glyphs.js";

const dots = document.querySelector(".dots");
const SIZE = 15;
const calm = matchMedia("(prefers-reduced-motion: reduce)");

if (dots) {
  const all = Array.from({ length: SIZE * SIZE }, (_, i) => {
    const b = document.createElement("b");
    // How far from the middle, for the wave
    b.style.setProperty("--d", Math.hypot((i % SIZE) - (SIZE - 1) / 2, Math.floor(i / SIZE) - (SIZE - 1) / 2).toFixed(2));
    return b;
  });
  dots.replaceChildren(...all);

  const draw = (rows) => [...rows.replace(/\s/g, "")].map((c) => c === "#");

  // The waveform: eight bars a dot apart, mirrored about the middle row, as an audio editor draws a
  // track. Each number is how many dots a bar reaches above (and below) the middle.
  //   ........#......
  //   ....#...#......
  //   ....#...#.#....
  //   ....#.#.#.#....
  //   ..#.#.#.#.#....
  //   ..#.#.#.#.#.#..
  //   #.#.#.#.#.#.#.#
  //   #.#.#.#.#.#.#.#   While it's showing it plays: the bars bounce about these heights like a
  //   #.#.#.#.#.#.#.#   level meter. Visitors who prefer less motion get it still.
  //   ..#.#.#.#.#.#..
  //   ..#.#.#.#.#....
  //   ....#.#.#.#....
  //   ....#...#.#....
  //   ....#...#......
  //   ........#......
  const BARS = [1, 3, 6, 4, 7, 5, 2, 1];
  const mid = (SIZE - 1) / 2;
  const wave = (heights) => all.map((_, i) => {
    const x = i % SIZE, y = Math.floor(i / SIZE);
    return x % 2 === 0 && Math.abs(y - mid) <= heights[x / 2];
  });
  const WAVE = wave(BARS);
  const BEAT = 150; // ms between the meter's steps

  // Faces, the heart, the kiwi and the cup move a little too: a few frames each, looped while the
  // picture shows, each frame held for its own time in ms. Still for visitors who prefer less motion.
  const loop = (...frames) => ({ frames });
  const EYES_OPEN = `
      ...............
      ...............
      ...............
      ....##...##....
      ....##...##....`;
  const EYES_SHUT = `
      ...............
      ...............
      ...............
      ...............
      ....##...##....`;
  const EYES_WINK = `
      ...............
      ...............
      ...............
      ....##...###...
      ....##..#...#..`;
  const MOUTH = `
      ...............
      ...............
      .#...........#.
      ..#.........#..
      ...##.....##...
      .....#####.....
      ...............
      ...............
      ...............
      ...............`;
  const HEART = draw(`
      ...............
      ...............
      ...###...###...
      ..#####.#####..
      .#############.
      .#############.
      .#############.
      ..###########..
      ...#########...
      ....#######....
      .....#####.....
      ......###......
      .......#.......
      ...............
      ...............`);
  const HEART_IN = draw(`
      ...............
      ...............
      ...............
      ....##...##....
      ...####.####...
      ..###########..
      ..###########..
      ...#########...
      ....#######....
      .....#####.....
      ......###......
      .......#.......
      ...............
      ...............
      ...............`);
  const KIWI = draw(`
      ...............
      ...............
      ...............
      ...............
      ..###..######..
      ..############.
      ..##.##########
      .#...##########
      .#...##########
      #.....########.
      #......######..
      ........#..#...
      ........#..#...
      .......######..
      ...............`);
  const KIWI_PECK = draw(`
      ...............
      ...............
      ...............
      ...............
      .......######..
      ..###.########.
      ..#############
      ..##.##########
      .#...##########
      .#....########.
      #......######..
      #.......#..#...
      ........#..#...
      .......######..
      ...............`);
  const CUP = `
      ...............
      ..#########....
      ..#########.##.
      ..#########..#.
      ..#########..#.
      ..#########.##.
      ...#######.....
      ....#####......
      .#############.
      ...............`;
  const STEAM_UP = `
      ...............
      ......#..#.....
      .....#..#......
      ......#..#.....
      .....#..#......`;
  const STEAM_DOWN = `
      ...............
      .....#..#......
      ......#..#.....
      .....#..#......
      ......#..#.....`;

  const KIWI_LOOP = loop([KIWI, 900], [KIWI_PECK, 220], [KIWI, 380], [KIWI_PECK, 220]);

  const PICTURES = [
    draw(`
      ...............
      ...............
      ...............
      ...............
      ...#...#..###..
      ...#...#...#...
      ...#...#...#...
      ...#####...#...
      ...#...#...#...
      ...#...#...#...
      ...#...#..###..
      ...............
      ...............
      ...............
      ...............`), // Hi
    loop([draw(EYES_OPEN + MOUTH), 1800], [draw(EYES_SHUT + MOUTH), 140]), // a smile, blinking
    loop([HEART, 160], [HEART_IN, 140], [HEART, 160], [HEART_IN, 640]), // a heart, beating: ba-dum
    WAVE, // a waveform, for the music (above)
    loop([draw(EYES_OPEN + MOUTH), 700], [draw(EYES_WINK + MOUTH), 1500]), // a wink: one eye closes in a happy arc
    KIWI_LOOP, // a kiwi, pecking at the ground, as they forage at night
    loop([draw(STEAM_UP + CUP), 420], [draw(STEAM_DOWN + CUP), 420]), // a flat white, steaming: what most of this site was built on
  ];
  let next = 0;

  // One thing draws at a time: anything new stops whatever was running
  let timer = 0;   // the running effect's interval or timeout
  let effect = ""; // its class on the grid, if it has one
  function stop() {
    clearInterval(timer);
    clearTimeout(timer);
    if (effect) dots.classList.remove(effect);
    effect = "";
  }

  function spell(picture) {
    all.forEach((b, i) => b.classList.toggle("on", !!picture[i]));
    dots.classList.add("is-spelling");
  }
  // ---------- Pictures for the links in the blurb ----------
  // Point at a link (or tab to it) and the grid draws what's behind it
  const EYE = loop([draw(`
      ...............
      ...............
      ...............
      ...............
      .....#####.....
      ...##.....##...
      ..#...###...#..
      .#...#####...#.
      ..#...###...#..
      ...##.....##...
      .....#####.....
      ...............
      ...............
      ...............
      ...............`), 1600], [draw(`
      ...............
      ...............
      ...............
      ...............
      ...............
      ...............
      ...............
      .#...........#.
      ..##.......##..
      ....#######....
      ...............
      ...............
      ...............
      ...............
      ...............`), 130]); // Gladeye: an eye, blinking
  // HyperCinema: a strip of film running past, sprocket holes and frames moving one dot a step.
  // The holes repeat every 3 dots and the frames every 5, so 15 steps bring it back to the start.
  const film = (shift) => all.map((_, i) => {
    const x = (i % SIZE) + shift, y = Math.floor(i / SIZE);
    if (y === 2 || y === 4 || y === 10 || y === 12) return true;
    if (y === 3 || y === 11) return x % 3 !== 1;
    return y >= 5 && y <= 9 && x % 5 === 0;
  });
  const FILM = loop(...Array.from({ length: 15 }, (_, k) => [film(k), 110]));
  // ChatGuard: a speech bubble, someone typing
  const bubble = (typed) => all.map((_, i) => {
    const x = i % SIZE, y = Math.floor(i / SIZE);
    if ((y === 2 || y === 9) && x >= 1 && x <= 13) return true; // top and bottom
    if (y >= 3 && y <= 8 && (x === 0 || x === 14)) return true; // sides
    if ((y === 10 && (x === 2 || x === 3)) || (y === 11 && x === 1)) return true; // the tail
    const dot = [3, 7, 11].findIndex((left) => x === left || x === left + 1);
    return (y === 5 || y === 6) && dot >= 0 && dot < typed;
  });
  const CHAT = loop([bubble(0), 300], [bubble(1), 300], [bubble(2), 300], [bubble(3), 900]);
  // KickGuard: a screen with a play button, for streams
  const PLAY = draw(`
      ...............
      ...............
      .#############.
      .#...........#.
      .#....#......#.
      .#....##.....#.
      .#....###....#.
      .#....####...#.
      .#....###....#.
      .#....##.....#.
      .#....#......#.
      .#...........#.
      .#############.
      .....#####.....
      ...............`);

  // Pictures other parts of the page can ask for by name, with a "show" event or data-dots
  const NAMED = { kiwi: KIWI_LOOP, wave: WAVE, eye: EYE, film: FILM, chat: CHAT, play: PLAY };
  // A page can give the grid a picture to rest on instead of the plain grid (404.html: the kiwi)
  const home = NAMED[dots.dataset.picture] ?? null;

  function settle() {
    stop();
    if (home) display(home);
    else dots.classList.remove("is-spelling");
  }
  function display(picture) {
    stop();
    if (picture.frames) { run(picture.frames); return; }
    spell(picture);
    if (picture === WAVE) play();
  }
  function show() {
    display(PICTURES[next]);
    next = (next + 1) % PICTURES.length;
  }
  dots.addEventListener("show", (e) => { if (NAMED[e.detail]) display(NAMED[e.detail]); });
  // A looped picture: the first frame at once, then on round, each for its own time
  function run(frames) {
    spell(frames[0][0]);
    if (calm.matches) return;
    effect = "is-playing";
    dots.classList.add(effect);
    let at = 0;
    const step = () => {
      timer = setTimeout(() => {
        at = (at + 1) % frames.length;
        spell(frames[at][0]);
        step();
      }, frames[at][1]);
    };
    step();
  }
  // Each step every bar jumps to somewhere between a third and all of its height, a little taller
  // now and then, so the shape of the track stays but it moves
  function play() {
    if (calm.matches) return;
    effect = "is-playing";
    dots.classList.add(effect);
    timer = setInterval(() => {
      spell(wave(BARS.map((h) => Math.min(mid, Math.round(h * (.35 + Math.random() * .8))))));
    }, BEAT);
  }
  const played = () => dots.dispatchEvent(new Event("played"));

  // Steps through `frames` (each a list of 225 dots) every `ms`, quickly, without the wave
  function animate(frames, ms, then = settle) {
    stop();
    effect = "is-stepping";
    dots.classList.add(effect);
    let at = 0;
    spell(frames[at]);
    timer = setInterval(() => {
      if (++at >= frames.length) { then(); return; }
      spell(frames[at]);
    }, ms);
  }

  // ---------- Words ----------
  // A word as columns of 7 dots, a blank column after each letter. Characters the font hasn't got
  // yet come out as a space.
  const BLANK = glyph(" ");
  const columns = (word) => [...word].flatMap((ch) => {
    const g = glyph(ch) ?? BLANK;
    return [...Array(5).keys()].map((x) => [...Array(7).keys()].map((y) => g[y * 5 + x])).concat([Array(7).fill(false)]);
  });
  const STEP = 85; // ms per column
  function scrollWord(word) {
    const cols = columns(word);
    const top = Math.floor((SIZE - 7) / 2);
    // Starts just off the right edge and runs until the last column has gone off the left
    const frames = [];
    for (let at = -SIZE; at <= cols.length; at++) {
      frames.push(all.map((_, i) => {
        const x = i % SIZE, y = Math.floor(i / SIZE) - top;
        return y >= 0 && y < 7 && !!cols[at + x]?.[y];
      }));
    }
    animate(frames, STEP);
    effect = "is-scrolling";
    dots.classList.replace("is-stepping", effect);
  }
  function stopScroll() {
    if (effect === "is-scrolling") settle();
  }
  dots.addEventListener("scroll-word", (e) => scrollWord(e.detail));
  dots.addEventListener("stop-word", stopScroll);

  // One character, twice the size: 10 by 14 dots, in the middle of the grid
  function big(ch) {
    const g = glyph(ch);
    if (!g) return null;
    return all.map((_, i) => {
      const x = (i % SIZE) - 2, y = Math.floor(i / SIZE);
      return x >= 0 && x < 10 && y < 14 && g[Math.floor(y / 2) * 5 + Math.floor(x / 2)];
    });
  }

  // ---------- A picture sent by another part of the page ----------
  dots.addEventListener("picture", (e) => {
    stop();
    spell(e.detail.dots);
    timer = setTimeout(settle, e.detail.hold ?? 2400);
  });

  // ---------- Rain ----------
  // Every column drops dots from the top at its own speed, each with a short tail, then the grid
  // lights up whole for a moment and lets go. Visitors who prefer less motion get only that last
  // moment.
  const RAIN_STEP = 55;   // ms per frame
  const RAIN_FRAMES = 26; // about 1.4s
  const TAIL = 3;
  function rain() {
    const full = Array(SIZE * SIZE).fill(true);
    if (calm.matches) { animate([full, full, full, full, full, full], 90); return; }
    const drops = Array.from({ length: SIZE }, () => ({ y: -Math.random() * SIZE, speed: .45 + Math.random() * .75 }));
    const frames = [];
    for (let f = 0; f < RAIN_FRAMES; f++) {
      frames.push(all.map((_, i) => {
        const d = drops[i % SIZE], y = Math.floor(i / SIZE);
        return y <= d.y && y > d.y - TAIL;
      }));
      for (const d of drops) {
        d.y += d.speed;
        if (d.y - TAIL > SIZE) { d.y = -Math.random() * 4; d.speed = .45 + Math.random() * .75; }
      }
    }
    frames.push(full, full, full);
    animate(frames, RAIN_STEP);
  }
  dots.addEventListener("rain", rain);

  // ---------- Typing ----------
  // Letters and numbers typed anywhere on the page (not into a field, and not with a shortcut key
  // held) come up one at a time, big. A pause, and if there was more than one, the whole word
  // scrolls past. A few words get an answer instead.
  const PAUSE = 1100; // ms after the last key
  const MAX = 24;     // characters kept
  const ANSWERS = {
    hi: "hello",
    hello: "hi there",
    jans: "that's me",
    kia: "ora",
    "kia ora": "kia ora",
    help: "try the clock",
    matrix: "follow the dots",
  };
  let typed = "";
  let pause = 0;
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (e.target.closest?.("input, textarea, select, [contenteditable]")) return;
    const ch = e.key.length === 1 ? e.key : "";
    if (!ch || !(ch === " " || glyph(ch))) return;
    if (ch === " ") {
      // A space carries on a word, rather than scrolling the page; on a button or link it still
      // presses it
      if (!typed || e.target.closest?.("button, a, [role=slider]")) return;
      e.preventDefault();
    }
    typed = (typed + ch).slice(-MAX);
    played();
    const letter = big(ch);
    if (letter) { stop(); spell(letter); }
    clearTimeout(pause);
    pause = setTimeout(() => {
      const word = typed.trim().toLowerCase();
      typed = "";
      const answer = ANSWERS[word];
      if (answer) scrollWord(answer);
      else if (word.length > 1) scrollWord(word);
      else settle();
    }, PAUSE);
  });

  // ---------- Pointer ----------
  // Now and then the grid draws its next picture by itself (hints.js)
  dots.addEventListener("hint", show);
  dots.addEventListener("unhint", settle);
  dots.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") show(); });
  dots.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") settle(); });
  // Touch: each tap draws the next picture; tapping elsewhere lets it rest
  dots.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") show(); });
  document.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" && !dots.contains(e.target) && !effect) settle();
  });

  // Links marked data-dots="name" draw that picture while pointed at or focused
  document.querySelectorAll("[data-dots]").forEach((el) => {
    const picture = NAMED[el.dataset.dots];
    if (!picture) return;
    const on = () => { display(picture); played(); };
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") on(); });
    el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") settle(); });
    el.addEventListener("focus", on);
    el.addEventListener("blur", settle);
  });

  if (home) display(home);
}
