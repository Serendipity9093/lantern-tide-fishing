// The rules of a night's fishing: casting, reading the bite, the fight on the line,
// and what the catch is worth. Rendering reads this state; it never changes it.

import { GEAR, JUNK, SPOTS, pickSpecies, rollCatch } from './species.js';

export const WATER_Y = 452;
export const PIER_EDGE = 336;
export const ROD_TIP = { x: 356, y: 292 };

export function createSession(save) {
  return {
    t: 0,
    phase: 'title', // title | aim | charge | cast | wait | fight | catch | summary
    panel: null, // null | 'shop'
    night: save.nights + 1,
    clockMin: 18 * 60, // 18:00, runs to 30:00 (06:00)
    coins: save.coins,
    gear: { ...save.gear },
    creel: [],
    log: [],
    seen: new Set(save.seen),
    best: save.best,
    spot: 0,
    aimX: 820,
    power: 0,
    wind: 0,
    bobber: null,
    shadow: null,
    bite: null,
    fight: null,
    catchCard: null,
    particles: [],
    ripples: [],
    floaters: [],
    message: null,
    shake: 0,
    stats: { casts: 0, caught: 0, escaped: 0, snapped: 0, released: 0, nightValue: 0 },
    rng: Math.random,
  };
}

export function clockHour(g) {
  return (g.clockMin / 60) % 24;
}

export function clockLabel(g) {
  const h = Math.floor(g.clockMin / 60) % 24;
  const m = Math.floor(g.clockMin % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** 0 at dusk (18:00), 0.5 at midnight, 1 at dawn (06:00). Drives sky, moon and species. */
export function nightProgress(g) {
  return Math.min(1, Math.max(0, (g.clockMin - 18 * 60) / (12 * 60)));
}

export function say(g, text, seconds = 2.6) {
  g.message = { text, until: g.t + seconds };
}

export function floater(g, x, y, text, color = '#ffe9b0', size = 26) {
  g.floaters.push({ x, y, text, color, size, born: g.t, life: 1.6 });
}

export function splash(g, x, y, count = 22, spread = 130) {
  for (let i = 0; i < count; i += 1) {
    const a = -Math.PI / 2 + (g.rng() - 0.5) * 1.5;
    const v = spread * (0.35 + g.rng() * 0.85);
    g.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      born: g.t, life: 0.55 + g.rng() * 0.5, size: 1.6 + g.rng() * 2.6, kind: 'drop',
    });
  }
  g.ripples.push({ x, y: WATER_Y + 4, born: g.t, life: 1.8, max: 90 + count * 2 });
}

export function sparkle(g, x, y, count = 26) {
  for (let i = 0; i < count; i += 1) {
    const a = g.rng() * Math.PI * 2;
    const v = 30 + g.rng() * 120;
    g.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      born: g.t, life: 0.7 + g.rng() * 0.7, size: 1.6 + g.rng() * 2.4, kind: 'spark',
    });
  }
}

export function creelTotals(g) {
  return {
    count: g.creel.length,
    kg: g.creel.reduce((s, c) => s + c.kg, 0),
    value: g.creel.reduce((s, c) => s + c.value, 0),
  };
}

// ---- Casting -----------------------------------------------------------------

export function neededPower(g) {
  return Math.min(1, Math.max(0.08, (g.aimX - 440) / 800));
}

export function beginCharge(g) {
  if (g.phase !== 'aim' || g.panel) return false;
  g.phase = 'charge';
  g.power = 0;
  return true;
}

export function releaseCast(g, sound) {
  if (g.phase !== 'charge') return;
  const landingX = Math.min(1228, Math.max(452, 440 + g.power * 800 + g.wind * 26));
  const accuracy = Math.abs(landingX - g.aimX);
  g.bobber = {
    x: ROD_TIP.x, y: ROD_TIP.y, fromX: ROD_TIP.x, fromY: ROD_TIP.y,
    toX: landingX, t: 0, dur: 0.55 + g.power * 0.45, pinpoint: accuracy < 26 + g.gear.rod * 10,
  };
  g.phase = 'cast';
  g.stats.casts += 1;
  sound.cast();
}

