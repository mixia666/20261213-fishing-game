// Willowmere at dusk: the lake's spots, its fish, the tackle shop's shelves,
// and the four lights the evening passes through. Pure data plus small helpers;
// the state machine lives in fishing.js and the painting in render.js.

export const W = 1280;
export const H = 720;
export const WATER_Y = 408;

export const PHASES = [
  { id: "afternoon", name: "Late Afternoon", sky: ["#8fd0e8", "#cdeef2", "#f7e8bd"], sun: [1052, 118], sunR: 44,
    water: ["#3d8fa8", "#1d5f7c", "#123f5c"], hill: "#4d7d6a", hillFar: "#7fae9c", dark: 0 },
  { id: "golden", name: "Golden Hour", sky: ["#7fb2dd", "#f2c98a", "#ffd9a0"], sun: [1010, 252], sunR: 54,
    water: ["#4d93a8", "#25617e", "#163f5e"], hill: "#476f5e", hillFar: "#7d9c84", dark: 0.12 },
  { id: "dusk", name: "Dusk", sky: ["#3d4f86", "#b06a7e", "#f0a56e"], sun: [982, 372], sunR: 60,
    water: ["#38688c", "#1e4468", "#122c4c"], hill: "#2f4f4a", hillFar: "#4c6a63", dark: 0.38 },
  { id: "lantern", name: "Lantern Night", sky: ["#101d3d", "#22335e", "#3d4a74"], sun: [1086, 96], sunR: 30,
    water: ["#1d3d63", "#142c4c", "#0b1e38"], hill: "#1c3436", hillFar: "#2a474c", dark: 0.72 },
];

export const SPOTS = [
  { id: "reeds", key: "1", name: "Reed Shallows", depth: "shallow", x: 470,
    blurb: "Warm, weedy, forgiving. Small fish, quick bites.",
    sign: [300, 356] },
  { id: "jetty", key: "2", name: "Sunken Jetty", depth: "mid", x: 770,
    blurb: "Old posts and shade. Perch patrol the piles.",
    sign: [560, 356] },
  { id: "hole", key: "3", name: "Lantern Hole", depth: "deep", x: 1040,
    blurb: "The deep bowl under the lanterns. Slow, heavy, rare.",
    sign: [820, 356] },
];

// shape: how fish-art.js draws the body. spots/phases/bait are affinities 0..3.
export const SPECIES = [
  { id: "minnow", name: "Silver Minnow", shape: "slim", body: "#c9d8dd", belly: "#f2f6f4", fin: "#8fb2ba",
    pattern: "stripe", rarity: 1, kg: [0.04, 0.22], cm: [7, 14], value: 3, fight: 0.25,
    spots: { reeds: 3, jetty: 1, hole: 0 }, phases: { afternoon: 3, golden: 2, dusk: 1, lantern: 0 },
    bait: { worm: 2, spinner: 0, glow: 0 }, note: "A bright flicker that never sits still." },
  { id: "bluegill", name: "Bluegill", shape: "round", body: "#5d8f6e", belly: "#e8d9a0", fin: "#3d6b74",
    pattern: "bars", rarity: 1, kg: [0.15, 0.7], cm: [13, 24], value: 6, fight: 0.45,
    spots: { reeds: 3, jetty: 2, hole: 0 }, phases: { afternoon: 3, golden: 3, dusk: 1, lantern: 0 },
    bait: { worm: 3, spinner: 1, glow: 0 }, note: "Guards its reed bed like a tiny landlord." },
  { id: "perch", name: "Golden Perch", shape: "perch", body: "#d9a441", belly: "#f6e3ae", fin: "#c4552e",
    pattern: "bars", rarity: 2, kg: [0.3, 1.6], cm: [18, 38], value: 14, fight: 0.8,
    spots: { reeds: 1, jetty: 3, hole: 1 }, phases: { afternoon: 2, golden: 3, dusk: 2, lantern: 0 },
    bait: { worm: 1, spinner: 3, glow: 0 }, note: "Stripes like a sunset, temper like a wasp." },
  { id: "trout", name: "Willow Trout", shape: "slim", body: "#7d9b8a", belly: "#f0e6d2", fin: "#5d7d6a",
    pattern: "speckle", rarity: 2, kg: [0.4, 2.4], cm: [24, 48], value: 20, fight: 1.1,
    spots: { reeds: 2, jetty: 2, hole: 1 }, phases: { afternoon: 1, golden: 3, dusk: 3, lantern: 1 },
    bait: { worm: 2, spinner: 2, glow: 1 }, note: "Rises where the willow shadow touches." },
  { id: "bass", name: "Dusk Bass", shape: "bass", body: "#4d7263", belly: "#e4e0c2", fin: "#38544a",
    pattern: "stripe", rarity: 3, kg: [0.8, 4.2], cm: [30, 58], value: 34, fight: 1.5,
    spots: { reeds: 1, jetty: 3, hole: 2 }, phases: { afternoon: 1, golden: 2, dusk: 3, lantern: 2 },
    bait: { worm: 1, spinner: 3, glow: 1 }, note: "Hits like a dropped toolbox, then runs." },
  { id: "catfish", name: "Lantern Catfish", shape: "cat", body: "#5a5f7d", belly: "#c9c4b4", fin: "#43465e",
    pattern: "plain", rarity: 3, kg: [1.2, 7.5], cm: [38, 82], value: 42, fight: 1.7,
    spots: { reeds: 0, jetty: 1, hole: 3 }, phases: { afternoon: 0, golden: 1, dusk: 2, lantern: 3 },
    bait: { worm: 3, spinner: 0, glow: 2 }, note: "Whiskers first, opinions later. Mostly opinions." },
  { id: "pike", name: "Reed Pike", shape: "pike", body: "#6d8f4d", belly: "#e9e4bc", fin: "#4d6b35",
    pattern: "speckle", rarity: 3, kg: [1.0, 6.0], cm: [45, 92], value: 48, fight: 1.9,
    spots: { reeds: 2, jetty: 2, hole: 1 }, phases: { afternoon: 2, golden: 3, dusk: 2, lantern: 0 },
    bait: { worm: 0, spinner: 3, glow: 0 }, note: "A green torpedo with a grudge." },
  { id: "koi", name: "Ember Koi", shape: "koi", body: "#e8e2d4", belly: "#faf6ea", fin: "#d97b4a",
    pattern: "patches", rarity: 4, kg: [0.9, 4.8], cm: [34, 70], value: 90, fight: 1.4,
    spots: { reeds: 1, jetty: 1, hole: 2 }, phases: { afternoon: 1, golden: 3, dusk: 2, lantern: 1 },
    bait: { worm: 2, spinner: 0, glow: 2 }, note: "Somebody's escaped garden jewel, thriving." },
  { id: "eel", name: "Moon Eel", shape: "eel", body: "#7d8fa8", belly: "#dfe6ea", fin: "#5d708c",
    pattern: "stripe", rarity: 4, kg: [0.6, 3.2], cm: [50, 110], value: 85, fight: 1.6,
    spots: { reeds: 0, jetty: 1, hole: 3 }, phases: { afternoon: 0, golden: 0, dusk: 2, lantern: 3 },
    bait: { worm: 1, spinner: 0, glow: 3 }, note: "Ties itself, the line, and your plans in knots." },
  { id: "sturgeon", name: "Old Lantern Sturgeon", shape: "sturgeon", body: "#6e6257", belly: "#cfc4ae", fin: "#52483e",
    pattern: "plates", rarity: 5, kg: [4, 18], cm: [80, 165], value: 220, fight: 2.6,
    spots: { reeds: 0, jetty: 0, hole: 3 }, phases: { afternoon: 0, golden: 1, dusk: 2, lantern: 3 },
    bait: { worm: 2, spinner: 0, glow: 2 }, note: "Older than the jetty. Possibly older than the lake." },
  { id: "carp", name: "Mirror Carp", shape: "round", body: "#b08a4d", belly: "#eedcae", fin: "#8a6835",
    pattern: "plates", rarity: 2, kg: [0.7, 5.5], cm: [30, 68], value: 26, fight: 1.3,
    spots: { reeds: 2, jetty: 2, hole: 2 }, phases: { afternoon: 3, golden: 2, dusk: 1, lantern: 1 },
    bait: { worm: 3, spinner: 0, glow: 1 }, note: "Scales like coins it refuses to spend." },
  { id: "ghost", name: "Ghost Fry", shape: "slim", body: "#dfe9ec", belly: "#ffffff", fin: "#b8ccd4",
    pattern: "plain", rarity: 5, kg: [0.1, 0.4], cm: [9, 18], value: 160, fight: 0.9,
    spots: { reeds: 1, jetty: 0, hole: 2 }, phases: { afternoon: 0, golden: 0, dusk: 1, lantern: 3 },
    bait: { worm: 0, spinner: 0, glow: 3 }, note: "Seen by lantern light. Believed by nobody." },
];

