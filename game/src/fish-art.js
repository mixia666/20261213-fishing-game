// Drawing each species so it reads as itself at a glance: body plan by shape,
// then its pattern. Used in the water, on the line, on the catch card and in
// the log book (as a silhouette until caught).

const SHAPES = {
  slim:     { depth: 0.24, tail: 0.30, head: 0.30 },
  round:    { depth: 0.52, tail: 0.24, head: 0.34 },
  perch:    { depth: 0.42, tail: 0.26, head: 0.32 },
  bass:     { depth: 0.40, tail: 0.28, head: 0.38 },
  cat:      { depth: 0.34, tail: 0.30, head: 0.40 },
  pike:     { depth: 0.22, tail: 0.24, head: 0.42 },
  koi:      { depth: 0.36, tail: 0.42, head: 0.30 },
  eel:      { depth: 0.15, tail: 0.18, head: 0.20 },
  sturgeon: { depth: 0.30, tail: 0.34, head: 0.36 },
};

function bodyPath(ctx, len, depth, shape) {
  const h = len * depth;
  ctx.beginPath();
  if (shape === "eel") {
    ctx.moveTo(-len / 2, 0);
    ctx.bezierCurveTo(-len * 0.2, -h, len * 0.25, -h * 0.8, len / 2, 0);
    ctx.bezierCurveTo(len * 0.25, h * 0.8, -len * 0.2, h, -len / 2, 0);
  } else if (shape === "pike") {
    ctx.moveTo(-len / 2, 0);
    ctx.quadraticCurveTo(-len * 0.1, -h * 0.62, len * 0.18, -h * 0.5);
    ctx.lineTo(len / 2, -h * 0.12);
    ctx.lineTo(len / 2, h * 0.16);
    ctx.quadraticCurveTo(len * 0.1, h * 0.62, -len / 2, 0);
  } else if (shape === "sturgeon") {
    ctx.moveTo(-len / 2, 0);
    ctx.quadraticCurveTo(-len * 0.05, -h * 0.72, len * 0.22, -h * 0.55);
    ctx.lineTo(len / 2, -h * 0.05);
    ctx.quadraticCurveTo(len * 0.2, h * 0.6, -len / 2, 0);
  } else {
    ctx.moveTo(-len / 2, 0);
    ctx.bezierCurveTo(-len * 0.22, -h * 0.72, len * 0.16, -h * 0.66, len / 2, 0);
    ctx.bezierCurveTo(len * 0.16, h * 0.72, -len * 0.22, h * 0.66, -len / 2, 0);
  }
  ctx.closePath();
}