function landBobber(g, sound) {
  const spot = SPOTS[g.spot];
  g.bobber.y = WATER_Y;
  g.baitY = WATER_Y + 34 + spot.depth * 168;
  splash(g, g.bobber.x, WATER_Y, g.bobber.pinpoint ? 30 : 18);
  sound.splash(false);
  if (g.bobber.pinpoint) floater(g, g.bobber.x, WATER_Y - 64, 'PINPOINT!', '#ffd76a', 24);
  g.phase = 'wait';
  scheduleVisitor(g);
}

/** Something out there notices the bait. Lantern and a pinpoint cast shorten the wait. */
function scheduleVisitor(g) {
  const species = pickSpecies(SPOTS[g.spot].id, clockHour(g), g.gear.bait, g.rng);
  const junk = g.rng() < Math.max(0.03, 0.09 - g.gear.bait * 0.018);
  const wait = (2.6 + g.rng() * 4.2) * (1 - g.gear.lantern * 0.14) * (g.bobber.pinpoint ? 0.62 : 1);
  g.shadow = {
    species, junk: junk ? JUNK[Math.floor(g.rng() * JUNK.length)] : null,
    x: g.bobber.x + (g.rng() < 0.5 ? -1 : 1) * (260 + g.rng() * 200),
    y: g.baitY + (g.rng() - 0.5) * 40,
    state: 'approach', t: 0, wait,
    nibblesLeft: 1 + Math.floor(g.rng() * 3),
    len: species ? 54 + species.rarity * 16 + g.rng() * 30 : 44,
  };
  g.bite = { state: 'none', t: 0 };
}

// ---- Waiting and the bite ------------------------------------------------------

export function updateWait(g, dt, sound) {
  const s = g.shadow;
  if (!s) return;
  s.t += dt;
  const baitX = g.bobber.x;
  if (s.state === 'approach') {
    const speed = 105;
    const dx = baitX - s.x;
    s.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * dt);
    s.y += (g.baitY - s.y) * dt * 1.4;
    if (Math.abs(dx) < 46 && s.t > s.wait * 0.55) {
      s.state = 'circle';
      s.t = 0;
    }
  } else if (s.state === 'circle') {
    s.x = baitX + Math.sin(s.t * 1.7) * 52;
    s.y = g.baitY + Math.cos(s.t * 2.3) * 13;
    if (s.t > 0.9 + g.rng() * dt * 2) {
      s.t = 0;
      if (s.nibblesLeft > 0) {
        s.nibblesLeft -= 1;
        g.bite = { state: 'nibble', t: 0.42 };
        sound.nibble();
        floater(g, baitX + 26, WATER_Y - 42, '…', '#cfe6f2', 30);
        g.ripples.push({ x: baitX, y: WATER_Y + 4, born: g.t, life: 1.1, max: 44 });
      } else {
        g.bite = { state: 'take', t: s.species && s.species.rarity >= 4 ? 0.78 : 1.0 };
        sound.take();
        splash(g, baitX, WATER_Y, 16, 100);
        floater(g, baitX + 30, WATER_Y - 58, '!', '#ffd76a', 46);
      }
    }
  } else if (s.state === 'leave') {
    s.x += s.leaveDir * 190 * dt;
    s.y += 26 * dt;
    if (s.t > 1.5) {
      g.shadow = null;
      g.bite = { state: 'none', t: 0 };
      scheduleVisitor(g);
    }
  }
  if (g.bite && g.bite.t > 0) {
    g.bite.t -= dt;
    if (g.bite.t <= 0) {
      if (g.bite.state === 'take') {
        say(g, 'It spat the bait. Watch for the plunge — that is the real take.');
        g.stats.escaped += 1;
        scareVisitor(g);
      }
      g.bite = { state: 'none', t: 0 };
    }
  }
}

