/* Run with Node + Playwright. The application itself has no dependencies. */
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const base = process.env.GAME_URL || "http://127.0.0.1:8765/doctoral-flap/";
(async () => {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {}),
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1100 },
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto(base);
  assert(await page.locator("#start-panel").isVisible());
  await page.evaluate(() => document.fonts.ready);
  assert.equal(
    await page.evaluate(
      () =>
        [...document.images].every(
          (img) => img.complete && img.naturalWidth > 0,
        ) && [...document.fonts].every((font) => font.status === "loaded"),
    ),
    true,
    "All illustrations and the three local typefaces should load",
  );
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  await page.screenshot({
    path: path.join(__dirname, "desktop.png"),
    fullPage: true,
  });
  await page.click("#start-keyboard");
  await page.evaluate(async () => {
    const { Renderer } = await import("./renderer.js");
    const { Game } = await import("./game.js");
    const { CONFIG } = await import("./config.js");
    const { OBSTACLES, BONUSES } = await import("./obstacles.js");
    const { objects, rewards, printObstacle } = await import("./prints.js");
    const scene = new Renderer(
      document.createElement("canvas"),
      new Game(() => {}),
    );
    await Promise.all(
      [
        scene.sky,
        scene.campus,
        scene.courtyard,
        scene.sprite,
        scene.reactions,
        scene.objects,
        scene.rewards,
      ].map((img) => img.decode()),
    );
    for (const [sheet, names, definitions, count] of [
      [scene.objects, objects, OBSTACLES, 24],
      [scene.rewards, rewards, BONUSES, 8],
    ]) {
      const prints = definitions.map((def) => def.print);
      if (
        sheet.naturalHeight !== (sheet.naturalWidth / 4) * (count / 4) ||
        names.length !== count ||
        prints.length !== count ||
        new Set(prints).size !== count ||
        !prints.every((name) => names.includes(name))
      )
        throw new Error(
          "Every obstacle and bonus needs a distinct square on " + sheet.src,
        );
    }
    const draw = scene.ctx.drawImage.bind(scene.ctx);
    // Sample a complete cycle of the three campus layers. Canvas silently
    // crops out-of-range source rectangles if an atlas is replaced.
    const prints = new Set();
    scene.ctx.drawImage = (image, ...args) => {
      if (image === scene.campus || image === scene.courtyard) {
        const [x, y, w, h] = args;
        if (
          x < 0 ||
          y < 0 ||
          w <= 0 ||
          h <= 0 ||
          x + w > image.naturalWidth ||
          y + h > image.naturalHeight
        )
          throw new Error("Clipped campus photograph on " + image.src);
        prints.add(image.src + args.slice(0, 4).join(","));
      }
      draw(image, ...args);
    };
    scene.width = 1100;
    for (const distance of [0, 3600, 7200, 10880]) scene.background(distance);
    if (prints.size !== 12)
      throw new Error(
        "Expected three university buildings and nine campus details",
      );
    // At either end of a moving gate's travel the photograph must stay legible.
    const { initialGap, minimumGap, gateTravel, worldHeight } = CONFIG;
    let printed;
    scene.ctx.drawImage = (...args) => {
      printed = args[7];
      draw(...args);
    };
    for (const gap of [initialGap, minimumGap]) {
      for (
        let base = gap / 2 + 35;
        base <= worldHeight - gap / 2 - 50;
        base += 2
      ) {
        for (const offset of [-gateTravel, gateTravel]) {
          printed = 0;
          printObstacle(scene, {
            x: 0,
            w: 115,
            def: OBSTACLES[0],
            base,
            center: base + offset,
            gap,
            moving: true,
          });
          if (printed < 45)
            throw new Error("Obstacle cutout shrank below 45 units at " + base);
        }
      }
    }
    if (
      scene.sprite.src !==
      document.querySelector(".illustration img:last-child").src
    )
      throw new Error("The player illustration should match the cover");
    // Measure the on-screen print, including the scale on the Canvas context.
    scene.scale = scene.dpr = 1;
    scene.width = 225;
    scene.game.resize(scene.width);
    let portraitWidth;
    scene.ctx.drawImage = (image, ...args) => {
      if (image === scene.sprite) {
        const transform = scene.ctx.getTransform();
        portraitWidth = Math.hypot(transform.a, transform.b) * args[2];
      }
      draw(image, ...args);
    };
    scene.draw("PLAYING", 0.42, 0);
    const player = scene.game.player;
    if (
      !(portraitWidth >= 143 && portraitWidth / 2 < player.x && player.r === 18)
    )
      throw new Error(
        "Keep the larger portrait in view without changing collisions",
      );
  });
  console.log(
    "PASS portrait, 12 campus cutouts, 24 obstacle prints, 8 bonus prints and moving gate layout",
  );
  await page.click("#begin");
  await page.waitForTimeout(100);
  await page.keyboard.down("Space");
  await page.waitForTimeout(200);
  await page.keyboard.up("Space");
  await page.keyboard.press("Escape");
  assert(await page.locator("#pause-panel").isVisible());
  await page.keyboard.press("Escape");
  assert(await page.locator("#pause").isVisible());
  await page.click("#pause");
  await page.click("#pause-settings");
  await page.selectOption("#music-enabled", "false");
  await page.selectOption("#effects-enabled", "false");
  await page.locator("#sensitivity").fill("1.75");
  await page.locator("#sensitivity").dispatchEvent("input");
  await page.click("#settings-close");
  await page.click("#resume");
  await page.waitForSelector("#over-panel:not([hidden])", { timeout: 18000 });
  await page.click("#restart");
  await page.waitForTimeout(100);
  assert(await page.locator("#overlay").isHidden());
  assert.match(await page.textContent("#chapter"), /10 s kvar/);
  await page.click("#pause");
  await page.click("#pause-home");
  await page.reload();
  await page.click("#start-settings");
  assert.equal(await page.locator("#sensitivity").inputValue(), "1.75");
  assert.equal(await page.locator("#music-enabled").inputValue(), "false");
  assert.equal(await page.locator("#effects-enabled").inputValue(), "false");
  assert.equal(await page.locator("#control-mode").inputValue(), "keyboard");
  await page.screenshot({
    path: path.join(__dirname, "settings.png"),
    fullPage: true,
  });
  console.log(
    "PASS keyboard, pause/resume, missed gate, restart, settings persistence, audio toggles, desktop layout",
  );
  // Deterministic physics tests use the same production modules, without test hooks in the app.
  await page.evaluate(async () => {
    const { Game } = await import("./game.js");
    for (const width of [250, 1100, 1700]) {
      for (const start of [0, 1]) {
        const game = new Game();
        game.resize(width);
        const transitions = [];
        let last = "warmup";
        let input = start;
        let changed = 0;
        let rotated = false;
        for (let frame = 0; frame < 60 * 38 && game.alive; frame++) {
          if (last !== game.stage) {
            last = game.stage;
            changed = game.time;
            transitions.push(last);
            if (transitions.length === 1 && Math.abs(changed - 10) > 0.02)
              throw Error("The ten-second warmup changed duration");
          }
          if (last === "mixed") break;
          if (game.time > 12.8 && !rotated) {
            const distance = () => game.obstacles[0].x - game.player.x;
            const before = distance();
            game.resize(width === 250 ? 1700 : 250);
            if (Math.abs(before - distance()) > 0.01)
              throw Error("Gate jumped on resize");
            rotated = true;
          }
          // Wait half a second before following each cue.
          if (last !== "warmup" && game.time - changed > 0.5)
            input = last === "high" ? 0.85 : 0;
          game.update(1 / 60, input);
        }
        if (
          transitions.join() !== "high,low,high,low,high,low,mixed" ||
          game.passed !== 6
        )
          throw Error("Inconsistent opening at width " + width);
        game.reset();
        for (let frame = 0; frame < 60 * 15 && game.alive; frame++)
          game.update(1 / 60, 0.42);
        if (game.alive || Math.abs(game.time - 13) > 0.02)
          throw Error("Level flight should miss the first high gate at 13 s");
      }
    }
  });
  console.log(
    "PASS safe warmup, timed crossings, input changes and mid-flight rotation",
  );
  const physics = await page.evaluate(async () => {
    const random = Math.random;
    let seed = 8462;
    Math.random = () =>
      (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const { Game, circleRect } = await import("./game.js");
    const { OBSTACLES } = await import("./obstacles.js");
    const events = [];
    const game = new Game((t, d) => events.push([t, d]));
    const initial = game.player.y;
    for (let i = 0; i < 120; i++) game.movePlayer(1 / 60, 0.42);
    const hover = Math.abs(game.player.y - initial) < 0.001;
    game.movePlayer(0.1, 1);
    const rises = game.player.vy < 0;
    game.reset();
    game.movePlayer(0.1, 0);
    const falls = game.player.vy > 0;
    game.reset();
    game.obstacles = [
      {
        x: game.player.x,
        w: 100,
        base: 120,
        center: 120,
        gap: 50,
        phase: 0,
        moving: false,
        passed: false,
        def: OBSTACLES[0],
      },
    ];
    game.update(0.01, 0.42);
    const collision = !game.alive;
    game.reset();
    game.flow = 2;
    game.obstacles = [
      {
        x: game.player.x,
        w: 100,
        base: 120,
        center: 120,
        gap: 50,
        phase: 0,
        moving: false,
        passed: false,
        def: OBSTACLES[0],
      },
    ];
    game.update(0.01, 0.42);
    const shield = game.alive;
    game.reset();
    game.bonuses = [
      {
        x: game.player.x,
        y: game.player.y,
        collected: false,
        def: { title: "Kaffe", effect: "points", sound: "coffee" },
      },
    ];
    game.update(0.01, 0.42);
    const bonus = game.score === 3;
    game.reset();
    game.addScore(99);
    game.addScore(1);
    for (let i = 0; i < 130; i++) game.update(1 / 60, 0.42);
    const revision =
      game.score === 93 && events.some((e) => e[0] === "revision");
    game.reset();
    const seen = new Set();
    for (let i = 0; i < 150; i++) {
      game.time = i;
      seen.add(game.definition().id);
    }
    const varied = seen.size;
    game.reset();
    let survived = true;
    for (let i = 0; i < 60 * 180; i++) {
      let target = 255;
      const next = game.obstacles.find((o) => o.x + o.w > game.player.x - 18);
      if (next) target = next.center;
      const level = Math.max(
        0,
        Math.min(
          1,
          0.42 + (game.player.y - target) * 0.013 + game.player.vy * 0.01,
        ),
      );
      game.update(1 / 60, game.reversed ? Math.max(0, 0.84 - level) : level);
      if (game.won) break;
      if (!game.alive) {
        survived = false;
        break;
      }
    }
    Math.random = random;
    return {
      hover,
      rises,
      falls,
      collision,
      shield,
      bonus,
      revision,
      varied,
      survived,
      won: game.won,
      defended: game.defended,
      passed: game.passed,
      score: game.score,
      rect: circleRect(0, 0, 5, { x: 3, y: 0, w: 5, h: 5 }),
    };
  });
  for (const key of [
    "hover",
    "rises",
    "falls",
    "collision",
    "shield",
    "bonus",
    "revision",
    "survived",
    "rect",
  ])
    assert(physics[key], JSON.stringify(physics));
  assert(physics.varied >= 20);
  assert(
    physics.passed >= 25 &&
      physics.won &&
      physics.defended === 3 &&
      physics.score === 100,
    JSON.stringify(physics),
  );
  console.log(
    "PASS production physics, autopilot through defence, score, bonuses, difficulty, revision joke:",
    JSON.stringify(physics),
  );
  // Permission failure, without asking for access to the host's real microphones.
  await page.addInitScript(() => {
    window.__calls = 0;
    navigator.mediaDevices.getUserMedia = async () => {
      window.__calls++;
      throw new DOMException("Denied", "NotAllowedError");
    };
  });
  await page.goto(base);
  assert.equal(await page.evaluate(() => window.__calls), 0);
  await page.click("#start-mic");
  await page.waitForSelector("#ready-panel:not([hidden])");
  assert.match(
    await page.locator("#announcement").textContent(),
    /Ingen mikrofon/,
  );
  assert.match(await page.locator("#mode-label").textContent(), /TANGENTBORD/);
  console.log(
    "PASS no automatic permission request; denied permission falls back",
  );
  // Two controllable inputs, generated entirely in Web Audio, with hardware lifecycle instrumentation.
  const micContext = await browser.newContext({
    viewport: { width: 1280, height: 1000 },
  });
  await micContext.addInitScript(() => {
    window.__inputs = [
      { kind: "audioinput", deviceId: "mic-a", label: "Testmikrofon A" },
      { kind: "audioinput", deviceId: "mic-b", label: "Testmikrofon B" },
    ];
    window.__streams = [];
    window.__volume = 0.001;
    window.__connections = [];
    window.__requests = [];
    const original = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (node, ...args) {
      window.__connections.push([this.constructor.name, node.constructor.name]);
      return original.call(this, node, ...args);
    };
    navigator.mediaDevices.enumerateDevices = async () => window.__inputs;
    navigator.mediaDevices.getUserMedia = async (options) => {
      window.__requests.push(options);
      const id = options.audio.deviceId?.exact || "mic-a";
      if (!window.__inputs.some((d) => d.deviceId === id))
        throw new DOMException("Missing", "NotFoundError");
      const ac = new AudioContext(),
        osc = ac.createOscillator(),
        gain = ac.createGain(),
        dest = ac.createMediaStreamDestination();
      osc.frequency.value = 330;
      gain.gain.value = window.__volume;
      osc.connect(gain);
      gain.connect(dest);
      osc.start();
      await ac.resume();
      const track = dest.stream.getAudioTracks()[0];
      Object.defineProperty(track, "label", {
        value: id === "mic-a" ? "Testmikrofon A" : "Testmikrofon B",
      });
      track.getSettings = () => ({ deviceId: id });
      window.__streams.push({ stream: dest.stream, ac, gain });
      return dest.stream;
    };
    window.__setVolume = (v) => {
      window.__volume = v;
      for (const s of window.__streams) s.gain.gain.value = v;
    };
  });
  const mp = await micContext.newPage();
  mp.on("pageerror", (e) => errors.push(e.message));
  await mp.goto(base);
  await mp.selectOption("#start-microphone", "mic-b");
  await mp.locator("#start-sensitivity").fill("1.5");
  assert.equal(await mp.evaluate(() => window.__requests.length), 0);
  await mp.reload();
  await mp.waitForSelector('#start-microphone option[value="mic-b"]', {
    state: "attached",
  });
  assert.equal(await mp.inputValue("#start-microphone"), "mic-b");
  assert.equal(await mp.inputValue("#start-sensitivity"), "1.5");
  await mp.click("#preview-mic");
  await mp.waitForSelector("#voice-status:not([hidden])");
  assert.equal(
    await mp.evaluate(() => window.__requests[0].audio.deviceId.exact),
    "mic-b",
  );
  await mp.evaluate(() => window.__setVolume(0.03));
  const meter = mp.locator(".flight-meter");
  await mp.waitForFunction(
    () => Number(document.querySelector(".flight-meter").ariaValueNow) > 31,
  );
  await mp.locator("#start-sensitivity").fill("0.5");
  await mp.waitForFunction(
    () => Number(document.querySelector(".flight-meter").ariaValueNow) < 16,
  );
  assert.equal(await mp.inputValue("#sensitivity"), "0.5");
  await mp.locator("#start-sensitivity").fill("1");
  await mp.selectOption("#start-microphone", "mic-a");
  await mp.waitForFunction(
    () => !document.querySelector("#start-mic").disabled,
  );
  assert.equal(
    await mp.evaluate(() => window.__streams[0].stream.active),
    false,
  );
  assert.equal(await mp.inputValue("#microphone"), "mic-a");
  await mp.click("#start-mic");
  await mp.waitForSelector("#calibration-panel:not([hidden])");
  assert.equal(await mp.evaluate(() => window.__requests.length), 2);
  console.log(
    "PASS start menu, device persistence, sensitivity response, preview and stream reuse",
  );
  for (const volume of [0.001, 0.045, 0.16]) {
    await mp.evaluate((v) => window.__setVolume(v), volume);
    await mp.click("#calibration-next");
    await mp.waitForFunction(
      () =>
        document.querySelector("#calibration-panel").hidden ||
        !document.querySelector("#calibration-next").disabled,
    );
  }
  assert(await mp.locator("#ready-panel").isVisible());
  await mp.evaluate(() => window.__setVolume(0.001));
  await mp.click("#begin");
  assert.match(await mp.textContent("#chapter"), /Uppvärmning/);
  const track = await meter.boundingBox();
  assert(track.width > 700 && track.height >= 20);
  assert(track.y + track.height <= (await mp.locator("#game").boundingBox()).y);
  // Follow the displayed instructions through the real analyser and game loop.
  for (const round of [1, 2, 3]) {
    for (const [cue, volume] of [
      ["Prata högt", 0.16],
      ["Var tyst", 0.001],
    ]) {
      await mp.getByText(`${cue} · ${round}/3`).waitFor({ timeout: 15000 });
      await mp.evaluate((v) => window.__setVolume(v), volume);
      if (round === 1) {
        await mp.waitForTimeout(2400);
        const level = Number(await meter.getAttribute("aria-valuenow"));
        assert(volume > 0.1 ? level > 70 : level < 15);
        await mp.screenshot({
          path: path.join(__dirname, volume > 0.1 ? "high.png" : "low.png"),
        });
      }
    }
  }
  await mp.getByText(/Fri flygning/).waitFor({ timeout: 7000 });
  await mp.click("#pause");
  assert.match(await mp.textContent("#score"), /12 %/);
  console.log(
    "PASS ten-second warmup, three loud/quiet pairs through Web Audio and free flight",
  );
  await mp.click("#pause-settings");
  await mp.selectOption("#microphone", "mic-b");
  await mp.waitForFunction(
    () => document.querySelector("#test-mic").disabled === false,
  );
  assert.match(
    await mp.locator("#settings-panel .active-mic").textContent(),
    /Testmikrofon B/,
  );
  assert.equal(
    await mp.evaluate(
      () => window.__streams[1].stream.getAudioTracks()[0].readyState,
    ),
    "ended",
  );
  await mp.evaluate(() => window.__setVolume(0.2));
  await mp.waitForTimeout(250);
  assert(
    (await mp
      .locator("#test-meter")
      .evaluate((el) => parseFloat(el.style.width))) > 30,
  );
  await mp.evaluate(() => {
    window.__inputs.push({
      kind: "audioinput",
      deviceId: "mic-c",
      label: "Ny USB-mikrofon",
    });
    navigator.mediaDevices.dispatchEvent(new Event("devicechange"));
  });
  await mp.waitForSelector('#microphone option[value="mic-c"]', {
    state: "attached",
  });
  await mp.evaluate(() => {
    window.__inputs = window.__inputs.filter((d) => d.deviceId !== "mic-b");
    navigator.mediaDevices.dispatchEvent(new Event("devicechange"));
  });
  await mp.waitForFunction(
    () => document.querySelector("#control-mode").value === "keyboard",
  );
  const connections = await mp.evaluate(() => window.__connections);
  assert(
    !connections.some(
      ([from, to]) =>
        [
          "MediaStreamAudioSourceNode",
          "AnalyserNode",
          "BiquadFilterNode",
        ].includes(from) && to === "AudioDestinationNode",
    ),
  );
  assert.equal(
    await mp.evaluate(
      () => window.__streams[2].stream.getAudioTracks()[0].readyState,
    ),
    "ended",
  );
  await mp.click("#settings-close");
  await mp.click("#pause-home");
  console.log(
    "PASS calibration, live meter, multiple input selection, old-stream cleanup, hotplug/disconnect, no microphone-to-speaker connection",
  );
  // Independently inspect actual gain buses; switches must silence audio, not just change labels.
  const buses = await mp.evaluate(async () => {
    const { Settings } = await import("./settings.js");
    const { AudioEngine } = await import("./audio.js");
    const settings = new Settings(),
      engine = new AudioEngine(settings);
    await engine.unlock();
    settings.set("musicEnabled", false);
    settings.set("effectsEnabled", false);
    await new Promise((r) => setTimeout(r, 700));
    const muted =
      engine.music.gain.value < 0.0001 && engine.effects.gain.value < 0.0001;
    settings.set("musicEnabled", true);
    settings.set("effectsEnabled", true);
    await new Promise((r) => setTimeout(r, 700));
    const audible =
      engine.music.gain.value > 0 && engine.effects.gain.value > 0;
    engine.scene("calibration");
    await new Promise((r) => setTimeout(r, 700));
    const calibrationSilent =
      engine.music.gain.value < 0.0001 && engine.effects.gain.value < 0.0001;
    await engine.dispose();
    return { muted, audible, calibrationSilent, state: engine.context.state };
  });

  assert(buses.muted && buses.audible && buses.calibrationSilent);
  console.log("PASS separate audio gain buses and calibration mute");
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const mobile = await mobileContext.newPage();
  mobile.on("pageerror", (e) => errors.push(e.message));
  await mobile.goto(base);
  await mobile.screenshot({
    path: path.join(__dirname, "mobile.png"),
    fullPage: true,
  });
  assert.equal(
    await mobile.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  await mobile.tap("#start-keyboard");
  await mobile.setViewportSize({ width: 320, height: 640 });
  const ready = await mobile.locator("#ready-panel").boundingBox();
  const stage = await mobile.locator("#stage").boundingBox();
  assert(
    ready.y - stage.y >= stage.height * 0.34,
    "Leave room above the instructions to see the practice flight",
  );
  await mobile.setViewportSize({ width: 390, height: 844 });
  await mobile.tap("#begin");
  await mobile.waitForTimeout(100);
  const box = await mobile.locator("#game").boundingBox();
  const client = await mobileContext.newCDPSession(mobile);
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
  });
  await mobile.waitForTimeout(300);
  assert.equal(
    await mobile.locator(".flight-meter").getAttribute("aria-valuenow"),
    "85",
  );
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await mobile.waitForTimeout(100);
  assert.equal(
    await mobile.locator(".flight-meter").getAttribute("aria-valuenow"),
    "0",
  );
  await mobile.screenshot({
    path: path.join(__dirname, "mobile-game.png"),
    fullPage: true,
  });
  await mobile.tap("#pause");
  await mobile.tap("#pause-settings");
  await mobile.screenshot({
    path: path.join(__dirname, "mobile-settings.png"),
    fullPage: true,
  });
  assert.equal(
    await mobile.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  await mobile.locator("#control-mode").scrollIntoViewIfNeeded();
  assert(await mobile.locator("#control-mode").isVisible());
  console.log("PASS mobile layout, touch hold/release, scrollable settings");
  assert.deepEqual(errors, []);
  console.log(
    "PASS no JavaScript console errors; all assets served from subdirectory",
  );
  const cancelContext = await browser.newContext();
  await cancelContext.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      new Promise((resolve) => {
        const context = new AudioContext();
        window.__lateStream = context.createMediaStreamDestination().stream;
        window.__releasePermission = () => resolve(window.__lateStream);
      });
  });
  const cancelPage = await cancelContext.newPage();
  for (const fromSettings of [false, true]) {
    await cancelPage.goto(base);
    if (fromSettings) {
      await cancelPage.click("#start-settings");
      await cancelPage.click("#test-mic");
    } else await cancelPage.click("#start-mic");
    await cancelPage.waitForFunction(() => !!window.__releasePermission);
    await cancelPage.click(
      fromSettings ? "#settings-close" : "#permission-cancel",
    );
    await cancelPage.evaluate(() => window.__releasePermission());
    await cancelPage.waitForFunction(
      () => window.__lateStream.getAudioTracks()[0].readyState === "ended",
    );
    assert(
      await cancelPage
        .locator(fromSettings ? "#start-panel" : "#ready-panel")
        .isVisible(),
    );
  }
  console.log(
    "PASS late permission responses cleanly stop after cancellation or closing settings",
  );
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
