// Painting Willowmere: sky, hills, water, dock, angler, line, HUD and the
// log/shop/help panels. One canvas, no images — everything is drawn, so the
// screenshots are the game exactly as it plays.

import { W, H, WATER_Y, PHASES, SPOTS, SPECIES, RODS, BAITS, LINES, rarityName } from "./world.js";
import { phase, spot, rod, bait, line, creelValue, GOAL_COINS, DOCK } from "./fishing.js";
import { drawFish } from "./fish-art.js";

export const UI = { rects: [] };
function rect(id, x, y, w, h, data) { UI.rects.push({ id, x, y, w, h, data }); return { x, y, w, h }; }
export function hitTest(x, y) {
  for (let i = UI.rects.length - 1; i >= 0; i--) {
    const r = UI.rects[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
  }
  return null;
}

const INK = "#f4e8cf";
const PAPER = "rgba(16,28,42,0.86)";
const GOLD = "#f2c14e";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(242,193,78,0.55)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function text(ctx, s, x, y, size, color = INK, align = "left", weight = "") {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, serif`.trim();
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(s, x, y);
}

function drawSky(ctx, G) {
  const p = phase(G);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, p.sky[0]);
  grad.addColorStop(0.62, p.sky[1]);
  grad.addColorStop(1, p.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  // stars fade in with the dark
  if (p.dark > 0.25) {
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 90; i++) {
      const x = (i * 173) % W;
      const y = (i * 97) % 260;
      ctx.globalAlpha = (p.dark - 0.2) * (0.35 + ((i * 29) % 10) / 16);
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // sun, or the moon once the lanterns take over
  const [sx, sy] = p.sun;
  const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, p.sunR * 3.4);
  glow.addColorStop(0, G.phaseIdx === 3 ? "rgba(220,232,255,0.5)" : "rgba(255,214,140,0.65)");
  glow.addColorStop(1, "rgba(255,214,140,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sx - p.sunR * 3.4, sy - p.sunR * 3.4, p.sunR * 6.8, p.sunR * 6.8);
  ctx.fillStyle = G.phaseIdx === 3 ? "#e8eef7" : "#ffe3a3";
  ctx.beginPath(); ctx.arc(sx, sy, p.sunR, 0, Math.PI * 2); ctx.fill();
  if (G.phaseIdx === 3) {
    ctx.fillStyle = "rgba(180,196,220,0.7)";
    ctx.beginPath(); ctx.arc(sx - 10, sy - 6, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx + 9, sy + 11, 4.5, 0, Math.PI * 2); ctx.fill();
  }

  // drifting clouds, lit from below at dusk
  ctx.fillStyle = G.phaseIdx >= 2 ? "rgba(70,64,104,0.5)" : "rgba(255,255,255,0.55)";
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + G.time * (4 + i)) % (W + 320)) - 160;
    const cy = 58 + (i % 3) * 52;
    const s = 0.7 + (i % 4) * 0.22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44 * s, cy + 6 * s, 52 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48 * s, cy + 8 * s, 46 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // birds heading home
  ctx.strokeStyle = "rgba(30,40,58,0.75)";
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 211 + G.time * 26) % (W + 200)) - 100;
    const by = 92 + i * 17 + Math.sin(G.time * 2 + i) * 5;
    const flap = Math.sin(G.time * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }
}

function drawHills(ctx, G) {
  const p = phase(G);
  ctx.fillStyle = p.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(240, 268, 520, 344);
  ctx.quadraticCurveTo(800, 412, 1040, 322);
  ctx.quadraticCurveTo(1180, 278, W, 330);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = p.hill;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(180, 330, 430, 380);
  ctx.quadraticCurveTo(760, 438, 1020, 372);
  ctx.quadraticCurveTo(1170, 340, W, 384);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath(); ctx.fill();

  // pine silhouettes along the far shore
  ctx.fillStyle = "rgba(18,38,36,0.85)";
  for (let i = 0; i < 26; i++) {
    const x = 330 + i * 37 + ((i * 53) % 17);
    const base = WATER_Y - 8 - ((i * 31) % 26);
    const hgt = 44 + ((i * 41) % 38);
    ctx.beginPath();
    ctx.moveTo(x, base - hgt);
    ctx.lineTo(x - hgt * 0.24, base);
    ctx.lineTo(x + hgt * 0.24, base);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 2, base - 4, 4, 8);
  }
}

function drawWater(ctx, G) {
  const p = phase(G);
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, p.water[0]);
  grad.addColorStop(0.45, p.water[1]);
  grad.addColorStop(1, p.water[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // sun/moon glitter path
  const [sx] = p.sun;
  for (let i = 0; i < 70; i++) {
    const y = WATER_Y + 8 + i * 4.4;
    const spread = 26 + i * 2.6;
    const x = sx + Math.sin(i * 12.9898) * spread + Math.sin(G.time * 1.6 + i) * 7;
    ctx.strokeStyle = G.phaseIdx === 3 ? "rgba(210,228,255,0.35)" : "rgba(255,222,150,0.4)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 12 - (i % 5) * 4, y);
    ctx.lineTo(x + 12 + (i % 5) * 4, y);
    ctx.stroke();
  }
  // gentle wavelets
  ctx.strokeStyle = "rgba(255,255,255,0.13)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 34; i++) {
    const y = WATER_Y + 18 + (i * 53) % 280;
    const x = (i * 197 + G.time * (10 + (i % 5) * 4)) % (W + 120) - 60;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 16, y - 3, x + 34, y);
    ctx.stroke();
  }
}

function drawLantern(ctx, x, y, lit, time, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (lit) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 58);
    glow.addColorStop(0, "rgba(255,196,92,0.75)");
    glow.addColorStop(1, "rgba(255,196,92,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(-58, -58, 116, 116);
  }
  ctx.fillStyle = "#2c2118";
  ctx.fillRect(-2, -34, 4, 34);
  rr(ctx, -11, -30, 22, 27, 5);
  ctx.fillStyle = lit ? "#ffd98a" : "#9db3ba";
  ctx.fill();
  ctx.strokeStyle = "#2c2118";
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-13, -30); ctx.lineTo(0, -40); ctx.lineTo(13, -30);
  ctx.stroke();
  if (lit) {
    const flicker = Math.sin(time * 11 + x) * 1.6;
    ctx.fillStyle = "#fff3cf";
    ctx.beginPath();
    ctx.ellipse(flicker * 0.4, -17, 4.4, 7 + flicker, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawShoreAndDock(ctx, G) {
  const lit = G.phaseIdx >= 2;
  // far-shore lanterns and their reflections
  for (const x of [452, 700, 946, 1168]) {
    drawLantern(ctx, x, WATER_Y - 6, lit, G.time, 0.92);
    if (lit) {
      ctx.strokeStyle = "rgba(255,205,110,0.4)";
      ctx.lineWidth = 3;
      for (let i = 0; i < 7; i++) {
        const y = WATER_Y + 10 + i * 13;
        const wob = Math.sin(G.time * 2.4 + i * 1.8 + x) * 6;
        ctx.beginPath();
        ctx.moveTo(x - 13 + wob, y);
        ctx.lineTo(x + 13 + wob, y);
        ctx.stroke();
      }
    }
  }

  // willow on the left bank
  ctx.fillStyle = "#3d2c1e";
  ctx.beginPath();
  ctx.moveTo(28, WATER_Y + 66);
  ctx.quadraticCurveTo(52, 300, 96, 212);
  ctx.quadraticCurveTo(112, 196, 126, 208);
  ctx.quadraticCurveTo(96, 310, 92, WATER_Y + 66);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = G.phaseIdx >= 2 ? "rgba(38,74,58,0.95)" : "rgba(74,124,84,0.95)";
  ctx.lineWidth = 5;
  for (let i = 0; i < 17; i++) {
    const x0 = 30 + i * 11;
    const sway = Math.sin(G.time * 0.9 + i * 0.8) * 7;
    ctx.beginPath();
    ctx.moveTo(x0, 196 + Math.abs(i - 8) * 7);
    ctx.quadraticCurveTo(x0 + sway, 300, x0 + sway * 1.6, 392 + (i % 4) * 16);
    ctx.stroke();
  }
  ctx.fillStyle = G.phaseIdx >= 2 ? "#274d3c" : "#4d7d57";
  for (const [cx, cy, rx, ry] of [[52, 196, 74, 44], [128, 172, 92, 54], [196, 198, 66, 40], [104, 214, 104, 42]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, -0.06, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = G.phaseIdx >= 2 ? "rgba(52,96,74,0.8)" : "rgba(104,156,104,0.8)";
  for (const [cx, cy, rx, ry] of [[84, 176, 58, 30], [162, 188, 52, 26]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, -0.06, 0, Math.PI * 2);
    ctx.fill();
  }

  // dock planks and posts
  ctx.fillStyle = "#5d4630";
  ctx.fillRect(58, WATER_Y + 58, 268, 15);
  ctx.fillStyle = "#6e543a";
  for (let i = 0; i < 8; i++) ctx.fillRect(62 + i * 33, WATER_Y + 58, 29, 15);
  ctx.fillStyle = "#43321f";
  for (const x of [78, 176, 300]) ctx.fillRect(x, WATER_Y + 58, 13, 96);
  // creel basket and tackle box on the dock
  ctx.fillStyle = "#8a6835";
  rr(ctx, 96, WATER_Y + 22, 52, 37, 7); ctx.fill();
  ctx.strokeStyle = "#5d4630"; ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(96, WATER_Y + 30 + i * 8); ctx.lineTo(148, WATER_Y + 30 + i * 8); ctx.stroke(); }
  if (G.creel.length) {
    const top = G.creel[G.creel.length - 1];
    drawFish(ctx, top.species, 122, WATER_Y + 16, 58, -0.5, { wiggle: G.time * 2.2 });
  }
  ctx.fillStyle = "#7d3b2e";
  rr(ctx, 158, WATER_Y + 34, 46, 25, 4); ctx.fill();
  ctx.fillStyle = "#5d2b21";
  ctx.fillRect(158, WATER_Y + 43, 46, 4);
  drawLantern(ctx, 318, WATER_Y + 58, lit, G.time, 1.08);
}

function rodTip(G) {
  let bend = 0;
  if (G.mode === "charging") bend = G.charge * 34;
  else if (G.mode === "reeling") bend = 14 + G.reel.tension * 44;
  else if (G.mode === "bite") bend = 30;
  else if (G.mode === "waiting") bend = 7 + Math.sin(G.time * 2) * 2;
  return { x: DOCK.x + 118 - bend * 0.55, y: DOCK.rodTipY - 92 + bend };
}

function drawAngler(ctx, G) {
  const x = DOCK.x;
  const feetY = WATER_Y + 58;
  const tip = rodTip(G);
  const lean = G.mode === "reeling" ? (G.reel.pullDir * -6) : G.mode === "charging" ? -G.charge * 7 : 0;
  ctx.save();
  ctx.translate(lean, 0);
  // legs, coat, scarf, hat: a silhouette with warm rim light
  ctx.fillStyle = "#24344a";
  ctx.beginPath();
  ctx.moveTo(x - 13, feetY);
  ctx.lineTo(x - 7, feetY - 62);
  ctx.lineTo(x + 4, feetY - 62);
  ctx.lineTo(x + 15, feetY);
  ctx.lineTo(x + 5, feetY);
  ctx.lineTo(x - 1, feetY - 40);
  ctx.lineTo(x - 4, feetY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#31465e";
  rr(ctx, x - 17, feetY - 118, 36, 62, 13); ctx.fill();
  ctx.fillStyle = "#c4552e";
  rr(ctx, x - 15, feetY - 124, 32, 13, 6); ctx.fill();
  ctx.fillStyle = "#e8b98d";
  ctx.beginPath(); ctx.arc(x + 2, feetY - 134, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#8a6835";
  ctx.beginPath(); ctx.ellipse(x + 2, feetY - 146, 25, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  rr(ctx, x - 12, feetY - 166, 29, 22, 8); ctx.fill();
  ctx.fillStyle = "#c4552e";
  ctx.fillRect(x - 12, feetY - 150, 29, 6);
  // arm to the rod handle
  ctx.strokeStyle = "#31465e";
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + 12, feetY - 104);
  ctx.quadraticCurveTo(x + 34, feetY - 92, x + 46, feetY - 84);
  ctx.stroke();
  ctx.restore();

  // rod, bending with the fight
  const handle = { x: x + 40, y: feetY - 82 };
  ctx.strokeStyle = "#3d2c1e";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(handle.x - 16, handle.y + 12);
  ctx.lineTo(handle.x, handle.y);
  ctx.stroke();
  ctx.strokeStyle = "#6e4f30";
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(handle.x, handle.y);
  ctx.quadraticCurveTo((handle.x + tip.x) / 2 + 12, (handle.y + tip.y) / 2 - 16, tip.x, tip.y);
  ctx.stroke();
  // guides
  ctx.fillStyle = "#c9c9c9";
  for (const t of [0.35, 0.6, 0.85]) {
    const gx = handle.x + (tip.x - handle.x) * t + Math.sin(t * Math.PI) * 8;
    const gy = handle.y + (tip.y - handle.y) * t - Math.sin(t * Math.PI) * 12;
    ctx.beginPath(); ctx.arc(gx, gy, 3, 0, Math.PI * 2); ctx.fill();
  }
  return tip;
}

function drawLineAndBobber(ctx, G, tip) {
  if (!G.bobber || G.mode === "caught") return;
  const b = G.bobber;
  const sag = G.mode === "reeling" ? Math.max(2, 26 - G.reel.tension * 30) : 34;
  ctx.strokeStyle = "rgba(245,245,240,0.85)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, b.y) + sag, b.x, b.y);
  ctx.stroke();

  if (G.mode === "flying") {
    ctx.fillStyle = "#e8e2d4";
    ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, Math.PI * 2); ctx.fill();
    return;
  }
  // ripples, tighter and faster on the bite
  const bite = G.mode === "bite";
  for (let i = 0; i < 3; i++) {
    const r = ((G.time * (bite ? 46 : 17) + i * 15) % 46) + 6;
    ctx.strokeStyle = `rgba(255,255,255,${0.5 - r / 110})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 3, r, r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const dip = bite ? 7 + Math.sin(G.time * 26) * 3 : Math.sin(G.time * 2.6) * 2.4;
  ctx.save();
  ctx.translate(b.x, b.y + dip);
  ctx.fillStyle = "#f4f0e4";
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#d64533";
  ctx.beginPath(); ctx.arc(0, -2.5, 8, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-1.6, -17, 3.2, 10);
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(0, -18, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  if (bite) {
    const pulse = 1 + Math.sin(G.time * 14) * 0.1;
    ctx.save();
    ctx.translate(b.x + 30, b.y - 62);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "#fff7dd";
    ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#d64533"; ctx.lineWidth = 3.4; ctx.stroke();
    text(ctx, "!", 0, 2, 38, "#d64533", "center", "bold");
    ctx.restore();
    // bite window ring
    ctx.strokeStyle = "#d64533";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(b.x + 30, b.y - 62, 32, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (G.biteT / G.biteWindow));
    ctx.stroke();
  }
}

function drawAimRing(ctx, G) {
  if (G.mode !== "aim" && G.mode !== "charging") return;
  const x = G.aimX;
  const y = WATER_Y + 26 + (x - 360) / 850 * 120;
  for (let i = 0; i < 3; i++) {
    const r = 34 + i * 20 + Math.sin(G.time * 2.6 + i) * 3;
    ctx.strokeStyle = i === 0 ? "rgba(242,193,78,0.95)" : "rgba(255,255,255,0.4)";
    ctx.lineWidth = i === 0 ? 3.4 : 2;
    ctx.setLineDash(i === 0 ? [9, 7] : []);
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  text(ctx, spot(G).name, x, y - 52, 19, "#fff7dd", "center", "bold");
}

function drawReeds(ctx, G) {
  ctx.strokeStyle = G.phaseIdx >= 2 ? "rgba(30,62,50,0.95)" : "rgba(58,104,70,0.95)";
  ctx.lineCap = "round";
  const clumps = [356, 404, 612, 668, 900, 1216, 1252];
  for (const cx of clumps) {
    for (let i = 0; i < 7; i++) {
      const x = cx + (i - 3) * 7;
      const hgt = 92 + ((i * 37 + cx) % 54);
      const sway = Math.sin(G.time * 1.3 + i + cx) * 5;
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.moveTo(x, H - 6);
      ctx.quadraticCurveTo(x + sway, H - hgt * 0.6, x + sway * 1.7, H - hgt);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.fillStyle = "#6e4f30";
        rr(ctx, x + sway * 1.7 - 4, H - hgt - 22, 8, 26, 4);
        ctx.fill();
      }
    }
  }
  // lily pads with one late flower
  for (const [x, y, r] of [[520, 612, 34], [586, 640, 26], [1010, 656, 38], [1086, 622, 24]]) {
    ctx.fillStyle = G.phaseIdx >= 2 ? "#2a5244" : "#3d7d5a";
    ctx.beginPath();
    ctx.ellipse(x, y + Math.sin(G.time * 1.4 + x) * 2, r, r * 0.34, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(x, y);
    ctx.fill();
  }
  ctx.fillStyle = "#f2a7bb";
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(1010 + Math.cos(a) * 8, 650 + Math.sin(a) * 4, 8, 5, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(1010, 650, 4.4, 0, Math.PI * 2); ctx.fill();

  // fireflies after dusk
  if (G.phaseIdx >= 2) {
    for (let i = 0; i < 26; i++) {
      const x = 340 + ((i * 167 + Math.sin(G.time * 0.7 + i * 2.1) * 46 + W) % 900);
      const y = 360 + ((i * 71) % 240) + Math.cos(G.time * 0.9 + i) * 16;
      const glow = 0.35 + 0.65 * Math.abs(Math.sin(G.time * 1.8 + i * 1.3));
      ctx.fillStyle = `rgba(255,232,150,${glow})`;
      ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawHud(ctx, G) {
  panel(ctx, 18, 14, 700, 84);
  text(ctx, "LANTERN TIDE", 38, 38, 27, GOLD, "left", "bold");
  text(ctx, `${phase(G).name} · ${spot(G).name}`, 38, 63, 16, "#cfe0e8");
  const stats = [
    [`${G.coins} coins`, "purse"],
    [`${creelValue(G)}c · ${G.creel.length} fish`, "creel"],
    [`${G.catches} caught`, G.bestKg ? `best ${G.bestKg.toFixed(2)} kg` : "no best yet"],
  ];
  stats.forEach(([big, small], i) => {
    const x = 330 + i * 128;
    text(ctx, big, x, 38, 19, INK, "left", "bold");
    text(ctx, small, x, 62, 13.5, "#a9c2cf");
  });
  // lantern-fund progress
  const have = Math.min(GOAL_COINS, G.coins + creelValue(G));
  rr(ctx, 38, 80, 430, 9, 4);
  ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fill();
  rr(ctx, 38, 80, 430 * have / GOAL_COINS, 9, 4);
  ctx.fillStyle = GOLD; ctx.fill();
  text(ctx, G.won ? "Lantern fund complete — keep fishing for the log" : `Lantern fund ${have} / ${GOAL_COINS} coins`,
    700, 84, 14, "#ffe9b0", "right");

  // spot tabs + panel buttons, top right
  SPOTS.forEach((s, i) => {
    const r = rect("spot", 742 + i * 172, 14, 162, 40, i);
    rr(ctx, r.x, r.y, r.w, r.h, 11);
    ctx.fillStyle = i === G.spotIdx ? "rgba(242,193,78,0.92)" : PAPER;
    ctx.fill();
    ctx.strokeStyle = "rgba(242,193,78,0.6)"; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, `${s.key}  ${s.name}`, r.x + r.w / 2, r.y + 21, 15.5,
      i === G.spotIdx ? "#24344a" : INK, "center", "bold");
  });
  const buttons = [["log", "Log book  L"], ["shop", "Tackle shop  B"], ["help", "How to fish  ?"]];
  buttons.forEach(([id, label], i) => {
    const r = rect("panel", 742 + i * 172, 62, 162, 36, id);
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fillStyle = G.panel === id ? "rgba(242,193,78,0.92)" : PAPER;
    ctx.fill();
    ctx.strokeStyle = "rgba(242,193,78,0.6)"; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, label, r.x + r.w / 2, r.y + 19, 15, G.panel === id ? "#24344a" : INK, "center", "bold");
  });

  // banner line
  if (G.bannerT > 0 && G.banner) {
    const w = Math.min(980, 34 + G.banner.length * 8.6);
    panel(ctx, (W - w) / 2, 112, w, 40);
    text(ctx, G.banner, W / 2, 133, 17.5, "#fff3d6", "center");
  }
  if (G.toast) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, G.toast.t);
    panel(ctx, W / 2 - 250, 164, 500, 46);
    text(ctx, G.toast.text, W / 2, 188, 20, GOLD, "center", "bold");
    ctx.restore();
  }
}

function drawMeters(ctx, G) {
  if (G.mode === "charging") {
    const ideal = Math.min(1, Math.max(0.08, (G.aimX - 320) / 820));
    panel(ctx, 440, 622, 400, 66);
    text(ctx, "CAST POWER — release in the gold", 640, 640, 15, INK, "center", "bold");
    rr(ctx, 470, 654, 340, 16, 8);
    ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fill();
    rr(ctx, 470 + 340 * Math.max(0, ideal - 0.07), 654, 340 * 0.14, 16, 6);
    ctx.fillStyle = "rgba(242,193,78,0.85)"; ctx.fill();
    rr(ctx, 470, 654, 340 * G.charge, 16, 8);
    ctx.fillStyle = "#7fd4c1"; ctx.fill();
  }
  if (G.mode === "reeling") {
    const r = G.reel;
    panel(ctx, 360, 596, 560, 96);
    text(ctx, `${G.fish.species.name} on the line — ${r.surging ? `RUNNING ${r.pullDir < 0 ? "◀ lean D" : "▶ lean A"}` : "tiring… reel now"}`,
      640, 616, 17.5, r.surging ? "#ffb59d" : "#bfe8d8", "center", "bold");
    // tension bar with green / amber / red
    rr(ctx, 400, 632, 480, 18, 9);
    ctx.fillStyle = "#3d7d5a"; ctx.fill();
    ctx.fillStyle = "#d9a441"; ctx.fillRect(400 + 480 * 0.62, 632, 480 * 0.2, 18);
    ctx.fillStyle = "#c0392b"; ctx.fillRect(400 + 480 * 0.82, 632, 480 * 0.18, 18);
    const tx = 400 + 480 * Math.min(1, r.tension);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(tx, 626); ctx.lineTo(tx - 8, 614); ctx.lineTo(tx + 8, 614);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(tx - 2, 630, 4, 22);
    text(ctx, "LINE TENSION", 400, 666, 12.5, "#a9c2cf");
    // stamina + distance
    rr(ctx, 560, 658, 150, 11, 5);
    ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fill();
    rr(ctx, 560, 658, 150 * (1 - r.stamina), 11, 5);
    ctx.fillStyle = "#7fd4c1"; ctx.fill();
    text(ctx, "fish tired", 560, 682, 12.5, "#a9c2cf");
    rr(ctx, 740, 658, 140, 11, 5);
    ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fill();
    rr(ctx, 740, 658, 140 * (1 - r.dist), 11, 5);
    ctx.fillStyle = GOLD; ctx.fill();
    text(ctx, "to the dock", 740, 682, 12.5, "#a9c2cf");
  }
  // context hint, bottom left
  const hints = {
    aim: "Mouse aims the ring · hold SPACE / mouse to charge · 1-3 spots",
    charging: "Release to cast — gold band lands in the ring",
    flying: "…",
    waiting: "Watch the bobber. Nibbles lie; the splash and ! do not.",
    bite: "STRIKE! SPACE or click, fast!",
    reeling: "Hold to reel · A/D lean against the run · release in the red",
    caught: "SPACE to keep fishing · B to sell the creel",
  };
  if (G.mode !== "reeling") {
    panel(ctx, 18, H - 46, 560, 34);
    text(ctx, hints[G.mode] || "", 34, H - 28, 15, "#d8e6ec");
  }
  if (G.mode === "reeling") return;
  panel(ctx, W - 452, H - 46, 434, 34);
  text(ctx, `${rod(G).name} · ${bait(G).name} · ${line(G).name}   M sound`,
    W - 24, H - 28, 14.5, "#d8e6ec", "right");
}

function drawCatchCard(ctx, G) {
  if (G.mode !== "caught" || !G.lastCatch) return;
  const c = G.lastCatch;
  const x = 742, y = 196, w = 472, h = 330;
  panel(ctx, x, y, w, h);
  text(ctx, c.size.trophy ? "★ TROPHY CATCH ★" : "CAUGHT!", x + w / 2, y + 36, 24, GOLD, "center", "bold");
  // watery backdrop disc behind the fish
  const disc = ctx.createRadialGradient(x + w / 2, y + 138, 10, x + w / 2, y + 138, 150);
  disc.addColorStop(0, "rgba(95,168,190,0.85)");
  disc.addColorStop(1, "rgba(29,80,110,0.25)");
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.ellipse(x + w / 2, y + 138, 196, 82, 0, 0, Math.PI * 2); ctx.fill();
  drawFish(ctx, c.species, x + w / 2, y + 138, 300, -0.06, { wiggle: G.time * 1.6 });
  text(ctx, c.species.name, x + w / 2, y + 240, 29, INK, "center", "bold");
  text(ctx, `${rarityName(c.species.rarity)} · ${c.size.kg.toFixed(2)} kg · ${Math.round(c.size.cm)} cm · worth ${c.size.value} coins`,
    x + w / 2, y + 272, 17, "#cfe0e8", "center");
  text(ctx, c.species.note, x + w / 2, y + 298, 15.5, "#a9c2cf", "center");
  const r = rect("continue", x + w / 2 - 130, y + h - 4, 260, 0, null);
  void r;
}

function drawLog(ctx, G) {
  panel(ctx, 150, 104, 980, 520);
  text(ctx, "The Willowmere Log Book", 640, 142, 30, GOLD, "center", "bold");
  const found = Object.keys(G.log).length;
  text(ctx, `${found} of ${SPECIES.length} species · ${G.catches} fish landed · best ${G.bestKg ? G.bestKg.toFixed(2) + " kg" : "—"}`,
    640, 174, 16.5, "#cfe0e8", "center");
  SPECIES.forEach((s, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 186 + col * 238, y = 202 + row * 128;
    const entry = G.log[s.id];
    rr(ctx, x, y, 222, 114, 12);
    ctx.fillStyle = entry ? "rgba(95,168,190,0.28)" : "rgba(255,255,255,0.06)";
    ctx.fill();
    ctx.strokeStyle = "rgba(242,193,78,0.35)"; ctx.lineWidth = 1.2; ctx.stroke();
    drawFish(ctx, s, x + 111, y + 40, 116, 0, { silhouette: !entry, wiggle: G.time * 0.8 + i });
    text(ctx, entry ? s.name : "· · · unknown · · ·", x + 111, y + 82, 16, entry ? INK : "#7d94a4", "center", "bold");
    text(ctx, entry ? `${rarityName(s.rarity)} · ×${entry.count} · best ${entry.bestKg.toFixed(2)} kg`
      : `${rarityName(s.rarity)} · still out there`,
      x + 111, y + 102, 13, "#a9c2cf", "center");
  });
  const r = rect("panel", 1130 - 150, 624 - 44, 120, 0, null);
  void r;
  text(ctx, "L or click Log book to close", 640, 606, 14.5, "#a9c2cf", "center");
}

function drawShop(ctx, G) {
  panel(ctx, 120, 96, 1040, 536);
  text(ctx, "Mabel's Tackle Shop", 640, 134, 30, GOLD, "center", "bold");
  text(ctx, `Purse ${G.coins} coins · creel ${G.creel.length} fish worth ${creelValue(G)} coins`,
    640, 166, 17, "#cfe0e8", "center");
  const sell = rect("sell", 490, 182, 300, 42, null);
  rr(ctx, sell.x, sell.y, sell.w, sell.h, 11);
  ctx.fillStyle = G.creel.length ? GOLD : "rgba(255,255,255,0.14)";
  ctx.fill();
  text(ctx, G.creel.length ? `Sell the creel  +${creelValue(G)} coins` : "Creel is empty — go fish",
    640, 204, 17.5, G.creel.length ? "#24344a" : "#a9c2cf", "center", "bold");

  const shelves = [
    ["rod", "RODS", RODS], ["bait", "BAIT & LURES", BAITS], ["line", "LINE", LINES],
  ];
  shelves.forEach(([kind, label, items], col) => {
    const x = 152 + col * 344;
    text(ctx, label, x + 152, 252, 17, GOLD, "center", "bold");
    items.forEach((item, i) => {
      const y = 272 + i * 112;
      const owned = G.owned[kind].includes(i);
      const equipped = G.gear[kind] === i;
      const r = rect("buy", x, y, 304, 100, { kind, idx: i });
      rr(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.fillStyle = equipped ? "rgba(242,193,78,0.3)" : "rgba(255,255,255,0.07)";
      ctx.fill();
      ctx.strokeStyle = equipped ? GOLD : "rgba(255,255,255,0.22)";
      ctx.lineWidth = equipped ? 2.2 : 1.2;
      ctx.stroke();
      text(ctx, item.name, x + 18, y + 26, 18.5, INK, "left", "bold");
      text(ctx, item.blurb, x + 18, y + 52, 14, "#b9cfda");
      const tag = equipped ? "EQUIPPED" : owned ? "click to equip"
        : G.coins >= item.price ? `buy · ${item.price} coins` : `${item.price} coins — not yet`;
      text(ctx, tag, x + 18, y + 79, 15, equipped ? GOLD : owned ? "#7fd4c1" : "#ffd98a", "left", "bold");
    });
  });
  text(ctx, "B or click Tackle shop to close · gear changes the cast, the bite and the fight",
    640, 612, 14.5, "#a9c2cf", "center");
}

function drawHelp(ctx, G) {
  panel(ctx, 300, 120, 680, 470);
  text(ctx, "How to fish Willowmere", 640, 162, 29, GOLD, "center", "bold");
  const lines = [
    ["1 · Pick a spot", "Keys 1-3 or the tabs. Reeds are kind, the Lantern Hole is deep and strange."],
    ["2 · Aim & cast", "Mouse moves the gold ring. Hold SPACE, release in the gold band to land in it."],
    ["3 · Read the bite", "Nibbles dip the bobber and lie. The real bite splashes with a ! — strike fast."],
    ["4 · Fight fair", "Hold to reel. When it runs, lean A/D against the run. Red tension snaps line;"],
    ["", "a slack line during a run lets it shake free. Ease off, then wind again."],
    ["5 · Sell & upgrade", "Catches fill the creel. Sell at Mabel's (B), buy rods, lures and line."],
    ["6 · Chase the light", "Every four casts the light changes. Dusk and lantern night wake rarer fish."],
    ["Goal", `Fill the ${GOAL_COINS}-coin lantern fund and complete the log book (L).`],
  ];
  lines.forEach(([head, body], i) => {
    const y = 208 + i * 44;
    if (head) text(ctx, head, 348, y, 17.5, GOLD, "left", "bold");
    text(ctx, body, 348, y + (head ? 21 : -23), 15, "#d8e6ec");
  });
  text(ctx, "? or click How to fish to close", 640, 566, 14.5, "#a9c2cf", "center");
}

export function drawScene(ctx, G, particles) {
  UI.rects = [];
  drawSky(ctx, G);
  drawHills(ctx, G);
  drawWater(ctx, G);

  // ambient shadows
  for (const s of G.shadows) {
    ctx.save();
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = "#0e2c44";
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.len / 2, s.len * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(s.x - s.dir * s.len / 2, s.y);
    ctx.lineTo(s.x - s.dir * (s.len / 2 + 18), s.y - 11);
    ctx.lineTo(s.x - s.dir * (s.len / 2 + 18), s.y + 11);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  drawShoreAndDock(ctx, G);
  drawAimRing(ctx, G);

  // the fish itself, under the surface until the fight brings it up
  if (G.fish && (G.mode === "waiting" || G.mode === "bite" || G.mode === "reeling")) {
    const f = G.fish;
    const len = 74 + f.size.sizeT * 86 + f.species.rarity * 7;
    const nearSurface = G.mode === "reeling" && G.reel.dist < 0.45;
    drawFish(ctx, f.species, f.x, f.y, len, f.dir < 0 ? 0.06 : -0.06, {
      flip: f.dir < 0,
      alpha: G.mode === "waiting" ? 0.62 : 0.95,
      wiggle: G.time * (G.mode === "reeling" ? 3.2 : 1.1),
    });
    if (nearSurface || G.mode === "bite") {
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(f.x, WATER_Y + 34 + (G.reel ? G.reel.dist * 60 : 20), len * 0.55, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const tip = drawAngler(ctx, G);
  drawLineAndBobber(ctx, G, tip);
  drawReeds(ctx, G);

  // splash particles
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawHud(ctx, G);
  drawMeters(ctx, G);
  drawCatchCard(ctx, G);
  if (G.panel === "log") drawLog(ctx, G);
  else if (G.panel === "shop") drawShop(ctx, G);
  else if (G.panel === "help") drawHelp(ctx, G);
}