function scareVisitor(g) {
  if (!g.shadow) return;
  g.shadow.state = 'leave';
  g.shadow.t = 0;
  g.shadow.leaveDir = g.shadow.x < g.bobber.x ? -1 : 1;
}

/** The strike: on the take it hooks; on a nibble it teaches; on nothing it just splashes. */
export function tryHook(g, sound) {
  if (g.phase !== 'wait' || !g.shadow) return;
  if (g.bite.state === 'take') {
    sound.hook();
    if (g.shadow.junk) {
      landJunk(g, sound);
    } else {
      startFight(g);
    }
  } else if (g.bite.state === 'nibble') {
    say(g, 'Too soon — that was only a nibble. Wait for the bobber to plunge.');
    scareVisitor(g);
    g.bite = { state: 'none', t: 0 };
  } else {
    splash(g, g.bobber.x, WATER_Y, 8, 70);
    say(g, 'Nothing there yet. Let it come to the bait.', 1.8);
  }
}

// ---- The fight -----------------------------------------------------------------

function startFight(g) {
  const species = g.shadow.species;
  const rolled = rollCatch(species, g.rng);
  g.fight = {
    species, rolled,
    dist: 0.72 + g.rng() * 0.2,
    tension: 34,
    stamina: 1,
    state: 'calm', // calm | warn | surge
    stateT: 1.6 + g.rng() * 1.8,
    runDir: g.rng() < 0.5 ? -1 : 1,
    rodLean: 0,
    x: g.bobber.x, y: g.baitY,
    leapT: 0,
    reelClickT: 0,
  };
  g.shadow = null;
  g.bite = null;
  g.phase = 'fight';
  g.shake = Math.max(g.shake, 5);
  floater(g, g.bobber.x, WATER_Y - 84, 'HOOKED!', '#ffd76a', 34);
}

export function tensionCap(g) {
  return 100 + g.gear.line * 20;
}

/**
 * Reel to close distance, ease to shed tension. A surge is telegraphed: the fish
 * flashes its tail and the line sings — reeling through it is how lines snap.
 * Steering the rod toward the run (A/D) bleeds tension; against it, tension climbs.
 */
