// Boot, input and the frame loop for Lantern Tide. The ?shot= modes stage
// honest mid-game moments (same state the player reaches) so the entry's
// screenshots are real renders of this code, taken headlessly.

import { W, H, WATER_Y, SPOTS, SPECIES, speciesById } from "./world.js";
import {
  createGame, update, beginCharge, releaseCast, pressAction, chooseSpot,
  sellCreel, buyOrEquip, toast, creelValue,
} from "./fishing.js";
import { drawScene, hitTest } from "./render.js";
import { sfx, setMuted, isMuted } from "./audio.js";

const canvas = document.getElementById("lake");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 20261213);
const G = createGame(seed);
const particles = [];
const input = { hold: false, lean: 0 };
const keys = new Set();
let mouse = { x: W / 2, y: H / 2 };

function splash(x, y, n, color = "#eaf6ff", power = 1) {
  for (let i = 0; i < n; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 190 * power,
      vy: -(60 + Math.random() * 190) * power,
      r: 1.6 + Math.random() * 3.2,
      life: 0.55 + Math.random() * 0.5,
      color,
    });
  }
}

function handleEvents(events) {
  for (const e of events) {
    if (e.type === "cast") sfx.cast();
    else if (e.type === "plop") { sfx.plop(); splash(e.x, e.y, 16); }
    else if (e.type === "nibble") { sfx.nibble(); splash(e.x, e.y, 4, "#d8ecf4", 0.5); }
    else if (e.type === "bite") { sfx.bite(); splash(e.x, e.y, 30, "#ffffff", 1.25); }
    else if (e.type === "hook") { sfx.hook(e.perfect); splash(e.x, e.y, 24); }
    else if (e.type === "reelClick") sfx.reelClick();
    else if (e.type === "splash") { sfx.splash(e.big); splash(e.x, e.y, e.big ? 30 : 16); }
    else if (e.type === "snap") { sfx.snap(); splash(e.x, e.y, 20); }
    else if (e.type === "escape") { sfx.escape(); splash(e.x, e.y, 18); }
    else if (e.type === "caught") { sfx.caught(e.trophy); splash(e.x, e.y, 42, "#ffe9b0", 1.3); }
  }
}

function canvasPos(event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - box.left) / box.width * W,
    y: (event.clientY - box.top) / box.height * H,
  };
}

function togglePanel(id) {
  G.panel = G.panel === id ? null : id;
  sfx.ui();
}

canvas.addEventListener("pointermove", (event) => {
  mouse = canvasPos(event);
  if ((G.mode === "aim" || G.mode === "charging") && !G.panel) {
    G.aimX = Math.min(1210, Math.max(370, mouse.x));
    // drifting the ring into another spot's water re-labels the spot
    let best = 0, bestDist = Infinity;
    SPOTS.forEach((s, i) => {
      const d = Math.abs(s.x - G.aimX);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    G.spotIdx = best;
  }
});

canvas.addEventListener("pointerdown", (event) => {
  mouse = canvasPos(event);
  const hit = hitTest(mouse.x, mouse.y);
  if (hit) {
    if (hit.id === "spot") { chooseSpot(G, hit.data); sfx.ui(); }
    else if (hit.id === "panel") togglePanel(hit.data);
    else if (hit.id === "sell") {
      const got = sellCreel(G);
      if (got) { sfx.coin(); toast(G, `Sold the creel for ${got} coins.`); }
      else sfx.denied();
    } else if (hit.id === "buy") {
      const result = buyOrEquip(G, hit.data.kind, hit.data.idx);
      if (result.ok) { sfx.buy(); toast(G, result.bought ? `${result.item.name} is yours.` : `${result.item.name} equipped.`); }
      else { sfx.denied(); toast(G, `Not enough coins for ${result.item.name} yet.`); }
    }
    return;
  }
  if (G.panel) return;
  input.hold = true;
  const events = [];
  if (G.mode === "bite" || G.mode === "caught") pressAction(G, events);
  else beginCharge(G);
  handleEvents(events);
});

window.addEventListener("pointerup", () => {
  if (!input.hold) return;
  input.hold = false;
  const events = [];
  if (G.mode === "charging") releaseCast(G, events);
  handleEvents(events);
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (event.repeat) return;
  keys.add(key);
  if (key === "1" || key === "2" || key === "3") { chooseSpot(G, Number(key) - 1); sfx.ui(); }
  else if (key === "l") togglePanel("log");
  else if (key === "b") togglePanel("shop");
  else if (key === "?" || key === "h") togglePanel("help");
  else if (key === "m") { setMuted(!isMuted()); toast(G, isMuted() ? "Sound off." : "Sound on."); }
  else if (key === "escape") G.panel = null;
  else if (key === " " || key === "enter") {
    event.preventDefault();
    if (G.panel) return;
    input.hold = true;
    const events = [];
    if (G.mode === "bite" || G.mode === "caught") pressAction(G, events);
    else beginCharge(G);
    handleEvents(events);
  }
});

window.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key);
  if (key === " " || key === "enter") {
    input.hold = false;
    const events = [];
    if (G.mode === "charging") releaseCast(G, events);
    handleEvents(events);
  }
});

