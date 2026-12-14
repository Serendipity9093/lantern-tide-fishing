// The bay at night: sky that turns from ember dusk to moonlit dark to first light,
// layered water, the pier and its lanterns, and the angler whose rod tells the fight.

import { PIER_EDGE, ROD_TIP, WATER_Y, nightProgress } from './fishing.js';
import { SPOTS, speciesById } from './species.js';
import { drawFish } from './render-fish.js';

export const W = 1280;
export const H = 720;

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function mix(a, b, k) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(v + (cb[i] - v) * k)).join(',')})`;
}

/** Palette keyframes: dusk, deep night, dawn. Everything in the scene reads from these. */
export function palette(g) {
  const p = nightProgress(g);
  const seg = p < 0.5 ? [p * 2, 0] : [(p - 0.5) * 2, 1];
  const stops = [
    { skyTop: '#2c3e63', skyMid: '#7a5a78', skyLow: '#e8875a', seaTop: '#3d6a7d', seaDeep: '#17384a', glow: '#ffb36b' },
    { skyTop: '#0a1630', skyMid: '#16294d', skyLow: '#2c4a6b', seaTop: '#1d4258', seaDeep: '#081c2c', glow: '#ffd76a' },
    { skyTop: '#33507a', skyMid: '#8a7a92', skyLow: '#f2b183', seaTop: '#4a7d8c', seaDeep: '#1d4254', glow: '#ffd9a0' },
  ];
  const a = stops[seg[1]];
  const b = stops[seg[1] + 1];
  const out = {};
  for (const key of Object.keys(a)) out[key] = mix(a[key], b[key], seg[0]);
  out.nightness = 1 - Math.abs(p - 0.5) * 2;
  return out;
}

const STARS = Array.from({ length: 150 }, (_, i) => ({
  x: ((i * 173) % 1280) + ((i * 31) % 17),
  y: ((i * 97) % 330) + 8,
  r: 0.7 + (i % 4) * 0.45,
  tw: (i % 9) * 0.7,
}));

function drawSky(ctx, g, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  if (pal.nightness > 0.08) {
    for (const s of STARS) {
      const a = pal.nightness * (0.45 + 0.55 * Math.abs(Math.sin(g.t * 0.9 + s.tw)));
      ctx.fillStyle = `rgba(255,248,225,${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The moon crosses the sky as the night does.
  const p = nightProgress(g);
  const moonX = 430 + p * 660;
  const moonY = 292 - Math.sin(p * Math.PI) * 205;
  const halo = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 130);
  halo.addColorStop(0, 'rgba(255,240,200,0.5)');
  halo.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fdf3d8';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(210,190,150,0.5)';
  for (const [dx, dy, r] of [[-11, -6, 7], [9, 8, 5], [13, -13, 4], [-4, 15, 4]]) {
    ctx.beginPath();
    ctx.arc(moonX + dx, moonY + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far headland and a small lighthouse, blinking its slow warning.
  ctx.fillStyle = 'rgba(16,30,52,0.85)';
  ctx.beginPath();
  ctx.moveTo(880, WATER_Y);
  ctx.quadraticCurveTo(1020, WATER_Y - 96, 1160, WATER_Y - 58);
  ctx.quadraticCurveTo(1240, WATER_Y - 38, 1280, WATER_Y - 30);
  ctx.lineTo(1280, WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8ddc8';
  ctx.fillRect(1146, WATER_Y - 118, 17, 62);
  ctx.fillStyle = '#b84a3a';
  ctx.fillRect(1146, WATER_Y - 100, 17, 11);
  ctx.fillRect(1146, WATER_Y - 78, 17, 11);
  const blink = Math.pow(Math.max(0, Math.sin(g.t * 0.8)), 6);
  if (blink > 0.03) {
    const beam = ctx.createRadialGradient(1154, WATER_Y - 126, 2, 1154, WATER_Y - 126, 90);
    beam.addColorStop(0, `rgba(255,230,160,${(0.85 * blink).toFixed(3)})`);
    beam.addColorStop(1, 'rgba(255,230,160,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.arc(1154, WATER_Y - 126, 90, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(1154, WATER_Y - 126, 5, 0, Math.PI * 2);
  ctx.fill();

  // Low clouds drifting through the colour.
  ctx.fillStyle = 'rgba(24,36,62,0.35)';
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 330 + g.t * (4 + i)) % 1500) - 120;
    const cy = 70 + i * 52;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 130, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 70, cy + 8, 90, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return { moonX, moonY };
}

function drawWater(ctx, g, pal, moon) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, pal.seaTop);
  grad.addColorStop(1, pal.seaDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Moon glitter: a shimmering path under the moon.
  for (let i = 0; i < 46; i += 1) {
    const y = WATER_Y + 8 + i * 5.6;
    const spread = 14 + i * 2.6;
    const x = moon.moonX + Math.sin(g.t * 1.7 + i * 1.93) * spread * 0.55;
    const w = 12 + ((i * 29) % 34) + i * 0.7;
    ctx.fillStyle = `rgba(255,240,200,${(0.16 - i * 0.0022).toFixed(3)})`;
    ctx.fillRect(x - w / 2, y, w, 2.2);
  }

  // Lantern light spilling from the pier.
  const spill = ctx.createRadialGradient(300, WATER_Y + 6, 10, 300, WATER_Y + 6, 330);
  spill.addColorStop(0, 'rgba(255,190,100,0.30)');
  spill.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = spill;
  ctx.beginPath();
  ctx.ellipse(300, WATER_Y + 40, 330, 92, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wave lines, two depths, always moving.
  for (let row = 0; row < 9; row += 1) {
    const y = WATER_Y + 16 + row * 27;
    ctx.strokeStyle = `rgba(200,230,245,${0.10 - row * 0.007})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) {
      const yy = y + Math.sin(x * 0.018 + g.t * (1.1 + row * 0.12) + row * 1.7) * 3.2;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Underwater depth shading so deep fish read as deep.
  const deep = ctx.createLinearGradient(0, WATER_Y + 90, 0, H);
  deep.addColorStop(0, 'rgba(4,16,30,0)');
  deep.addColorStop(1, 'rgba(4,16,30,0.55)');
  ctx.fillStyle = deep;
  ctx.fillRect(0, WATER_Y + 90, W, H - WATER_Y - 90);

  // Spot dressing: reeds at the beds, a channel buoy in the deep, lily pads in the shallows.
  const spot = SPOTS[g.spot].id;
  if (spot === 'reeds') {
    for (let i = 0; i < 42; i += 1) {
      const x = 470 + ((i * 61) % 740);
      const hgt = 66 + ((i * 37) % 74);
      const sway = Math.sin(g.t * 1.3 + i) * 5;
      ctx.strokeStyle = i % 3 ? 'rgba(38,84,58,0.9)' : 'rgba(62,116,72,0.9)';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y + 26);
      ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y - hgt * 0.55, x + sway, WATER_Y - hgt);
      ctx.stroke();
      if (i % 4 === 0) {
        ctx.fillStyle = '#6a4a2c';
        ctx.beginPath();
        ctx.ellipse(x + sway, WATER_Y - hgt - 8, 4.5, 13, sway * 0.02, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (spot === 'deep') {
    const bx = 1052;
    const by = WATER_Y + Math.sin(g.t * 1.6) * 4;
    ctx.fillStyle = '#b84a3a';
    ctx.beginPath();
    ctx.moveTo(bx - 20, by + 8);
    ctx.lineTo(bx + 20, by + 8);
    ctx.lineTo(bx + 9, by - 26);
    ctx.lineTo(bx - 9, by - 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2e6c8';
    ctx.fillRect(bx - 14, by - 8, 28, 7);
    const pulse = 0.35 + 0.65 * Math.pow(Math.max(0, Math.sin(g.t * 2.2)), 4);
    ctx.fillStyle = `rgba(255,90,70,${pulse.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(bx, by - 33, 5.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    for (let i = 0; i < 9; i += 1) {
      const x = 520 + ((i * 149) % 640);
      const y = WATER_Y + 12 + ((i * 41) % 44);
      ctx.fillStyle = 'rgba(52,110,70,0.85)';
      ctx.beginPath();
      ctx.ellipse(x, y, 30, 7.5, 0, 0.35, Math.PI * 2 - 0.35);
      ctx.lineTo(x, y);
      ctx.fill();
      if (i % 3 === 0) {
        ctx.fillStyle = '#f2b8c8';
        for (let p = 0; p < 5; p += 1) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(a) * 5, y - 5 + Math.sin(a) * 3, 5, 3, a, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
}

function drawPier(ctx, g) {
  const deckY = WATER_Y - 26;
  // Posts going down into the dark.
  ctx.fillStyle = '#2c2016';
  for (const x of [36, 128, 220, 312]) {
    ctx.fillRect(x, deckY, 17, H - deckY);
    ctx.fillStyle = 'rgba(255,200,130,0.10)';
    ctx.fillRect(x, deckY, 4, H - deckY);
    ctx.fillStyle = '#2c2016';
  }
  // Deck planks.
  ctx.fillStyle = '#5a4230';
  ctx.fillRect(0, deckY, PIER_EDGE + 14, 17);
  ctx.fillStyle = '#6d5138';
  ctx.fillRect(0, deckY, PIER_EDGE + 14, 5);
  ctx.strokeStyle = 'rgba(30,20,12,0.55)';
  ctx.lineWidth = 2;
  for (let x = 34; x < PIER_EDGE + 14; x += 42) {
    ctx.beginPath();
    ctx.moveTo(x, deckY + 1);
    ctx.lineTo(x, deckY + 16);
    ctx.stroke();
  }
  // Crates, a bucket, and the creel basket waiting for fish.
  ctx.fillStyle = '#7a5c3a';
  ctx.fillRect(52, deckY - 42, 46, 42);
  ctx.strokeStyle = 'rgba(40,26,14,0.6)';
  ctx.strokeRect(52, deckY - 42, 46, 42);
  ctx.beginPath();
  ctx.moveTo(52, deckY - 42);
  ctx.lineTo(98, deckY);
  ctx.moveTo(98, deckY - 42);
  ctx.lineTo(52, deckY);
  ctx.stroke();
  ctx.fillStyle = '#8a6a42';
  ctx.beginPath();
  ctx.moveTo(118, deckY - 34);
  ctx.lineTo(162, deckY - 34);
  ctx.lineTo(156, deckY);
  ctx.lineTo(124, deckY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(52,36,18,0.7)';
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(118 + i * 2, deckY - 34 + i * 9);
    ctx.lineTo(162 - i * 2, deckY - 34 + i * 9);
    ctx.stroke();
  }
  if (g.creel.length > 0) {
    const top = speciesById(g.creel[g.creel.length - 1].speciesId);
    if (top) drawFish(ctx, top, 140, deckY - 38, 52, 1, g.t, { bend: Math.sin(g.t * 7) * 0.7 });
  }

  // Lantern posts: the light the game is named for. Brighter lantern gear, wider pools.
  const lanternReach = 120 + g.gear.lantern * 46;
  for (const x of [86, 300]) {
    ctx.fillStyle = '#241a10';
    ctx.fillRect(x - 3, deckY - 128, 6, 128);
    ctx.fillRect(x - 3, deckY - 128, 26, 5);
    const lx = x + 20;
    const ly = deckY - 104;
    const flicker = 0.9 + Math.sin(g.t * 9 + x) * 0.05 + Math.sin(g.t * 23 + x) * 0.05;
    const halo = ctx.createRadialGradient(lx, ly, 4, lx, ly, lanternReach);
    halo.addColorStop(0, `rgba(255,196,100,${(0.5 * flicker).toFixed(3)})`);
    halo.addColorStop(1, 'rgba(255,196,100,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(lx, ly, lanternReach, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1c140c';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(lx - 11, ly - 15, 22, 30);
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(lx - 8, ly - 12, 16, 24);
    ctx.fillStyle = '#fff6da';
    ctx.beginPath();
    ctx.ellipse(lx, ly + 2, 4.6, 8 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c140c';
    ctx.beginPath();
    ctx.moveTo(lx - 14, ly - 15);
    ctx.lineTo(lx + 14, ly - 15);
    ctx.lineTo(lx, ly - 26);
    ctx.closePath();
    ctx.fill();
  }
}

/** The angler: a small figure in a yellow raincoat, rod bending with the fight. Returns the rod tip. */
export function drawAngler(ctx, g) {
  const deckY = WATER_Y - 26;
  const x = 248;
  const feetY = deckY;
  const lean = g.fight ? g.fight.rodLean * 7 + Math.min(10, g.fight.tension * 0.05) : g.phase === 'charge' ? -g.power * 9 : 0;
  const hipY = feetY - 52;
  const shoulderX = x + lean;
  const shoulderY = feetY - 96;

  // Legs and boots.
  ctx.strokeStyle = '#31435c';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, hipY);
  ctx.lineTo(x - 13, feetY - 4);
  ctx.moveTo(x + 4, hipY);
  ctx.lineTo(x + 17, feetY - 4);
  ctx.stroke();
  ctx.fillStyle = '#1e2a3a';
  ctx.fillRect(x - 24, feetY - 7, 22, 7);
  ctx.fillRect(x + 8, feetY - 7, 22, 7);

  // Raincoat body.
  ctx.fillStyle = '#e8b23e';
  ctx.beginPath();
  ctx.moveTo(shoulderX - 17, shoulderY);
  ctx.quadraticCurveTo(shoulderX - 21, hipY + 8, x - 15, hipY + 14);
  ctx.lineTo(x + 19, hipY + 14);
  ctx.quadraticCurveTo(shoulderX + 20, hipY, shoulderX + 16, shoulderY);
  ctx.quadraticCurveTo(shoulderX, shoulderY - 9, shoulderX - 17, shoulderY);
  ctx.fill();
  ctx.fillStyle = 'rgba(150,100,20,0.45)';
  ctx.fillRect(shoulderX - 2, shoulderY + 4, 4, 48);

  // Head, sou'wester hat, a face in profile watching the bobber.
  const headX = shoulderX + 3;
  const headY = shoulderY - 20;
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(headX, headY, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d99a2e';
  ctx.beginPath();
  ctx.ellipse(headX - 1, headY - 9, 23, 6.5, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(headX - 1, headY - 10, 13.5, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#22303f';
  ctx.beginPath();
  ctx.arc(headX + 8, headY - 1, 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Rod: a tapered curve from the hands, bent by charge, cast or tension.
  const handX = shoulderX + 24;
  const handY = shoulderY + 26;
  let bend = 0;
  if (g.phase === 'charge') bend = -g.power * 46;
  else if (g.phase === 'cast') bend = 30;
  else if (g.fight) bend = 14 + g.fight.tension * 0.42;
  else if (g.phase === 'wait') bend = 7 + Math.sin(g.t * 1.8) * 2;
  const tipX = ROD_TIP.x + (g.fight ? g.fight.rodLean * 26 : 0);
  const tipY = ROD_TIP.y + bend * 0.55;
  const ctrlX = (handX + tipX) / 2 + 16;
  const ctrlY = Math.min(handY, tipY) - 52 + bend;
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(handX - 26, handY + 13);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,220,190,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(handX - 26, handY + 11);
  ctx.quadraticCurveTo(ctrlX, ctrlY - 2, tipX, tipY - 1);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#8a94a2';
  ctx.beginPath();
  ctx.arc(handX - 4, handY + 13, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a5566';
  ctx.beginPath();
  ctx.arc(handX - 4, handY + 13, 3.4, 0, Math.PI * 2);
  ctx.fill();

  // Arms to the rod.
  ctx.strokeStyle = '#e8b23e';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 10, shoulderY + 10);
  ctx.quadraticCurveTo(shoulderX + 30, shoulderY + 30, handX, handY);
  ctx.stroke();
  ctx.strokeStyle = '#d99a2e';
  ctx.beginPath();
  ctx.moveTo(shoulderX + 4, shoulderY + 14);
  ctx.quadraticCurveTo(shoulderX + 18, shoulderY + 42, handX - 14, handY + 9);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(handX, handY, 5.5, 0, Math.PI * 2);
  ctx.fill();

  return { tipX, tipY };
}

function drawLine(ctx, g, tip) {
  const tension01 = g.fight ? Math.min(1, g.fight.tension / (100 + g.gear.line * 20)) : 0;
  const hot = tension01 > 0.78;
  ctx.strokeStyle = hot ? 'rgba(255,120,90,0.95)' : 'rgba(240,246,250,0.8)';
  ctx.lineWidth = hot ? 2.2 : 1.5;

  if (g.phase === 'wait' && g.bobber) {
    const dip = g.bite && g.bite.state === 'take' ? 13 : g.bite && g.bite.state === 'nibble' ? 5 : Math.sin(g.t * 2.4) * 2.4;
    const bx = g.bobber.x;
    const by = WATER_Y + dip;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + bx) / 2, Math.max(tip.tipY, by) + 66, bx, by - 6);
    ctx.stroke();
    // Leader down to the bait, and the bait itself, glowing faintly.
    ctx.strokeStyle = 'rgba(220,238,248,0.45)';
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.sin(g.t * 1.6) * 5, g.baitY);
    ctx.stroke();
    const baitGlow = ctx.createRadialGradient(bx, g.baitY, 1, bx, g.baitY, 26 + g.gear.bait * 9);
    baitGlow.addColorStop(0, 'rgba(255,220,150,0.75)');
    baitGlow.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = baitGlow;
    ctx.beginPath();
    ctx.arc(bx, g.baitY, 26 + g.gear.bait * 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe2a0';
    ctx.beginPath();
    ctx.arc(bx, g.baitY, 3.6, 0, Math.PI * 2);
    ctx.fill();
    drawBobber(ctx, bx, by, g);
  } else if (g.phase === 'cast' && g.bobber) {
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + g.bobber.x) / 2, Math.min(tip.tipY, g.bobber.y) - 30, g.bobber.x, g.bobber.y);
    ctx.stroke();
    drawBobber(ctx, g.bobber.x, g.bobber.y, g);
  } else if (g.phase === 'fight' && g.fight) {
    const f = g.fight;
    const sag = (1 - tension01) * 90;
    const shakeX = tension01 > 0.6 ? Math.sin(g.t * 46) * (tension01 - 0.6) * 9 : 0;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + f.x) / 2 + shakeX, (tip.tipY + f.y) / 2 + sag, f.x + f.species.rarity * 4, f.y - 6);
    ctx.stroke();
  } else if (g.phase === 'aim' || g.phase === 'charge') {
    // Aim marker: where you want it to land, with a soft ring on the water.
    const ax = g.aimX;
    const pulse = 1 + Math.sin(g.t * 3.4) * 0.08;
    ctx.strokeStyle = 'rgba(255,217,138,0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 7]);
    ctx.beginPath();
    ctx.ellipse(ax, WATER_Y + 7, 42 * pulse, 10 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,217,138,0.9)';
    ctx.beginPath();
    ctx.arc(ax, WATER_Y + 7, 3, 0, Math.PI * 2);
    ctx.fill();
    // The lure dangles from the rod tip while you judge the cast.
    const sway = Math.sin(g.t * 2.1) * 7;
    ctx.strokeStyle = 'rgba(240,246,250,0.65)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.lineTo(tip.tipX + 16 + sway, tip.tipY + 54);
    ctx.stroke();
    drawBobber(ctx, tip.tipX + 16 + sway, tip.tipY + 60, g);
  }
}

function drawBobber(ctx, x, y, g) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(g.t * 2.6 + x * 0.01) * 0.16);
  ctx.fillStyle = '#f4f0e6';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d84a3a';
  ctx.beginPath();
  ctx.arc(0, 0, 9, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-1.6, -19, 3.2, 12);
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(0, -20, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCreatures(ctx, g) {
  // Ambient small fish cruising the shallows, so the water is never empty.
  for (let i = 0; i < 5; i += 1) {
    const speed = 14 + i * 5;
    const x = ((i * 317 + g.t * speed) % 1500) - 110;
    const y = WATER_Y + 58 + i * 36 + Math.sin(g.t * 1.4 + i * 2) * 9;
    const sp = speciesById(['sprat', 'dace', 'perch', 'mackerel', 'sprat'][i]);
    drawFish(ctx, sp, x, y, 44 + i * 7, 1, g.t + i, { silhouette: true, alpha: 0.34 });
  }

  if (g.phase === 'wait' && g.shadow && g.shadow.species) {
    const s = g.shadow;
    const dir = s.state === 'leave' ? s.leaveDir : (g.bobber.x >= s.x ? 1 : -1);
    drawFish(ctx, s.species, s.x, s.y, s.len, dir, g.t, { silhouette: true, alpha: 0.78 });
    if (g.bite && g.bite.state === 'take') {
      ctx.strokeStyle = 'rgba(255,215,106,0.8)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(g.bobber.x, WATER_Y + 6, 30 + Math.sin(g.t * 18) * 5, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  if (g.phase === 'fight' && g.fight) {
    const f = g.fight;
    const len = 92 + Math.cbrt(f.rolled.kg) * 62;
    const dir = f.x > 560 ? -1 : 1;
    const bend = Math.sin(g.t * (7 + f.stamina * 5)) * (0.35 + f.stamina * 0.65);
    drawFish(ctx, f.species, f.x, f.y, len, dir, g.t, { bend });
    if (f.state === 'warn') {
      // The tell: tail flashes pale a breath before the surge.
      ctx.fillStyle = `rgba(255,240,200,${0.35 + 0.4 * Math.abs(Math.sin(g.t * 16))})`;
      ctx.beginPath();
      ctx.arc(f.x - dir * len * 0.62, f.y, 17, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawParticles(ctx, g) {
  for (const r of g.ripples) {
    const k = (g.t - r.born) / r.life;
    ctx.strokeStyle = `rgba(210,238,250,${(0.5 * (1 - k)).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 8 + r.max * k, (8 + r.max * k) * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of g.particles) {
    const k = 1 - (g.t - p.born) / p.life;
    ctx.fillStyle = p.kind === 'spark' ? `rgba(255,217,106,${k.toFixed(3)})` : `rgba(215,240,252,${(k * 0.9).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fireflies over the reeds, motes in the lantern light.
  for (let i = 0; i < 16; i += 1) {
    const x = 120 + ((i * 211) % 1040) + Math.sin(g.t * 0.7 + i * 2.4) * 26;
    const y = 330 + ((i * 67) % 120) + Math.cos(g.t * 0.9 + i * 1.7) * 16;
    const a = 0.25 + 0.55 * Math.abs(Math.sin(g.t * 1.3 + i * 2.1));
    ctx.fillStyle = `rgba(255,230,150,${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The whole scene, back to front. HUD and panels are drawn over this. */
export function drawScene(ctx, g) {
  const pal = palette(g);
  const moon = drawSky(ctx, g, pal);
  drawWater(ctx, g, pal, moon);
  drawCreatures(ctx, g);
  drawPier(ctx, g);
  const tip = drawAngler(ctx, g);
  drawLine(ctx, g, tip);
  drawParticles(ctx, g);
}
