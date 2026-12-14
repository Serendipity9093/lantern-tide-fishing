// Everything the player reads: the night clock, creel count, spot tabs, the power
// and tension meters, the catch card, and the log-and-shop panel that prices the night.

import { GEAR, SPECIES, SPOTS, rarityStars, speciesById } from './species.js';
import { clockLabel, creelTotals, neededPower, nightGrade, nightProgress, tensionCap } from './fishing.js';
import { drawFish, drawJunk } from './render-fish.js';
import { W } from './render-scene.js';

const INK = '#f6ead2';
const DIM = '#c9b892';
const GOLD = '#ffd76a';
const PANEL = 'rgba(16,28,46,0.88)';
const EDGE = 'rgba(255,214,150,0.35)';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = '600', font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function button(g, ctx, x, y, w, h, label, action, opts = {}) {
  const hover = g.mouse.x >= x && g.mouse.x <= x + w && g.mouse.y >= y && g.mouse.y <= y + h;
  ctx.fillStyle = opts.disabled ? 'rgba(70,80,96,0.55)' : hover ? 'rgba(255,190,90,0.92)' : 'rgba(255,214,150,0.16)';
  ctx.strokeStyle = opts.disabled ? 'rgba(160,170,185,0.4)' : EDGE;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 19, opts.disabled ? '#9aa6b5' : hover ? '#2c1e0c' : INK, 'center', '700');
  if (!opts.disabled) g.buttons.push({ x, y, w, h, action });
}

function drawTopBar(g, ctx) {
  panel(ctx, 18, 16, 1244, 58, 14);
  // Clock with a moon travelling its arc.
  text(ctx, `Night ${g.night}`, 40, 38, 17, DIM);
  text(ctx, clockLabel(g), 40, 60, 24, GOLD);
  const arcX = 168;
  ctx.strokeStyle = 'rgba(255,214,150,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(arcX + 52, 64, 32, Math.PI, 0);
  ctx.stroke();
  const p = nightProgress(g);
  const ma = Math.PI + p * Math.PI;
  ctx.fillStyle = '#fdf3d8';
  ctx.beginPath();
  ctx.arc(arcX + 52 + Math.cos(ma) * 32, 64 + Math.sin(ma) * 32, 6, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'dusk', arcX - 4, 62, 13, '#aebfd2', 'left', '400');
  text(ctx, 'dawn', arcX + 108, 62, 13, '#aebfd2', 'left', '400');

  // Spot tabs: where you fish decides what can bite.
  SPOTS.forEach((spot, i) => {
    const x = 330 + i * 196;
    const active = g.spot === i;
    ctx.fillStyle = active ? 'rgba(255,190,90,0.9)' : 'rgba(255,214,150,0.10)';
    ctx.strokeStyle = EDGE;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(x, 26, 184, 38, 9);
    ctx.fill();
    ctx.stroke();
    text(ctx, `${spot.key} · ${spot.name}`, x + 92, 46, 16.5, active ? '#2c1e0c' : INK, 'center', '700');
    g.buttons.push({ x, y: 26, w: 184, h: 38, action: `spot:${i}` });
  });

  const totals = creelTotals(g);
  text(ctx, `Creel ${totals.count} fish · ${totals.kg.toFixed(1)} kg · ${totals.value} shells`, 1240, 38, 18, INK, 'right', '700');
  text(ctx, `Purse ${g.coins} shells · caught tonight ${g.stats.caught}`, 1240, 60, 15, '#d8c9a8', 'right', '400');
}