export const RODS = [
  { id: "twig", name: "Willow Twig", price: 0, power: 1.0, tension: 1.0, blurb: "Bent, honest, free." },
  { id: "glass", name: "Glasswater Rod", price: 60, power: 1.18, tension: 1.25, blurb: "Casts farther, forgives more." },
  { id: "lanternrod", name: "Lanternkeeper Rod", price: 180, power: 1.35, tension: 1.55, blurb: "Built for the deep bowl after dark." },
];

export const BAITS = [
  { id: "worm", name: "Garden Worm", price: 0, bite: 1.0, rare: 0, blurb: "Everything knows a worm." },
  { id: "spinner", name: "Brass Spinner", price: 45, bite: 1.15, rare: 0.4, blurb: "Flash for hunters: perch, bass, pike." },
  { id: "glow", name: "Glow Moth", price: 110, bite: 1.05, rare: 1.0, blurb: "A lit lure for night things." },
];

export const LINES = [
  { id: "twine", name: "Hemp Twine", price: 0, strength: 1.0, blurb: "Snaps if you bully it." },
  { id: "braid", name: "Braided Line", price: 70, strength: 1.45, blurb: "Hold the red a breath longer." },
];

export function speciesById(id) { return SPECIES.find((s) => s.id === id); }
export function rarityName(r) {
  return ["", "common", "uncommon", "rare", "very rare", "legendary"][r] || "common";
}

// Weighted pick for the next fish that noses the bait. Affinities multiply;
// rarity divides hard, and the glow moth bends the table toward the strange.
export function pickSpecies(rng, spotId, phaseId, baitId, rareBonus) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    const a = s.spots[spotId] * 2 + s.phases[phaseId] * 1.6 + s.bait[baitId] * 1.8;
    if (a <= 0) return 0;
    const w = Math.pow(a, 1.6) / Math.pow(2.6, s.rarity - 1) * (1 + rareBonus * (s.rarity - 1) * 0.55);
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollSize(rng, species) {
  const t = Math.pow(rng(), 1.7); // most fish modest, a few are stories
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * t;
  const cm = species.cm[0] + (species.cm[1] - species.cm[0]) * Math.pow(t, 0.8);
  const trophy = t > 0.86;
  const value = Math.max(1, Math.round(species.value * (0.55 + t * 1.5) * (trophy ? 1.6 : 1)));
  return { kg, cm, trophy, value, sizeT: t };
}
