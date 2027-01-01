// Exercise production simulation modules directly, then the live DOM in Chromium.
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require("playwright");

async function flightTests() {
  const { Game } = await import("../doctoral-flap/game.js");
  const { SPECIALS, VOICE_GATES, DEFENCE, FOOTNOTE, CHAPTERS } = await import(
    "../doctoral-flap/story.js"
  );
  const { BONUSES } = await import("../doctoral-flap/obstacles.js");
  const original = Math.random;
  let seed = 6922;
  Math.random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const events = [];
  const game = new Game((name, data) =>
    events.push({ name, data, time: game.elapsed }),
  );
  for (const [i, c] of CHAPTERS.entries()) {
    game.score = c.from;
    assert.equal(game.chapter, i);
    game.score = Math.max(0, c.from - 1);
    assert.equal(game.chapter, Math.max(i - 1, 0));
  }
  game.reset("classic", true);
  assert.equal(game.stage, "high");
  assert.equal(game.elapsed, 0);
  for (let n = 0; n < 3; n++) game.pass({ error: 12, gap: 200 });
  assert.equal(game.flow, 7);
  assert.equal(game.streak, 0);
  game.pass({ error: 75, gap: 200 });
  assert.equal(game.score, 11);
  assert(events.some((e) => e.name === "near"));
  game.reset();
  game.collect(FOOTNOTE);
  game.hit();
  assert(game.alive && !game.footnote && game.grace > 0);
  game.grace = 0;
  game.hit();
  assert(!game.alive);
  game.reset();
  const speed = game.speed;
  game.collect(BONUSES[0]);
  assert(game.coffee && game.speed < speed && game.reaction.pose === 0);
  for (let n = 0; n < 430; n++) game.update(1 / 60, 0.42);
  assert.equal(game.speed, speed);
  game.reset();
  for (const s of SPECIALS) {
    game.reset("classic");
    game.specialDeck = [s];
    game.nextSpecial = 0;
    game.gate(game.player.x + 350, VOICE_GATES[0], 185, 210, 100);
    game.updateSpecial();
    assert.equal(game.effect, null);
    assert.equal(game.special.start, 2.4);
    game.time = 2.41;
    game.updateSpecial();
    assert.equal(game.effect, s.id);
    if (s.id === "reverse") {
      game.movePlayer(0.03, 0);
      assert(game.player.vy < 0);
    }
    if (s.id === "reviewer") assert.notEqual(game.next.base, 185);
    if (s.id === "giant") assert(game.protected);
    if (s.id === "knit") assert.equal(game.reaction.pose, 2);
    game.time = 7.41;
    game.updateSpecial();
    assert.equal(game.effect, null);
  }
  console.log(
    "PASS chapter boundaries, skip, perfect streak, near miss, footnote, coffee, six 5 s events with warning",
  );
  const { CONFIG } = await import("../doctoral-flap/config.js");
  for (const fps of [25, 60, 120]) {
    events.length = 0;
    game.reset("party");
    const advance = (seconds, level) => {
      for (let i = 0; i < fps * seconds; i++) game.update(1 / fps, level);
      assert.equal(game.elapsed, 0);
      assert.equal(game.remaining, 90);
      assert.equal(game.score, 0);
      assert.equal(game.distance, 0);
      assert.equal(game.obstacles.length, 0);
    };
    assert.equal(game.practiceCall, "high");
    advance(CONFIG.practiceCueSeconds, 1);
    assert.equal(game.intro.matched, "high");
    assert.equal(game.player.y, CONFIG.guidedHigh);
    assert.equal(game.practiceCall, "low");
    advance(CONFIG.practiceCueSeconds, 0);
    assert.equal(game.intro.matched, "low");
    assert.equal(game.player.y, CONFIG.guidedLow);
    assert.equal(game.practiceCall, null);
    for (const n of [3, 2, 1]) {
      assert.equal(game.countdown, n);
      advance(1, 1);
      if (n > 1) assert.equal(game.player.y, CONFIG.guidedLow);
    }
    assert.deepEqual(
      events.map((e) => e.data ?? e.name),
      [3, 2, 1, "continue"],
    );
    assert.equal(game.intro, null);
    game.update(1 / fps, 0);
    assert(game.elapsed > 0);
  }
  console.log(
    "PASS practice lift, descent, clock, initial countdown and launch",
  );
  for (const mode of ["classic", "voice", "party"])
    for (const fps of [25, 60, 120])
      for (const width of [250, 1100, 1700]) {
        events.length = 0;
        game.reset(mode);
        game.resize(width);
        const chapters = new Set();
        for (let i = 0; i < fps * 220 && game.alive && !game.won; i++) {
          const target = game.next?.center ?? 250;
          const level = Math.min(
            1,
            Math.max(
              0,
              0.42 + (game.player.y - target) * 0.013 + game.player.vy * 0.01,
            ),
          );
          game.update(
            1 / fps,
            game.party
              ? width === 250
                ? 0
                : width === 1100
                  ? 0.42
                  : 1
              : game.reversed
                ? Math.max(0, 0.84 - level)
                : level,
          );
          chapters.add(game.chapter);
        }
        assert(
          game.won && game.score === 100 && game.defended === 3,
          [mode, fps, width, game.time, game.score, game.finale].join(" "),
        );
        assert.deepEqual([...chapters], [0, 1, 2, 3, 4, 5]);
        const milestones = events.filter((e) =>
          ["celebration", "revision", "rework", "defence", "won"].includes(
            e.name,
          ),
        );
        assert.deepEqual(
          milestones.map((e) => e.name),
          ["celebration", "revision", "rework", "defence", "won"],
        );
        assert(milestones[1].time - milestones[0].time >= 2 - 1e-6);
        assert(milestones[2].time - milestones[1].time >= 5 - 1e-6);
        const roles = events
          .filter((e) => e.name === "obstacle")
          .map((e) => e.data.title);
        if (mode !== "classic")
          assert.deepEqual(
            roles.slice(0, 6),
            VOICE_GATES.map((v) => v.title),
          );
        assert.deepEqual(
          roles.slice(-3),
          DEFENCE.map((v) => v.title),
        );
        if (game.party) {
          assert(game.elapsed === 90 && game.misses > 0);
          const collisions = events.filter((e) => e.name === "setback");
          assert(collisions.length >= game.misses);
          const recovery = events.filter(
            (e) =>
              e.time > 0 &&
              ["setback", "countdown", "continue"].includes(e.name),
          );
          assert.equal(recovery.length, collisions.length * 5);
          for (let offset = 0; offset < recovery.length; offset += 5) {
            const sequence = recovery.slice(offset, offset + 5);
            assert.deepEqual(
              sequence.map((e) => e.data ?? e.name),
              ["setback", 3, 2, 1, "continue"],
            );
            assert(sequence.every((e) => e.time === sequence[0].time));
          }
        }
        const firstSet = events.filter((e) => e.name === "special").slice(0, 6);
        assert.equal(
          new Set(firstSet.map((e) => e.data.id)).size,
          firstSet.length,
        );
        game.update(1 / 30, 0);
        assert.equal(events.at(-1).name, "won");
      }
  Math.random = original;
  console.log(
    "PASS 27 complete flights on three widths and frame rates, voice order, 100/93/100, three questions, party duration",
  );
}
async function uiTests() {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {}),
  });
  try {
    const errors = [];
    for (const width of [1280, 375]) {
      const page = await browser.newPage({
        viewport: { width, height: width === 375 ? 794 : 900 },
      });
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      await page.addInitScript(() => {
        // Drive the real game loop with a deterministic animation clock.
        let now = 0,
          queue = [];
        window.requestAnimationFrame = (fn) => queue.push(fn);
        performance.now = () => now;
        window.advance = (ms) => {
          for (let left = ms; left > 0; left -= 40) {
            now += Math.min(left, 40);
            const current = queue;
            queue = [];
            for (const fn of current) fn(now);
          }
        };
        let seed = 441;
        Math.random = () =>
          (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
      });
      const base =
        process.env.GAME_URL || "http://127.0.0.1:8765/doctoral-flap/";
      await page.goto(base);
      await page.evaluate(() => document.fonts.ready);
      const tick = (ms) => page.evaluate((ms) => window.advance(ms), ms);
      const activeTime = (ms) =>
        page.evaluate((ms) => {
          let budget = ms + 120000;
          const sign = document.querySelector("#audience");
          while (ms > 0 && budget > 0) {
            const step = Math.min(ms, 40);
            if (!["ready", "impact"].includes(sign.dataset.call)) ms -= step;
            window.advance(step);
            budget -= step;
          }
          if (ms > 0) throw Error("Stuck in recovery");
        }, ms);
      const click = async (selector) => {
        assert(await page.isVisible(selector), selector + " must be visible");
        await page.evaluate((s) => document.querySelector(s).click(), selector);
      };
      const shot = async (label) => {
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          "Overflow " + label,
        );
        assert(
          await page.evaluate(
            () =>
              document
                .querySelector("#game")
                .getContext("2d")
                .getImageData(1, 1, 1, 1).data[3] > 0,
          ),
          "Empty canvas " + label,
        );
        await page.screenshot({
          path: path.join(__dirname, "story-" + width + "-" + label + ".png"),
        });
      };
      await tick(40);
      await click('[value="voice"]');
      assert(await page.isHidden("#fullscreen"));
      await click("#start-keyboard");
      await page.waitForSelector("#begin", { state: "visible", timeout: 3000 });
      await tick(40);
      await click("#begin");
      await tick(11120);
      assert.match(await page.textContent("#cue"), /ÖVERTYGA/);
      await shot("voice");
      await tick(2800);
      assert(await page.isVisible("#over-panel"));
      await shot("over");
      await click("#over-skip");
      await tick(80);
      assert.match(await page.textContent("#chapter"), /Flyg högt/);
      await click("#pause");
      await click("#pause-home");
      await click('[value="party"]');
      await click("#fullscreen");
      await page.waitForSelector("html.projecting", {
        state: "attached",
        timeout: 3000,
      });
      assert.equal(
        await page.evaluate(
          () => document.fullscreenElement === document.documentElement,
        ),
        true,
      );
      await click("#start-settings");
      await tick(40);
      assert(
        await page.locator("#settings-close").evaluate((button) => {
          const { x, y, width, height } = button.getBoundingClientRect();
          return button.contains(
            document.elementFromPoint(x + width / 2, y + height / 2),
          );
        }),
      );
      await click("#settings-close");
      await tick(40);
      if (width === 1280) {
        await page.evaluate(() => {
          navigator.mediaDevices.enumerateDevices = async () => [
            { kind: "audioinput", deviceId: "room", label: "Karonkasalen" },
          ];
          navigator.mediaDevices.getUserMedia = async () => {
            const ac = new AudioContext();
            window.room = ac.createMediaStreamDestination().stream;
            window.room.getAudioTracks()[0].getSettings = () => ({
              deviceId: "room",
            });
            return window.room;
          };
          window.roomLevel = 0;
          AnalyserNode.prototype.getFloatTimeDomainData = (samples) =>
            samples.fill(window.roomLevel);
        });
        await click("#start-mic");
        await page.waitForSelector("#calibration-next", { timeout: 3000 });
        for (const hint of [
          "Hela salen",
          "Prata tillsammans",
          "GRATTIS JOHANNA",
        ]) {
          assert(
            (await page.textContent("#calibration-instruction")).includes(hint),
          );
          if (hint === "GRATTIS JOHANNA") await shot("calibration");
          await page.evaluate(
            (value) => (window.roomLevel = value),
            hint === "Hela salen"
              ? 0
              : hint === "Prata tillsammans"
                ? 0.04
                : 0.14,
          );
          await click("#calibration-next");
          await tick(2600);
        }
        assert.match(await page.textContent("#mode-label"), /RÖST/);
      } else await click("#start-keyboard");
      await tick(40);
      assert(await page.isHidden("#ready-skip"));
      assert(await page.isVisible("#party-guide"));
      await shot("ready");
      await click("#begin");
      const sign = () => page.textContent("#audience-word");
      await tick(200);
      assert.equal(await sign(), "ROPA!");
      assert(await page.isVisible("#practice"));
      await shot("practice-shout");
      if (width === 375) await page.keyboard.down("Space");
      await tick(2000);
      assert(await page.isVisible("#practice.matched"));
      await shot("practice-high");
      await click("#pause");
      await tick(4000);
      assert(await page.isHidden("#practice"));
      await click("#resume");
      assert.equal(await sign(), "ROPA!");
      await tick(1800);
      assert.equal(await sign(), "TYST!");
      if (width === 375) await page.keyboard.up("Space");
      else await page.evaluate(() => (window.roomLevel = 0));
      await shot("practice-quiet");
      await tick(2400);
      assert(await page.isVisible("#practice.matched"));
      await shot("practice-low");
      await tick(1600);
      assert(await page.isHidden("#practice"));
      assert.match(await page.textContent("#count-label"), /Vi startar om/);
      for (const n of [3, 2, 1]) {
        assert(await page.isVisible("#countdown"));
        assert.equal(await page.textContent("#count"), String(n));
        assert.equal(await page.textContent("#party-clock"), "90 s");
        assert.match(await page.textContent("#cue"), /ROPA!/);
        if (n === 3) await shot("launch");
        if (n === 2) {
          await click("#pause");
          await tick(4000);
          await click("#resume");
          assert.equal(await page.textContent("#count"), "2");
        }
        await tick(1000);
      }
      assert(await page.isHidden("#countdown"));
      assert.equal(await page.textContent("#party-clock"), "90 s");
      await tick(2000);
      assert.equal(await sign(), "ROPA!");
      await tick(2400);
      assert.equal(await sign(), "TYST!");
      await tick(3600);
      assert.equal(await sign(), "PRATA!");
      await tick(3800);
      assert.equal(await sign(), "ROPA!");
      const size = await page
        .locator("#audience-word")
        .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      assert(size >= (width === 1280 ? 85 : 40));
      assert.equal(
        await page.evaluate(
          () => document.querySelector("#stage").getBoundingClientRect().bottom,
        ),
        width === 1280 ? 900 : 794,
      );
      await shot("loud");
      await tick(1600);
      assert.deepEqual(errors, []);
      assert.equal(await sign(), "OJ!");
      await shot("impact");
      const stopped = await page.textContent("#party-clock");
      await tick(1600);
      assert.match(await page.textContent("#count-label"), /Vi fortsätter om/);
      for (const n of [3, 2, 1]) {
        assert(await page.isVisible("#countdown"));
        assert.equal(await page.textContent("#count"), String(n));
        assert.equal(await page.textContent("#party-clock"), stopped);
        if (n === 3) {
          await shot("three");
          await click("#pause");
          assert(await page.isHidden("#countdown"));
          await tick(2000);
          await click("#resume");
          assert.equal(await page.textContent("#count"), "3");
        }
        await tick(1000);
      }
      assert(await page.isHidden("#countdown"));
      assert.equal(await sign(), "TYST!");
      await tick(400);
      await shot("quiet");
      await click("#fullscreen");
      await page.waitForSelector("html:not(.projecting)", {
        state: "attached",
        timeout: 3000,
      });
      await tick(40);
      await shot("window");
      await page.keyboard.press("f");
      await page.waitForSelector("html.projecting", {
        state: "attached",
        timeout: 3000,
      });
      await activeTime(25160);
      assert(await page.isVisible("#special"));
      await shot("warning");
      await click("#pause");
      await tick(1500);
      await click("#resume");
      await activeTime(3240);
      assert.match(await page.textContent("#party-clock"), /48 s/);
      await shot("event");
      await activeTime(23520);
      assert(await page.isVisible("#congrats"));
      await shot("confetti");
      await activeTime(3000);
      assert(await page.isVisible("#mail"));
      assert.match(await page.textContent("#score"), /93 %/);
      await shot("mail");
      await activeTime(10500);
      assert.match(await page.textContent("#cue"), /Opponent/);
      await shot("defence");
      await activeTime(10600);
      assert(await page.isHidden("#win-panel"));
      await activeTime(320);
      assert(await page.isVisible("#win-panel"));
      assert.match(await page.textContent("#win-result"), /90 sekunder/);
      await shot("win");
      if (width === 1280)
        assert.equal(await page.evaluate(() => window.room.active), false);
      await click(width === 375 ? "#yes" : "#of-course");
      assert(await page.isVisible("#postdoc-result"));
      await click("#win-home");
      await page.waitForSelector("html:not(.projecting)", {
        state: "attached",
        timeout: 3000,
      });
      assert(await page.isVisible("#start-panel"));
      assert.match(await page.textContent("#record"), /0 %/);
      await page.close();
      console.log(
        "PASS UI",
        width,
        "voice, restart without practice, passive party, pause, warning, finale and postdoc",
      );
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
flightTests()
  .then(uiTests)
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