function drawMiniLog(g, ctx) {
  if (g.panel || g.phase === 'title' || g.phase === 'summary') return;
  const x = 1018;
  const y = 92;
  panel(ctx, x, y, 244, 132, 12);
  text(ctx, 'Tonight\'s log', x + 16, y + 22, 16, GOLD, 'left', '700');
  text(ctx, 'L · log & shop', x + 228, y + 22, 12.5, '#aebfd2', 'right', '400');
  const rows = g.log.slice(0, 3);
  if (rows.length === 0) {
    text(ctx, 'Nothing landed yet.', x + 16, y + 56, 15, '#aebfd2', 'left', '400');
    text(ctx, 'The bay is listening.', x + 16, y + 80, 15, '#aebfd2', 'left', '400');
  }
  rows.forEach((row, i) => {
    const ry = y + 52 + i * 27;
    text(ctx, row.name, x + 16, ry, 15.5, INK, 'left', '600');
    text(ctx, `${row.kg.toFixed(2)} kg · ${row.kept ? row.value + ' sh' : 'released'}`, x + 228, ry, 14, '#d8c9a8', 'right', '400');
  });
}

function drawPowerMeter(g, ctx) {
  if (g.panel || (g.phase !== 'aim' && g.phase !== 'charge')) return;
  const x = 440;
  const y = 648;
  const w = 560;
  panel(ctx, x - 18, y - 30, w + 36, 62, 12);
  text(ctx, g.phase === 'charge' ? 'Release in the gold!' : 'Hold SPACE or mouse to charge the cast', x, y - 13, 15.5, '#d8c9a8', 'left', '600');
  if (g.wind !== 0) text(ctx, `wind ${g.wind > 0 ? '→'.repeat(g.wind) : '←'.repeat(-g.wind)}`, x + w, y - 13, 15, '#aebfd2', 'right', '600');
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(x, y + 2, w, 16, 8);
  ctx.fill();
  const need = neededPower(g);
  const band = 0.045 + g.gear.rod * 0.012;
  ctx.fillStyle = 'rgba(255,215,106,0.85)';
  ctx.fillRect(x + (need - band) * w, y + 2, band * 2 * w, 16);
  if (g.phase === 'charge') {
    const pw = Math.min(1, g.power);
    const inBand = Math.abs(g.power - need) <= band;
    ctx.fillStyle = inBand ? '#ffd76a' : g.power > 1 ? '#ff7a5c' : '#7fc8e8';
    ctx.beginPath();
    ctx.roundRect(x, y + 2, pw * w, 16, 8);
    ctx.fill();
  }
  text(ctx, SPOTS[g.spot].blurb, x, y + 30, 13.5, '#aebfd2', 'left', '400');
}

function drawFightMeters(g, ctx) {
  if (g.phase !== 'fight' || !g.fight) return;
  const f = g.fight;
  const cap = tensionCap(g);
  const x = 340;
  const y = 596;
  const w = 600;
  panel(ctx, x - 20, y - 44, w + 40, 118, 14);
  const surge = f.state === 'surge';
  const warn = f.state === 'warn';
  text(ctx, surge ? 'IT SURGES — EASE OFF!' : warn ? 'Tail flashing… it is about to run' : `${f.species.name} on the line — hold to reel, steer with A / D`,
    x, y - 24, 19, surge ? '#ff9a7a' : warn ? GOLD : INK, 'left', '700');
  text(ctx, rarityStars(f.species.rarity), x + w, y - 24, 18, GOLD, 'right', '400');

  // Tension: green sweet zone, red where lines go to die.
  text(ctx, 'LINE TENSION', x, y + 2, 12.5, '#aebfd2', 'left', '700');
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(x, y + 12, w, 18, 9);
  ctx.fill();
  ctx.fillStyle = 'rgba(110,220,160,0.4)';
  ctx.fillRect(x + w * 0.42, y + 12, w * 0.46, 18);
  ctx.fillStyle = 'rgba(255,90,70,0.45)';
  ctx.fillRect(x + w * 0.88, y + 12, w * 0.12, 18);
  const t01 = Math.min(1, f.tension / cap);
  ctx.fillStyle = t01 > 0.88 ? '#ff5a46' : t01 > 0.68 ? '#ffb36b' : '#7fe0b0';
  ctx.beginPath();
  ctx.roundRect(x, y + 12, t01 * w, 18, 9);
  ctx.fill();

  // Distance to the pier and the fish's remaining strength.
  text(ctx, 'DISTANCE', x, y + 46, 12.5, '#aebfd2', 'left', '700');
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(x + 150, y + 38, w - 150, 13, 7);
  ctx.fill();
  ctx.fillStyle = '#7fc8e8';
  ctx.beginPath();
  ctx.roundRect(x + 150, y + 38, Math.min(1, f.dist) * (w - 150), 13, 7);
  ctx.fill();
  text(ctx, 'FISH STRENGTH', x, y + 66, 12.5, '#aebfd2', 'left', '700');
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(x + 150, y + 58, w - 150, 13, 7);
  ctx.fill();
  ctx.fillStyle = '#e88ab0';
  ctx.beginPath();
  ctx.roundRect(x + 150, y + 58, f.stamina * (w - 150), 13, 7);
  ctx.fill();
}

