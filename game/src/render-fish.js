// Drawing a fish so it looks like its species: body plan, pattern, fins and eye,
// all from the catalogue entry. One function, used for shadows, the fight and the catch card.

const SHAPES = {
  slim: { h: 0.30, tail: 0.34 },
  deep: { h: 0.46, tail: 0.24 },
  torpedo: { h: 0.38, tail: 0.36 },
  long: { h: 0.24, tail: 0.26 },
  eel: { h: 0.17, tail: 0.12 },
  round: { h: 0.78, tail: 0.20 },
  flat: { h: 0.52, tail: 0.42 },
};

function bodyPath(ctx, len, h, shape) {
  const nose = len * 0.5;
  const tailBase = -len * 0.5;
  ctx.beginPath();
  if (shape === 'flat') {
    ctx.moveTo(nose, 0);
    ctx.quadraticCurveTo(len * 0.1, -h * 0.62, tailBase, -h * 0.10);
    ctx.quadraticCurveTo(tailBase - len * 0.06, 0, tailBase, h * 0.10);
    ctx.quadraticCurveTo(len * 0.1, h * 0.62, nose, 0);
  } else if (shape === 'round') {
    ctx.ellipse(0, 0, len * 0.5, h * 0.52, 0, 0, Math.PI * 2);
  } else {
    ctx.moveTo(nose, 0);
    ctx.quadraticCurveTo(len * 0.18, -h * 0.58, tailBase, -h * 0.16);
    ctx.lineTo(tailBase, h * 0.16);
    ctx.quadraticCurveTo(len * 0.18, h * 0.58, nose, 0);
  }
  ctx.closePath();
}

