// The fishing itself: aim, charge, cast, wait, read the bite, hook, and the
// reel fight where tension and the fish's runs decide. Rendering and sound
// subscribe to the events update() returns; this file never touches canvas.

import { PHASES, SPOTS, RODS, BAITS, LINES, pickSpecies, rollSize, WATER_Y } from "./world.js";

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DOCK = { x: 238, rodTipY: 300 };
export const GOAL_COINS = 300;

export function createGame(seed = 1) {
  return {
    rng: mulberry32(seed),
    time: 0,
    mode: "aim", // aim | charging | flying | waiting | bite | reeling | caught
    panel: null, // null | log | shop | help
    phaseIdx: 1,
    spotIdx: 1,
    aimX: SPOTS[1].x,
    coins: 25,
    creel: [],
    log: {},
    casts: 0,
    catches: 0,
    bestKg: 0,
    gear: { rod: 0, bait: 0, line: 0 },
    owned: { rod: [0], bait: [0], line: [0] },
    charge: 0,
    chargeDir: 1,
    bobber: null,
    fish: null, // { species, size, x, y, dir }
    waitT: 0,
    nibbleT: 0,
    biteT: 0,
    biteWindow: 0.85,
    hookQuality: "",
    reel: null,
    lastCatch: null,
    toast: null,
    banner: "Golden hour on Willowmere. Pick a spot, hold to charge, release to cast.",
    bannerT: 6,
    won: false,
    shadows: [],
  };
}

export function phase(G) { return PHASES[G.phaseIdx]; }
export function spot(G) { return SPOTS[G.spotIdx]; }
export function rod(G) { return RODS[G.gear.rod]; }
export function bait(G) { return BAITS[G.gear.bait]; }
export function line(G) { return LINES[G.gear.line]; }
export function creelValue(G) { return G.creel.reduce((s, c) => s + c.size.value, 0); }

function say(G, text, secs = 4) { G.banner = text; G.bannerT = secs; }
export function toast(G, text) { G.toast = { text, t: 2.6 }; }

export function chooseSpot(G, idx) {
  if (G.mode !== "aim" && G.mode !== "charging") return false;
  G.spotIdx = idx;
  G.aimX = SPOTS[idx].x;
  say(G, `${SPOTS[idx].name} — ${SPOTS[idx].blurb}`, 3.5);
  return true;
}

export function beginCharge(G) {
  if (G.mode !== "aim" || G.panel) return false;
  G.mode = "charging";
  G.charge = 0;
  G.chargeDir = 1;
  return true;
}

export function releaseCast(G, events) {
  if (G.mode !== "charging") return false;
  const ideal = Math.min(1, Math.max(0.08, (G.aimX - 320) / 820));
  const error = (G.charge - ideal) * 620 * (2 - rod(G).power);
  const landX = Math.min(1210, Math.max(360, G.aimX + error));
  const accuracy = Math.max(0, 1 - Math.abs(landX - G.aimX) / 260);
  G.bobber = {
    x: DOCK.x + 66, y: DOCK.rodTipY - 58, landX, t: 0,
    dur: 0.55 + Math.abs(landX - DOCK.x) / 1400, accuracy,
  };
  G.mode = "flying";
  G.casts++;
  events.push({ type: "cast" });
  return true;
}

function landBobber(G, events) {
  const b = G.bobber;
  b.x = b.landX;
  b.y = WATER_Y + 26 + (b.landX - 360) / 850 * 120;
  const nearSpot = Math.abs(b.landX - spot(G).x) < 190;
  const species = pickSpecies(G.rng, spot(G).id, phase(G).id, bait(G).id, bait(G).rare);
  G.fish = {
    species, size: rollSize(G.rng, species),
    x: b.landX + (G.rng() < 0.5 ? -260 : 260), y: b.y + 46, dir: 1,
  };
  G.fish.dir = G.fish.x < b.landX ? 1 : -1;
  const base = 3.4 + G.rng() * 3.6;
  G.waitT = base / (bait(G).bite * (0.65 + b.accuracy * 0.7) * (nearSpot ? 1.15 : 0.8));
  G.nibbleT = 0.9 + G.rng() * 1.4;
  G.mode = "waiting";
  events.push({ type: "plop", x: b.x, y: b.y, big: false });
  say(G, b.accuracy > 0.85 ? "Right in the ring. Now watch the bobber, not the sky."
    : b.accuracy > 0.5 ? "Close enough. Something down there noticed."
    : "Off the ring — the fish will take their time.", 3);
}