function drawWaitHint(g, ctx) {
  if (g.phase !== 'wait') return;
  const label = g.bite && g.bite.state === 'take'
    ? 'NOW! Strike!'
    : g.bite && g.bite.state === 'nibble'
      ? 'A nibble… wait for the plunge'
      : 'Something is nosing at the bait…';
  const w = 460;
  panel(ctx, 640 - w / 2, 92, w, 46, 12);
  text(ctx, label, 640, 116, 20, g.bite && g.bite.state === 'take' ? GOLD : INK, 'center', '700');
}

function drawMessageAndFloaters(g, ctx) {
  if (g.message && g.t < g.message.until && !g.panel) {
    ctx.font = '600 19px Georgia, serif';
    const w = Math.min(920, ctx.measureText(g.message.text).width + 56);
    panel(ctx, 640 - w / 2, 140, w, 46, 12);
    text(ctx, g.message.text, 640, 164, 19, INK, 'center', '600');
  }
  for (const f of g.floaters) {
    const k = (g.t - f.born) / f.life;
    ctx.globalAlpha = 1 - k * k;
    text(ctx, f.text, f.x, f.y - k * 46, f.size, f.color, 'center', '800');
    ctx.globalAlpha = 1;
  }
}

function drawCatchCard(g, ctx) {
  if (g.phase !== 'catch' || !g.catchCard) return;
  const c = g.catchCard;
  ctx.fillStyle = 'rgba(5,12,24,0.45)';
  ctx.fillRect(0, 0, W, 720);
  const x = 340;
  const y = 108;
  const w = 600;
  const h = 486;
  panel(ctx, x, y, w, h, 20);
  const species = speciesById(c.speciesId);
  text(ctx, c.junk ? 'NOT A FISH, EXACTLY' : c.trophy ? 'TROPHY CATCH!' : 'LANDED!', 640, y + 44, 21, GOLD, 'center', '800');
  if (species) drawFish(ctx, species, 640, y + 172, 252, 1, g.t, { bend: Math.sin(g.t * 5) * 0.4 });
  else drawJunk(ctx, c.speciesId, 640, y + 172, 130, g.t);
  text(ctx, c.name, 640, y + 268, 40, INK, 'center', '800');
  if (!c.junk) text(ctx, rarityStars(c.rarity), 640, y + 302, 24, GOLD, 'center', '400');
  const facts = c.junk
    ? `${c.kg.toFixed(1)} kg · worth ${c.value} shells`
    : `${c.kg.toFixed(2)} kg · ${c.cm} cm · worth ${c.value} shells`;
  text(ctx, facts, 640, y + 334, 21, '#d8c9a8', 'center', '600');
  text(ctx, `"${c.note}"`, 640, y + 364, 16.5, '#aebfd2', 'center', '400');
  if (c.isNew) {
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.roundRect(640 - 118, y + 68, 236, 32, 16);
    ctx.fill();
    text(ctx, 'NEW SPECIES IN THE LOG', 640, y + 85, 15, '#2c1e0c', 'center', '800');
  }
  text(ctx, `${c.at} · ${c.spot} · creel holds ${g.creel.length}`, 640, y + 390, 15, '#aebfd2', 'center', '400');
  button(g, ctx, x + 56, y + h - 76, 228, 52, `Keep it  (Enter)`, 'keep', { size: 19 });
  button(g, ctx, x + w - 284, y + h - 76, 228, 52, 'Release  (R)', 'release', { size: 19 });
}

