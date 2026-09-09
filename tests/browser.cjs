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
  await page.click("#begin");
  await page.waitForTimeout(100);
  await page.keyboard.down("Space");
  await page.waitForTimeout(200);
  await page.keyboard.up("Space");
  await page.keyboard.press("Escape");
  assert(await page.locator("#pause-panel").isVisible());
  await page.click("#pause-settings");
  await page.selectOption("#music-enabled", "false");
  await page.selectOption("#effects-enabled", "false");
  await page.locator("#sensitivity").fill("1.75");
  await page.locator("#sensitivity").dispatchEvent("input");
  await page.click("#settings-close");
  await page.click("#resume");
  await page.waitForSelector("#over-panel:not([hidden])", { timeout: 5000 });
  await page.click("#restart");
  await page.waitForTimeout(100);
  assert(await page.locator("#overlay").isHidden());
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
    "PASS keyboard, pause/resume, boundary collision, restart, settings persistence, audio toggles, desktop layout",
  );
  // Deterministic physics tests use the same production modules, without test hooks in the app.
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
      game.update(1 / 60, level);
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
  assert(physics.passed > 35);
  console.log(
    "PASS production physics, three-minute autopilot, score, bonuses, difficulty, revision joke:",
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
  await mp.click("#start-mic");
  await mp.waitForSelector("#calibration-panel:not([hidden])");
  for (const volume of [0.001, 0.045, 0.16]) {
    await mp.evaluate((v) => window.__setVolume(v), volume);
    await mp.click("#calibration-next");
    await mp.waitForTimeout(2800);
  }
  assert(await mp.locator("#ready-panel").isVisible());
  await mp.click("#ready-settings");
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
      () => window.__streams[0].stream.getAudioTracks()[0].readyState,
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
      () => window.__streams[1].stream.getAudioTracks()[0].readyState,
    ),
    "ended",
  );
  await mp.click("#settings-close");
  await mp.click("#begin");
  await mp.click("#pause");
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
    await mobile.locator(".mini-meter").getAttribute("aria-valuenow"),
    "85",
  );
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await mobile.waitForTimeout(100);
  assert.equal(
    await mobile.locator(".mini-meter").getAttribute("aria-valuenow"),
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