export function updateFight(g, dt, input, sound) {
  const f = g.fight;
  if (!f) return;
  const cap = tensionCap(g);
  f.stateT -= dt;
  if (f.stateT <= 0) {
    if (f.state === 'calm') {
      f.state = 'warn';
      f.stateT = 0.65;
      f.runDir = g.rng() < 0.5 ? -1 : 1;
    } else if (f.state === 'warn') {
      f.state = 'surge';
      f.stateT = 0.9 + g.rng() * 0.7;
      splash(g, f.x, WATER_Y, 14, 110);
      sound.splash(false);
    } else {
      f.state = 'calm';
      f.stateT = (1.5 + g.rng() * 1.9) * (0.55 + f.stamina * 0.7);
    }
  }

  f.rodLean += ((input.steer || 0) - f.rodLean) * Math.min(1, dt * 7);
  const steeringWell = Math.sign(f.rodLean) === f.runDir && Math.abs(f.rodLean) > 0.35;
  const steeringBad = Math.sign(f.rodLean) === -f.runDir && Math.abs(f.rodLean) > 0.35;
  const strength = f.species.fight * (0.55 + f.rolled.kg / 14);

  if (input.reel) {
    const reelRate = (0.115 + g.gear.rod * 0.022) * (1.25 - f.stamina * 0.55);
    f.dist -= reelRate * dt;
    let gain = 13 + strength * 11;
    if (f.state === 'surge') gain += 46 * strength;
    if (steeringWell) gain *= 0.55;
    if (steeringBad) gain *= 1.5;
    f.tension += gain * dt;
    f.reelClickT -= dt;
    if (f.reelClickT <= 0) {
      f.reelClickT = 0.09;
      sound.reelClick();
    }
    // A fish held in the sweet zone tires; a slack line lets it recover.
    if (f.tension > cap * 0.42 && f.tension < cap * 0.88) f.stamina -= dt * 0.055 / strength;
  } else {
    f.tension -= 42 * dt;
    if (f.state === 'surge') f.dist += 0.085 * strength * dt;
    else f.dist += 0.012 * dt;
    f.stamina += dt * 0.012;
  }
  f.tension = Math.max(4, f.tension);
  f.stamina = Math.min(1, Math.max(0.08, f.stamina));
  sound.setCreak(f.tension / cap);

  // Where the fish is drawn: distance pulls it toward the pier, runs swing it sideways.
  const homeX = 470;
  const farX = g.bobber ? g.bobber.x : 900;
  const runSwing = f.state === 'calm' ? Math.sin(g.t * 1.4) * 26 : f.runDir * 74;
  f.x += ((homeX + (farX - homeX) * f.dist + runSwing) - f.x) * Math.min(1, dt * 3.2);
  const depthY = WATER_Y + 40 + SPOTS[g.spot].depth * 150;
  f.leapT = Math.max(0, f.leapT - dt);
  if (f.dist < 0.34 && f.state === 'surge' && f.leapT <= 0 && g.rng() < dt * 0.9) {
    f.leapT = 0.72;
    splash(g, f.x, WATER_Y, 26, 150);
    sound.splash(true);
  }
  const leapY = f.leapT > 0 ? Math.sin((0.72 - f.leapT) / 0.72 * Math.PI) * -118 : 0;
  f.y += ((depthY + Math.sin(g.t * 2.6) * 12 + leapY) - f.y) * Math.min(1, dt * 6);

  if (f.tension >= cap) {
    sound.setCreak(0);
    sound.snap();
    g.stats.snapped += 1;
    g.shake = 9;
    say(g, `The line snapped! A ${f.species.name} keeps your ${GEAR[2].tiers[g.gear.bait]}. Ease off when it surges.`, 3.4);
    endFight(g);
  } else if (f.dist <= 0.015) {
    landFish(g, sound);
  } else if (f.dist >= 1.18) {
    sound.setCreak(0);
    g.stats.escaped += 1;
    say(g, `It ran to the channel and shook the hook. Keep some pressure on.`, 3.2);
    endFight(g);
  }
}

function endFight(g) {
  g.fight = null;
  g.bobber = null;
  g.phase = g.clockMin >= 30 * 60 ? 'summary' : 'aim';
  g.wind = Math.round((g.rng() * 2 - 1) * 2);
}

function landFish(g, sound) {
  const f = g.fight;
  sound.setCreak(0);
  sound.fanfare(f.species.rarity);
  splash(g, 452, WATER_Y, 34, 170);
  sparkle(g, 452, WATER_Y - 70, 22 + f.species.rarity * 8);
  g.shake = 6;
  const isNew = !g.seen.has(f.species.id);
  g.catchCard = { ...f.rolled, isNew, junk: false, note: f.species.note, at: clockLabel(g), spot: SPOTS[g.spot].name };
  g.phase = 'catch';
  g.fight = null;
  g.bobber = null;
}

function landJunk(g, sound) {
  const junk = g.shadow.junk;
  sound.splash(true);
  splash(g, 452, WATER_Y, 20, 120);
  g.catchCard = {
    speciesId: junk.id, name: junk.name, kg: junk.kg, cm: 0, value: junk.value,
    trophy: false, rarity: 0, isNew: false, junk: true, note: junk.note,
    at: clockLabel(g), spot: SPOTS[g.spot].name,
  };
  g.shadow = null;
  g.bite = null;
  g.phase = 'catch';
  g.bobber = null;
}