// ---- staged screenshot moments: real game state, set up deterministically --
function stockCreelAndLog() {
  const picks = [
    ["perch", 0.92, 34, 31], ["bluegill", 0.41, 19, 8], ["trout", 1.35, 36, 27],
    ["bass", 2.6, 47, 58], ["carp", 1.9, 44, 24],
  ];
  for (const [id, kg, cm, value] of picks) {
    const species = speciesById(id);
    const size = { kg, cm, value, trophy: kg > 2.4, sizeT: 0.72 };
    G.creel.push({ species, size, quality: "Solid hook" });
    G.log[id] = { count: 2 + (id.length % 3), bestKg: kg };
  }
  G.catches = 14;
  G.bestKg = 2.6;
  G.coins = 96;
}

function stageShot(kind) {
  stockCreelAndLog();
  G.bannerT = 0;
  if (kind === "cover") {
    // golden hour, a dusk bass running hard against a bent rod
    G.phaseIdx = 1;
    G.spotIdx = 1;
    G.mode = "reeling";
    const species = speciesById("bass");
    G.fish = { species, size: { kg: 3.4, cm: 54, value: 74, trophy: true, sizeT: 0.9 },
      x: 806, y: WATER_Y + 96, dir: 1 };
    G.bobber = { x: 772, y: WATER_Y + 58, landX: 770, accuracy: 0.95 };
    G.reel = { dist: 0.55, tension: 0.74, stamina: 0.42, fight: 1.9,
      pullDir: 1, pullT: 1.4, surging: true, slackT: 0, clickT: 0 };
    G.hookQuality = "PERFECT HOOK";
    splash(806, WATER_Y + 52, 34);
    splash(770, WATER_Y + 48, 16);
  } else if (kind === "bite") {
    G.phaseIdx = 2;
    G.spotIdx = 2;
    G.mode = "bite";
    const species = speciesById("koi");
    G.fish = { species, size: { kg: 2.8, cm: 56, value: 118, trophy: false, sizeT: 0.8 },
      x: 1036, y: WATER_Y + 108, dir: -1 };
    G.bobber = { x: 1040, y: WATER_Y + 118, landX: 1040, accuracy: 0.97 };
    G.biteWindow = 0.8;
    G.biteT = 0.52;
    splash(1040, WATER_Y + 112, 26, "#ffffff", 1.2);
  } else if (kind === "catch") {
    G.phaseIdx = 2;
    G.spotIdx = 1;
    G.mode = "caught";
    const species = speciesById("pike");
    G.lastCatch = { species, size: { kg: 4.7, cm: 84, value: 96, trophy: true, sizeT: 0.93 },
      quality: "PERFECT HOOK" };
    G.creel.push(G.lastCatch);
    G.log.pike = { count: 1, bestKg: 4.7 };
    G.catches = 15;
    G.bestKg = 4.7;
    splash(430, WATER_Y + 20, 30, "#ffe9b0", 1.2);
  } else if (kind === "night") {
    G.phaseIdx = 3;
    G.spotIdx = 2;
    G.mode = "aim";
    G.aimX = SPOTS[2].x;
    G.panel = "log";
    G.log.catfish = { count: 2, bestKg: 5.1 };
    G.log.eel = { count: 1, bestKg: 1.8 };
    G.catches = 19;
    G.bestKg = 5.1;
    G.coins = 148;
  }
  // a few ambient shadows so the water is alive in stills too
  G.shadows = [
    { x: 560, y: WATER_Y + 150, dir: 1, len: 96, speed: 0 },
    { x: 920, y: WATER_Y + 210, dir: -1, len: 124, speed: 0 },
    { x: 700, y: WATER_Y + 250, dir: 1, len: 70, speed: 0 },
  ];
  void creelValue;
  void SPECIES;
}

const shot = params.get("shot");
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  input.lean = (keys.has("a") || keys.has("arrowleft") ? -1 : 0)
    + (keys.has("d") || keys.has("arrowright") ? 1 : 0);
  if (!shot) handleEvents(update(G, dt, input));
  else G.time += dt; // staged stills keep water, lanterns and fish breathing
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 520 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  drawScene(ctx, G, particles);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