// The one button: hook during the bite, confirm the catch card, else nothing.
export function pressAction(G, events) {
  if (G.mode === "bite") {
    const frac = 1 - G.biteT / G.biteWindow;
    G.hookQuality = frac < 0.38 ? "PERFECT HOOK" : frac < 0.75 ? "Solid hook" : "Late hook";
    const fight = G.fish.species.fight * (0.7 + G.fish.size.sizeT * 0.8);
    G.reel = {
      dist: 0.82, tension: frac < 0.38 ? 0.3 : 0.48,
      stamina: 1, fight, pullDir: G.rng() < 0.5 ? -1 : 1,
      pullT: 1.1, surging: false, slackT: 0, clickT: 0,
    };
    if (frac < 0.38) G.reel.stamina = 0.78;
    G.mode = "reeling";
    events.push({ type: "hook", perfect: frac < 0.38, x: G.bobber.x, y: G.bobber.y });
    say(G, `${G.hookQuality}! Hold to reel. Lean A/D against its runs; ease off in the red.`, 4);
    return true;
  }
  if (G.mode === "caught") {
    G.mode = "aim";
    G.fish = null;
    G.bobber = null;
    G.reel = null;
    maybeAdvancePhase(G);
    return true;
  }
  return false;
}

function maybeAdvancePhase(G) {
  if (G.casts > 0 && G.casts % 4 === 0 && G.mode === "aim") {
    G.phaseIdx = (G.phaseIdx + 1) % PHASES.length;
    say(G, `The light changes: ${phase(G).name}. Different fish wake up now.`, 4.5);
  }
}

function loseFish(G, events, why) {
  events.push({ type: why === "snap" ? "snap" : "escape", x: G.bobber ? G.bobber.x : 700, y: WATER_Y + 40 });
  toast(G, why === "snap" ? "The line snapped!" : why === "slack" ? "Slack line — it shook free." : "It slipped the hook…");
  say(G, why === "snap" ? "Too much red for too long. Ease off while it runs."
    : why === "slack" ? "A loose line is an open door. Keep gentle pressure on."
    : "Gone. The ring is still there; so are you.", 3.5);
  G.mode = "aim";
  G.fish = null;
  G.bobber = null;
  G.reel = null;
  maybeAdvancePhase(G);
}

function landFish(G, events) {
  const caught = { species: G.fish.species, size: G.fish.size, quality: G.hookQuality };
  G.lastCatch = caught;
  G.creel.push(caught);
  G.catches++;
  G.bestKg = Math.max(G.bestKg, caught.size.kg);
  const entry = G.log[caught.species.id] || { count: 0, bestKg: 0 };
  entry.count++;
  entry.bestKg = Math.max(entry.bestKg, caught.size.kg);
  G.log[caught.species.id] = entry;
  G.mode = "caught";
  events.push({ type: "caught", trophy: caught.size.trophy, x: 430, y: WATER_Y - 30 });
  say(G, `${caught.species.name} in the creel. Press SPACE, then sell at the shop (B).`, 5);
  if (!G.won && G.coins + creelValue(G) >= GOAL_COINS) {
    G.won = true;
    toast(G, "Lantern fund reached — the pier lights are yours!");
  }
}

export function sellCreel(G) {
  const value = creelValue(G);
  if (!value) return 0;
  G.coins += value;
  G.creel = [];
  if (!G.won && G.coins >= GOAL_COINS) G.won = true;
  return value;
}

const SHELVES = { rod: RODS, bait: BAITS, line: LINES };
export function buyOrEquip(G, kind, idx) {
  const item = SHELVES[kind][idx];
  if (G.owned[kind].includes(idx)) {
    G.gear[kind] = idx;
    return { ok: true, equipped: true, item };
  }
  if (G.coins < item.price) return { ok: false, item };
  G.coins -= item.price;
  G.owned[kind].push(idx);
  G.gear[kind] = idx;
  return { ok: true, bought: true, item };
}