function drawShopPanel(g, ctx) {
  if (g.panel !== 'shop') return;
  ctx.fillStyle = 'rgba(5,12,24,0.55)';
  ctx.fillRect(0, 0, W, 720);
  const x = 92;
  const y = 92;
  const w = 1096;
  const h = 548;
  panel(ctx, x, y, w, h, 20);
  text(ctx, 'The Log & the Tackle Shop', x + 36, y + 42, 30, GOLD, 'left', '800');
  text(ctx, `Purse ${g.coins} shells · ${clockLabel(g)} · the clock waits while you shop`, x + w - 36, y + 42, 17, '#d8c9a8', 'right', '600');

  // Left: species log, silhouettes for the ones still out there.
  const lx = x + 36;
  text(ctx, `SPECIES LOG — ${g.seen.size} of ${SPECIES.length} landed`, lx, y + 84, 15, '#aebfd2', 'left', '700');
  SPECIES.forEach((sp, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = lx + col * 262;
    const cy = y + 118 + row * 52;
    const known = g.seen.has(sp.id);
    drawFish(ctx, sp, cx + 44, cy, sp.shape === 'round' ? 56 : 72, 1, g.t, known ? {} : { silhouette: true, alpha: 0.55 });
    text(ctx, known ? sp.name : '???', cx + 96, cy - 9, 16, known ? INK : '#7d8ea3', 'left', '700');
    text(ctx, known ? rarityStars(sp.rarity) : 'not yet landed', cx + 96, cy + 13, 13, known ? GOLD : '#7d8ea3', 'left', '400');
  });
  const totals = creelTotals(g);
  text(ctx, `Creel: ${totals.count} fish · ${totals.kg.toFixed(1)} kg`, lx, y + h - 88, 17, INK, 'left', '700');
  button(g, ctx, lx, y + h - 66, 300, 48, totals.count ? `Sell the creel · +${totals.value} shells` : 'Creel is empty', 'sell', { disabled: totals.count === 0 });

  // Right: gear tracks.
  const rx = x + 596;
  text(ctx, 'GEAR — better tackle, braver fish', rx, y + 84, 15, '#aebfd2', 'left', '700');
  GEAR.forEach((track, i) => {
    const gy = y + 112 + i * 92;
    const tier = g.gear[track.id];
    text(ctx, track.name, rx, gy + 14, 19, INK, 'left', '800');
    text(ctx, track.tiers[tier], rx + 92, gy + 14, 17, GOLD, 'left', '600');
    text(ctx, track.blurb, rx, gy + 38, 14.5, '#aebfd2', 'left', '400');
    for (let pip = 0; pip < 4; pip += 1) {
      ctx.fillStyle = pip <= tier ? GOLD : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(rx + 10 + pip * 24, gy + 60, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (tier < 3) {
      const price = track.prices[tier + 1];
      button(g, ctx, rx + 300, gy + 8, 164, 50, `${track.tiers[tier + 1]} · ${price}`, `buy:${track.id}`, { size: 15.5, disabled: g.coins < price });
    } else {
      text(ctx, 'Finest there is', rx + 382, gy + 34, 15, '#aebfd2', 'center', '600');
    }
  });
  button(g, ctx, x + w - 236, y + h - 66, 200, 48, 'Back to the pier (L)', 'close-panel', { size: 16.5 });
}

function drawTitle(g, ctx) {
  if (g.phase !== 'title') return;
  ctx.fillStyle = 'rgba(5,12,24,0.38)';
  ctx.fillRect(0, 0, W, 720);
  text(ctx, 'LANTERN TIDE', 640, 168, 84, '#ffe9b0', 'center', '800');
  text(ctx, 'One night on the pier · dusk to dawn', 640, 222, 24, INK, 'center', '600');
  const lines = [
    'Aim with the mouse. Hold and release to cast — land in the gold.',
    'Nibbles lie. When the bobber plunges and the ! flashes, strike.',
    'Hold to reel, ease off when the tail flashes and it surges, steer with A / D.',
    'Three spots, thirteen species, one creel. Sell the catch, buy better gear,',
    'and see what the night was worth when dawn comes.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 292 + i * 34, 20, '#e6dcc2', 'center', '500'));
  button(g, ctx, 640 - 170, 500, 340, 64, 'Start fishing', 'start', { size: 26 });
  text(ctx, '1 / 2 / 3 spots · L log & shop · M mute · keyboard and mouse', 640, 606, 16, '#aebfd2', 'center', '400');
  if (g.best) text(ctx, `Best ever: ${g.best.name}, ${g.best.kg.toFixed(2)} kg · ${g.seen.size} species in the log`, 640, 640, 16, '#d8c9a8', 'center', '600');
}

function drawSummary(g, ctx) {
  if (g.phase !== 'summary') return;
  ctx.fillStyle = 'rgba(5,12,24,0.5)';
  ctx.fillRect(0, 0, W, 720);
  const totals = creelTotals(g);
  const worth = g.stats.nightValue;
  const { grade, word } = nightGrade(worth);
  const x = 330;
  const y = 96;
  const w = 620;
  const h = 520;
  panel(ctx, x, y, w, h, 20);
  text(ctx, 'DAWN — WHAT THE NIGHT WAS WORTH', 640, y + 46, 20, GOLD, 'center', '800');
  text(ctx, grade, 640, y + 128, 96, '#ffe9b0', 'center', '800');
  text(ctx, word, 640, y + 186, 20, INK, 'center', '600');
  const rows = [
    ['Fish landed', `${g.stats.caught} (${g.stats.released} released)`],
    ['Casts', `${g.stats.casts}`],
    ['Escaped / snapped lines', `${g.stats.escaped} / ${g.stats.snapped}`],
    ['Creel still unsold', `${totals.count} fish · ${totals.value} shells`],
    ['Night\'s catch value', `${worth} shells`],
    ['Purse', `${g.coins} shells`],
    ['Species in the log', `${g.seen.size} of ${SPECIES.length}`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 238 + i * 34;
    text(ctx, label, x + 64, ry, 18, '#d8c9a8', 'left', '500');
    text(ctx, value, x + w - 64, ry, 18, INK, 'right', '700');
  });
  button(g, ctx, 640 - 300, y + h - 72, 284, 52, 'Sell up & shop (L)', 'open-shop', { size: 18 });
  button(g, ctx, 640 + 16, y + h - 72, 284, 52, 'Fish tomorrow night', 'next-night', { size: 18 });
}

/** All reading matter, drawn over the scene. Rebuilds the click targets each frame. */
export function drawHud(g, ctx) {
  g.buttons = [];
  if (g.phase !== 'title') drawTopBar(g, ctx);
  drawMiniLog(g, ctx);
  drawPowerMeter(g, ctx);
  drawFightMeters(g, ctx);
  drawWaitHint(g, ctx);
  drawMessageAndFloaters(g, ctx);
  drawCatchCard(g, ctx);
  drawShopPanel(g, ctx);
  drawTitle(g, ctx);
  drawSummary(g, ctx);
  if (g.muted) text(ctx, 'muted (M)', 1246, 700, 14, '#aebfd2', 'right', '400');
}