function drawPattern(ctx, species, len, h, t) {
  ctx.save();
  bodyPath(ctx, len, h, species.shape);
  ctx.clip();
  // Belly light from below, back shade from above: cheap volume.
  const grad = ctx.createLinearGradient(0, -h * 0.6, 0, h * 0.6);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.62, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.fillRect(-len * 0.55, -h * 0.65, len * 1.1, h * 1.3);

  if (species.pattern === 'stripes') {
    ctx.fillStyle = 'rgba(20,34,52,0.35)';
    for (let i = 0; i < 6; i += 1) {
      const x = len * 0.34 - i * len * 0.13;
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.6);
      ctx.quadraticCurveTo(x - len * 0.05, 0, x, h * 0.6);
      ctx.lineTo(x - len * 0.045, h * 0.6);
      ctx.quadraticCurveTo(x - len * 0.095, 0, x - len * 0.045, -h * 0.6);
      ctx.fill();
    }
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    for (let i = 0; i < 26; i += 1) {
      const x = -len * 0.42 + ((i * 37) % 100) / 100 * len * 0.84;
      const y = (((i * 53) % 100) / 100 - 0.5) * h * 0.8;
      ctx.beginPath();
      ctx.arc(x, y, len * 0.016 + (i % 3) * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(255,240,200,0.35)';
    ctx.lineWidth = Math.max(1, len * 0.006);
    const r = len * 0.055;
    for (let row = -3; row <= 3; row += 1) {
      for (let col = 0; col < 9; col += 1) {
        const x = len * 0.36 - col * r * 1.35 + (row % 2) * r * 0.6;
        const y = row * r * 0.95;
        ctx.beginPath();
        ctx.arc(x, y, r, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
    }
  } else if (species.pattern === 'shine') {
    const sheen = ctx.createLinearGradient(-len * 0.5, 0, len * 0.5, 0);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.5 + Math.sin(t * 2.2) * 0.16, 'rgba(255,255,255,0.5)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(-len * 0.55, -h * 0.65, len * 1.1, h * 1.3);
  } else if (species.pattern === 'spikes') {
    ctx.strokeStyle = 'rgba(120,84,20,0.65)';
    ctx.lineWidth = Math.max(1.2, len * 0.008);
    for (let i = 0; i < 30; i += 1) {
      const a = (i / 30) * Math.PI * 2;
      const x = Math.cos(a) * len * 0.46;
      const y = Math.sin(a) * h * 0.48;
      ctx.beginPath();
      ctx.moveTo(x * 0.82, y * 0.82);
      ctx.lineTo(x * 1.08, y * 1.08);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Draw one fish centred at (x, y), head toward dir (1 right, -1 left).
 * opts: { silhouette, alpha, bend (tail sweep -1..1), glow }
 */
export function drawFish(ctx, species, x, y, len, dir, t, opts = {}) {
  const shape = SHAPES[species.shape] || SHAPES.slim;
  const h = len * shape.h;
  const bend = opts.bend ?? Math.sin(t * 6) * 0.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = opts.alpha ?? 1;
  if (species.glow && !opts.silhouette) {
    const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, len * 0.75);
    halo.addColorStop(0, species.glow + '55');
    halo.addColorStop(1, species.glow + '00');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, len * 0.75, 0, Math.PI * 2);
    ctx.fill();
  }

  const bodyCol = opts.silhouette ? 'rgba(8,22,38,0.82)' : species.body;
  const finCol = opts.silhouette ? 'rgba(8,22,38,0.82)' : species.fin;

  // Tail, swept by the swim bend.
  ctx.fillStyle = finCol;
  ctx.beginPath();
  const tx = -len * 0.48;
  const sweep = bend * h * 0.55;
  if (species.shape === 'flat') {
    ctx.moveTo(tx, 0);
    ctx.quadraticCurveTo(tx - len * 0.3, sweep - h * 0.08, tx - len * shape.tail, sweep);
    ctx.quadraticCurveTo(tx - len * 0.3, sweep + h * 0.08, tx, 0);
  } else if (species.shape === 'eel') {
    ctx.moveTo(tx, -h * 0.3);
    ctx.quadraticCurveTo(tx - len * 0.22, sweep, tx, h * 0.3);
    ctx.quadraticCurveTo(tx + len * 0.06, 0, tx, -h * 0.3);
  } else {
    ctx.moveTo(tx, 0);
    ctx.lineTo(tx - len * shape.tail, -h * 0.62 + sweep);
    ctx.quadraticCurveTo(tx - len * shape.tail * 0.55, sweep, tx - len * shape.tail, h * 0.62 + sweep);
    ctx.closePath();
  }
  ctx.fill();

  // Dorsal fin.
  if (species.shape !== 'eel' && species.shape !== 'flat') {
    ctx.beginPath();
    ctx.moveTo(len * 0.16, -h * 0.42);
    ctx.quadraticCurveTo(-len * 0.05, -h * 0.68, -len * 0.26, -h * 0.36);
    ctx.quadraticCurveTo(-len * 0.05, -h * 0.30, len * 0.16, -h * 0.42);
    ctx.fill();
  }

  if (opts.silhouette) {
    ctx.fillStyle = bodyCol;
    bodyPath(ctx, len, h, species.shape);
    ctx.fill();
  } else {
    drawPattern(ctx, species, len, h, t);
    ctx.strokeStyle = 'rgba(10,24,40,0.35)';
    ctx.lineWidth = Math.max(1, len * 0.006);
    bodyPath(ctx, len, h, species.shape);
    ctx.stroke();
  }

  // Pectoral fin, fluttering.
  ctx.fillStyle = finCol;
  ctx.save();
  ctx.translate(len * 0.14, h * 0.14);
  ctx.rotate(0.7 + Math.sin(t * 9) * 0.25);
  ctx.beginPath();
  ctx.ellipse(len * 0.055, 0, len * 0.06, h * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (!opts.silhouette) {
    // Gill curve and eye.
    ctx.strokeStyle = 'rgba(10,24,40,0.4)';
    ctx.lineWidth = Math.max(1, len * 0.007);
    ctx.beginPath();
    ctx.arc(len * 0.30, 0, h * 0.34, -1.1, 1.1);
    ctx.stroke();
    const eyeR = Math.max(2, len * 0.028);
    ctx.fillStyle = '#101c28';
    ctx.beginPath();
    ctx.arc(len * 0.36, -h * 0.14, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(len * 0.36 + eyeR * 0.35, -h * 0.14 - eyeR * 0.35, eyeR * 0.38, 0, Math.PI * 2);
    ctx.fill();
    // Mouth, a small knowing curve.
    ctx.strokeStyle = 'rgba(10,24,40,0.55)';
    ctx.beginPath();
    ctx.arc(len * 0.47, h * 0.05, len * 0.035, 0.4, 2.4);
    ctx.stroke();
    if (species.whiskers) {
      ctx.strokeStyle = 'rgba(230,228,240,0.75)';
      ctx.lineWidth = Math.max(1, len * 0.006);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.46, h * 0.08 * s);
        ctx.quadraticCurveTo(len * 0.62, h * 0.30 * s, len * 0.72, h * 0.16 * s + Math.sin(t * 3 + s) * 3);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

/** A junk catch: boot, can, bottle or kettle, drawn plainly and a little sadly. */
export function drawJunk(ctx, junkId, x, y, size, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 1.6) * 0.08);
  ctx.lineWidth = Math.max(2, size * 0.03);
  if (junkId === 'boot') {
    ctx.fillStyle = '#5a4632';
    ctx.beginPath();
    ctx.moveTo(-size * 0.18, -size * 0.5);
    ctx.lineTo(size * 0.14, -size * 0.5);
    ctx.lineTo(size * 0.14, size * 0.16);
    ctx.quadraticCurveTo(size * 0.52, size * 0.24, size * 0.52, size * 0.44);
    ctx.lineTo(-size * 0.18, size * 0.44);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3c2d1e';
    ctx.fillRect(-size * 0.2, size * 0.42, size * 0.74, size * 0.1);
  } else if (junkId === 'can') {
    ctx.fillStyle = '#9aa4ac';
    ctx.fillRect(-size * 0.26, -size * 0.42, size * 0.52, size * 0.84);
    ctx.fillStyle = '#c96f3b';
    ctx.fillRect(-size * 0.26, -size * 0.14, size * 0.52, size * 0.3);
    ctx.fillStyle = '#e8ecee';
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.42, size * 0.26, size * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (junkId === 'bottle') {
    ctx.fillStyle = 'rgba(90,160,140,0.75)';
    ctx.beginPath();
    ctx.moveTo(-size * 0.09, -size * 0.52);
    ctx.lineTo(size * 0.09, -size * 0.52);
    ctx.lineTo(size * 0.09, -size * 0.18);
    ctx.quadraticCurveTo(size * 0.3, -size * 0.02, size * 0.3, size * 0.2);
    ctx.lineTo(size * 0.3, size * 0.48);
    ctx.quadraticCurveTo(0, size * 0.56, -size * 0.3, size * 0.48);
    ctx.lineTo(-size * 0.3, size * 0.2);
    ctx.quadraticCurveTo(-size * 0.3, -size * 0.02, -size * 0.09, -size * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2e6c8';
    ctx.fillRect(-size * 0.16, size * 0.08, size * 0.32, size * 0.3);
  } else {
    ctx.fillStyle = '#b08a3e';
    ctx.beginPath();
    ctx.ellipse(0, size * 0.14, size * 0.4, size * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6a2a';
    ctx.beginPath();
    ctx.arc(0, -size * 0.12, size * 0.3, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#8a6a2a';
    ctx.beginPath();
    ctx.moveTo(size * 0.34, size * 0.02);
    ctx.lineTo(size * 0.62, -size * 0.22);
    ctx.lineTo(size * 0.5, size * 0.18);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