function drawPattern(ctx, species, len, depth, ink) {
  const h = len * depth;
  ctx.save();
  bodyPath(ctx, len, depth, species.shape);
  ctx.clip();
  ctx.fillStyle = ink;
  if (species.pattern === "bars") {
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 5; i++) {
      const x = -len * 0.34 + i * len * 0.17;
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.7);
      ctx.quadraticCurveTo(x + len * 0.05, 0, x, h * 0.7);
      ctx.lineTo(x + len * 0.055, h * 0.7);
      ctx.quadraticCurveTo(x + len * 0.1, 0, x + len * 0.055, -h * 0.7);
      ctx.fill();
    }
  } else if (species.pattern === "stripe") {
    ctx.globalAlpha = 0.4;
    ctx.fillRect(-len / 2, -h * 0.09, len, h * 0.18);
  } else if (species.pattern === "speckle") {
    ctx.globalAlpha = 0.5;
    let seed = species.id.length * 37;
    for (let i = 0; i < 46; i++) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      const x = -len * 0.45 + (seed % 1000) / 1000 * len * 0.88;
      seed = (seed * 1103515245 + 12345) % 2147483648;
      const y = -h * 0.42 + (seed % 1000) / 1000 * h * 0.7;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1.4, len * 0.012), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === "patches") {
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = species.fin;
    const blobs = [[-0.3, -0.1, 0.16], [0.02, 0.12, 0.2], [0.3, -0.16, 0.13], [-0.08, -0.28, 0.11]];
    for (const [bx, by, br] of blobs) {
      ctx.beginPath();
      ctx.ellipse(bx * len, by * h, br * len * 0.7, br * h * 1.1, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === "plates") {
    ctx.globalAlpha = 0.4;
    for (let i = 0; i < 7; i++) {
      const x = -len * 0.4 + i * len * 0.13;
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.34);
      ctx.lineTo(x + len * 0.05, 0);
      ctx.lineTo(x, h * 0.34);
      ctx.lineTo(x - len * 0.03, 0);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

// opts: { flip, silhouette, alpha, wiggle (0..1 tail beat), ghost }
export function drawFish(ctx, species, x, y, len, angle = 0, opts = {}) {
  const shape = SHAPES[species.shape] || SHAPES.slim;
  const depth = shape.depth;
  const h = len * depth;
  const beat = Math.sin((opts.wiggle || 0) * Math.PI * 2) * len * 0.05;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (opts.flip) ctx.scale(-1, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

  const body = opts.silhouette ? "#22384c" : species.body;
  const belly = opts.silhouette ? "#22384c" : species.belly;
  const fin = opts.silhouette ? "#1b2f42" : species.fin;

  // tail fin, forked or flowing by shape
  ctx.fillStyle = fin;
  ctx.beginPath();
  const tx = -len / 2;
  const spread = species.shape === "koi" ? h * 1.05 : h * 0.78;
  ctx.moveTo(tx + len * 0.04, 0);
  ctx.quadraticCurveTo(tx - len * shape.tail * 0.7, -spread + beat, tx - len * shape.tail, -spread * 0.92 + beat);
  ctx.quadraticCurveTo(tx - len * shape.tail * 0.45, beat * 0.4, tx - len * shape.tail, spread * 0.92 + beat);
  ctx.quadraticCurveTo(tx - len * shape.tail * 0.7, spread + beat, tx + len * 0.04, 0);
  ctx.fill();

  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -h * (species.shape === "perch" ? 0.95 : 0.78), len * 0.2, -h * 0.4);
  ctx.quadraticCurveTo(0, -h * 0.52, -len * 0.18, -h * 0.42);
  ctx.fill();

  // body with a belly gradient
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.58, body);
  grad.addColorStop(1, belly);
  bodyPath(ctx, len, depth, species.shape);
  ctx.fillStyle = grad;
  ctx.fill();
  if (!opts.silhouette) drawPattern(ctx, species, len, depth, species.fin);

  // gill curve and pectoral fin
  ctx.strokeStyle = opts.silhouette ? "#22384c" : "rgba(30,40,50,0.35)";
  ctx.lineWidth = Math.max(1, len * 0.012);
  ctx.beginPath();
  ctx.arc(len * (0.5 - shape.head * 0.62), 0, h * 0.42, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = fin;
  ctx.globalAlpha *= 0.9;
  ctx.beginPath();
  ctx.moveTo(len * 0.12, h * 0.18);
  ctx.quadraticCurveTo(-len * 0.02, h * 0.62, -len * 0.1, h * 0.55);
  ctx.quadraticCurveTo(len * 0.02, h * 0.3, len * 0.12, h * 0.18);
  ctx.fill();
  ctx.globalAlpha = opts.alpha !== undefined ? opts.alpha : 1;

  // catfish whiskers / sturgeon barbels
  if (species.shape === "cat" || species.shape === "sturgeon") {
    ctx.strokeStyle = fin;
    ctx.lineWidth = Math.max(1.2, len * 0.014);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, h * 0.08 * s);
      ctx.quadraticCurveTo(len * 0.62, h * 0.3 * s, len * 0.56, h * 0.62 * s);
      ctx.stroke();
    }
  }

  // eye and mouth
  if (!opts.silhouette) {
    const ex = len * (0.5 - shape.head * 0.42);
    const ey = -h * 0.14;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(ex, ey, Math.max(2, len * 0.032), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#17222c";
    ctx.beginPath(); ctx.arc(ex + len * 0.008, ey, Math.max(1.2, len * 0.018), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(30,40,50,0.55)";
    ctx.lineWidth = Math.max(1, len * 0.01);
    ctx.beginPath();
    ctx.arc(len * 0.47, h * 0.06, len * 0.035, 0.4, 2.4);
    ctx.stroke();
  }
  ctx.restore();
}