/** Keep it for the shop, or release it: a released fish still fills the log and pays in luck. */
export function settleCatch(g, keep, sound) {
  const c = g.catchCard;
  if (!c) return;
  g.stats.caught += 1;
  if (!c.junk) g.seen.add(c.speciesId);
  if (keep) {
    g.creel.push(c);
    g.stats.nightValue += c.value;
    sound.coin();
  } else {
    g.stats.released += 1;
    const luck = Math.max(1, Math.round(c.value * 0.25));
    g.coins += luck;
    floater(g, 640, 300, `Released · +${luck} shells of luck`, '#bfe8dd', 24);
    splash(g, 470, WATER_Y, 18, 120);
  }
  g.log.unshift({ name: c.name, kg: c.kg, value: c.value, rarity: c.rarity, kept: keep, at: c.at, spot: c.spot });
  if (!c.junk && (!g.best || c.kg > g.best.kg)) g.best = { name: c.name, kg: c.kg };
  g.catchCard = null;
  g.phase = g.clockMin >= 30 * 60 ? 'summary' : 'aim';
  g.wind = Math.round((g.rng() * 2 - 1) * 2);
}

// ---- Shop and the end of the night ----------------------------------------------

export function sellCreel(g, sound) {
  const totals = creelTotals(g);
  if (totals.count === 0) {
    sound.denied();
    return 0;
  }
  g.coins += totals.value;
  g.creel = [];
  sound.coin();
  return totals.value;
}

export function buyGear(g, gearId, sound) {
  const track = GEAR.find((t) => t.id === gearId);
  const tier = g.gear[gearId];
  if (!track || tier >= 3) return false;
  const price = track.prices[tier + 1];
  if (g.coins < price) {
    sound.denied();
    say(g, `Not enough shells for the ${track.tiers[tier + 1]} — sell the creel first.`, 2.4);
    return false;
  }
  g.coins -= price;
  g.gear[gearId] = tier + 1;
  sound.buy();
  say(g, `${track.tiers[tier + 1]} fitted. ${track.blurb}`, 2.6);
  return true;
}

export function nightGrade(value) {
  if (value >= 900) return { grade: 'S', word: 'A legendary night' };
  if (value >= 550) return { grade: 'A', word: 'The pier talks about nights like this' };
  if (value >= 320) return { grade: 'B', word: 'A fine night\'s fishing' };
  if (value >= 150) return { grade: 'C', word: 'Supper, and a little over' };
  return { grade: 'D', word: 'The fish won tonight' };
}

export function updateSession(g, dt, input, sound) {
  g.t += dt;
  g.shake = Math.max(0, g.shake - dt * 22);
  g.particles = g.particles.filter((p) => g.t - p.born < p.life);
  for (const p of g.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.kind === 'drop' ? 520 : -30) * dt;
  }
  g.ripples = g.ripples.filter((r) => g.t - r.born < r.life);
  g.floaters = g.floaters.filter((f) => g.t - f.born < f.life);

  const fishing = ['aim', 'charge', 'cast', 'wait', 'fight'].includes(g.phase);
  if (fishing && !g.panel) {
    g.clockMin += dt * 1.2; // one real second is 1.2 minutes of night
    if (g.clockMin >= 30 * 60 && g.phase === 'aim') g.phase = 'summary';
  }

  if (g.phase === 'charge') {
    g.power = Math.min(1.12, g.power + dt / 1.15);
  } else if (g.phase === 'cast' && g.bobber) {
    const b = g.bobber;
    b.t += dt / b.dur;
    const k = Math.min(1, b.t);
    b.x = b.fromX + (b.toX - b.fromX) * k;
    b.y = b.fromY + (WATER_Y - b.fromY) * k - Math.sin(k * Math.PI) * (150 + g.power * 90);
    if (k >= 1) landBobber(g, sound);
  } else if (g.phase === 'wait') {
    updateWait(g, dt, sound);
  } else if (g.phase === 'fight') {
    updateFight(g, dt, input, sound);
  }
}

export function startNextNight(g) {
  g.night += 1;
  g.clockMin = 18 * 60;
  g.creel = [];
  g.log = [];
  g.stats = { casts: 0, caught: 0, escaped: 0, snapped: 0, released: 0, nightValue: 0 };
  g.phase = 'aim';
  g.panel = null;
  g.wind = Math.round((g.rng() * 2 - 1) * 2);
}