// input: { hold, lean } — hold is SPACE / mouse held; lean is -1, 0 or 1.
export function update(G, dt, input) {
  const events = [];
  G.time += dt;
  if (G.bannerT > 0) G.bannerT -= dt;
  if (G.toast) { G.toast.t -= dt; if (G.toast.t <= 0) G.toast = null; }

  // ambient shadows drifting under the surface, purely for life
  if (G.shadows.length < 5 && G.rng() < dt * 0.25) {
    G.shadows.push({ x: 380 + G.rng() * 820, y: WATER_Y + 70 + G.rng() * 170,
      dir: G.rng() < 0.5 ? -1 : 1, len: 46 + G.rng() * 70, speed: 14 + G.rng() * 22 });
  }
  for (const s of G.shadows) {
    s.x += s.dir * s.speed * dt;
    if (s.x < 330 || s.x > 1260) s.dir *= -1;
  }

  if (G.panel) return events;

  if (G.mode === "charging") {
    G.charge += G.chargeDir * dt * 1.15;
    if (G.charge >= 1) { G.charge = 1; G.chargeDir = -1; }
    if (G.charge <= 0) { G.charge = 0; G.chargeDir = 1; }
  } else if (G.mode === "flying") {
    const b = G.bobber;
    b.t += dt / b.dur;
    const t = Math.min(1, b.t);
    b.x = (DOCK.x + 66) + (b.landX - DOCK.x - 66) * t;
    const landY = WATER_Y + 26 + (b.landX - 360) / 850 * 120;
    b.y = (DOCK.rodTipY - 58) + (landY - DOCK.rodTipY + 58) * t - Math.sin(t * Math.PI) * 150;
    if (b.t >= 1) landBobber(G, events);
  } else if (G.mode === "waiting") {
    const b = G.bobber;
    const f = G.fish;
    // the chosen fish cruises in and circles the bait
    const targetX = b.x + Math.sin(G.time * 0.9) * 60;
    f.x += Math.sign(targetX - f.x) * Math.min(Math.abs(targetX - f.x), 55 * dt);
    f.dir = targetX >= f.x ? 1 : -1;
    f.y = b.y + 52 + Math.sin(G.time * 1.7) * 7;
    G.waitT -= dt;
    G.nibbleT -= dt;
    if (G.nibbleT <= 0 && G.waitT > 0.7) {
      G.nibbleT = 0.8 + G.rng() * 1.6;
      events.push({ type: "nibble", x: b.x, y: b.y });
    }
    if (G.waitT <= 0) {
      G.mode = "bite";
      G.biteWindow = Math.max(0.55, 0.95 - G.fish.species.rarity * 0.07);
      G.biteT = G.biteWindow;
      events.push({ type: "bite", x: b.x, y: b.y });
      say(G, "BITE! Strike now — SPACE or click!", 1.6);
    }
  } else if (G.mode === "bite") {
    G.biteT -= dt;
    G.fish.x = G.bobber.x + Math.sin(G.time * 22) * 8;
    if (G.biteT <= 0) loseFish(G, events, "missed");
  } else if (G.mode === "reeling") {
    const r = G.reel;
    const strength = rod(G).tension * line(G).strength;
    r.pullT -= dt;
    if (r.pullT <= 0) {
      r.surging = !r.surging;
      if (r.surging) r.pullDir = G.rng() < 0.5 ? -1 : 1;
      r.pullT = r.surging ? 0.9 + G.rng() * 0.9 : 1.0 + G.rng() * 1.1;
      if (r.surging) events.push({ type: "splash", x: G.fish.x, y: WATER_Y + 30, big: r.fight > 1.4 });
    }
    const leanRight = input.lean !== 0 && input.lean === -r.pullDir;
    const leanWrong = input.lean !== 0 && input.lean === r.pullDir;
    if (input.hold) {
      const gain = (r.surging ? 0.52 : 0.23) * r.fight / strength;
      r.tension += gain * dt * (leanRight ? 0.55 : leanWrong ? 1.7 : 1);
      const progress = (r.surging ? 0.028 : 0.085) * (0.6 + r.stamina * -0.25 + 0.65) * (leanRight ? 1.35 : 1);
      r.dist -= progress * dt * (1.25 - r.stamina * 0.45);
      r.stamina -= dt * (r.surging ? 0.035 : 0.085) / Math.sqrt(r.fight);
      r.clickT -= dt;
      if (r.clickT <= 0) { r.clickT = 0.09; events.push({ type: "reelClick" }); }
    } else {
      r.tension -= dt * 0.55;
      r.dist += dt * (r.surging ? 0.05 * r.fight : 0.008);
      r.stamina -= dt * 0.012;
    }
    if (r.surging && !input.hold) r.tension += dt * 0.1 * r.fight / strength;
    r.tension = Math.max(0, Math.min(1.15, r.tension));
    r.stamina = Math.max(0, r.stamina);
    r.dist = Math.min(1, r.dist);

    if (r.tension < 0.07 && r.surging) {
      r.slackT += dt;
      if (r.slackT > 1.6) { loseFish(G, events, "slack"); return events; }
    } else r.slackT = Math.max(0, r.slackT - dt);

    if (r.tension >= 1.12) { loseFish(G, events, "snap"); return events; }

    // fish position follows distance: far right when far, at the dock when close
    const fx = 420 + r.dist * 700 + r.pullDir * (r.surging ? 26 : 8);
    G.fish.x += (fx - G.fish.x) * Math.min(1, dt * 5);
    G.fish.y = WATER_Y + 58 + r.dist * 90 + Math.sin(G.time * (r.surging ? 9 : 4)) * 8;
    G.fish.dir = r.pullDir;
    G.bobber.x = G.fish.x - r.pullDir * 30;
    G.bobber.y = WATER_Y + 24 + r.dist * 70;

    if (r.dist <= 0.03 || (r.stamina <= 0 && r.dist <= 0.16)) landFish(G, events);
  }
  return events;
}
