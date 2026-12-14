// Lantern Tide: one night on the pier, dusk to dawn. Boot, input and the frame loop.
// The rules live in fishing.js, the catalogue in species.js, the painting in render-*.js.

import { SoundBank } from './audio.js';
import {
  beginCharge, buyGear, createSession, releaseCast, say, sellCreel, settleCatch,
  startNextNight, tryHook, updateSession,
} from './fishing.js';
import { drawScene } from './render-scene.js';
import { drawHud } from './render-hud.js';
import { stageShot } from './shots.js';

const SAVE_KEY = 'lantern-tide-save-v1';

function loadSave() {
  const fresh = { coins: 40, gear: { rod: 0, line: 0, bait: 0, lantern: 0 }, seen: [], best: null, nights: 0 };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return fresh;
    const parsed = JSON.parse(raw);
    return { ...fresh, ...parsed, gear: { ...fresh.gear, ...(parsed.gear || {}) } };
  } catch {
    return fresh;
  }
}

function storeSave(g) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      coins: g.coins, gear: g.gear, seen: [...g.seen], best: g.best,
      nights: g.phase === 'summary' ? g.night : g.night - 1,
    }));
  } catch {
    // Private mode or a full store: the night still plays, it just is not remembered.
  }
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const sound = new SoundBank();
const g = createSession(loadSave());
g.mouse = { x: 640, y: 360, down: false };
g.buttons = [];
g.muted = false;

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(g, shot);

const keys = new Set();
let saveTimer = 0;

function announce(text) {
  status.textContent = text;
}

function pressAction() {
  sound.wake();
  if (g.panel || g.phase === 'title' || g.phase === 'catch' || g.phase === 'summary') return;
  if (g.phase === 'aim') beginCharge(g);
  else if (g.phase === 'wait') tryHook(g, sound);
}

function releaseAction() {
  if (g.phase === 'charge') releaseCast(g, sound);
}

function runButton(action) {
  sound.wake();
  if (action === 'start') {
    g.phase = 'aim';
    say(g, 'Dusk. The lanterns are lit and the bay is waking up. Aim, hold, release.', 3.6);
    announce('Fishing started. Aim with the mouse, hold and release to cast.');
  } else if (action.startsWith('spot:')) {
    if (g.phase === 'aim' || g.phase === 'title') {
      g.spot = Number(action.slice(5));
      sound.nibble();
    } else say(g, 'Land this one first — then move spots.', 2);
  } else if (action === 'keep') {
    settleCatch(g, true, sound);
    storeSave(g);
  } else if (action === 'release') {
    settleCatch(g, false, sound);
    storeSave(g);
  } else if (action === 'sell') {
    const got = sellCreel(g, sound);
    if (got) say(g, `Sold for ${got} shells. The shopkeeper nods at the big one.`, 2.6);
    storeSave(g);
  } else if (action.startsWith('buy:')) {
    buyGear(g, action.slice(4), sound);
    storeSave(g);
  } else if (action === 'close-panel') {
    g.panel = null;
  } else if (action === 'open-shop') {
    g.panel = 'shop';
  } else if (action === 'next-night') {
    storeSave(g);
    startNextNight(g);
    say(g, `Night ${g.night}. Same pier, new luck.`, 3);
  }
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * 1280,
    y: (event.clientY - rect.top) / rect.height * 720,
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = canvasPoint(event);
  g.mouse.x = p.x;
  g.mouse.y = p.y;
  if (g.phase === 'aim' || g.phase === 'charge') {
    g.aimX = Math.min(1210, Math.max(470, p.x));
  }
});

canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPoint(event);
  g.mouse.x = p.x;
  g.mouse.y = p.y;
  g.mouse.down = true;
  const hit = g.buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) {
    runButton(hit.action);
    return;
  }
  pressAction();
});

window.addEventListener('pointerup', () => {
  g.mouse.down = false;
  releaseAction();
});

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  keys.add(key);
  sound.wake();
  if (key === ' ' || key === 'enter') {
    event.preventDefault();
    if (g.phase === 'title') runButton('start');
    else if (g.phase === 'catch' && key === 'enter') runButton('keep');
    else if (key === ' ') pressAction();
  } else if (key === 'r' && g.phase === 'catch') runButton('release');
  else if (key === '1' || key === '2' || key === '3') runButton(`spot:${Number(key) - 1}`);
  else if (key === 'l' || key === 'tab') {
    event.preventDefault();
    if (g.phase !== 'title' && g.phase !== 'catch' && g.phase !== 'fight') {
      g.panel = g.panel === 'shop' ? null : 'shop';
    }
  } else if (key === 'escape') g.panel = null;
  else if (key === 'm') g.muted = sound.toggleMute();
});

window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key);
  if (key === ' ') releaseAction();
});

function readInput() {
  const steer = (keys.has('a') || keys.has('arrowleft') ? -1 : 0) + (keys.has('d') || keys.has('arrowright') ? 1 : 0);
  return { reel: keys.has(' ') || g.mouse.down, steer };
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!g.frozen) {
    updateSession(g, dt, readInput(), sound);
    saveTimer += dt;
    if (saveTimer > 5) {
      saveTimer = 0;
      storeSave(g);
    }
  }
  ctx.save();
  if (g.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  }
  drawScene(ctx, g);
  ctx.restore();
  drawHud(g, ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
