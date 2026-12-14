// Screenshot scenes behind ?shot=cover|catch|shop|bite. Each one puts a real session
// into a moment the game genuinely reaches — mid-fight, a trophy card, the shop at
// midnight, the instant of the take — then freezes it for the camera.

import { WATER_Y, splash, sparkle } from './fishing.js';
import { speciesById } from './species.js';

function stockCreel(g, entries) {
  g.creel = entries.map(([id, kg, value]) => ({
    speciesId: id, name: speciesById(id).name, kg, cm: 40, value, rarity: speciesById(id).rarity, junk: false,
  }));
  g.log = entries.slice().reverse().map(([id, kg, value], i) => ({
    name: speciesById(id).name, kg, value, rarity: speciesById(id).rarity,
    kept: true, at: ['21:04', '20:31', '19:52', '19:15'][i] || '18:40', spot: 'Deep Channel',
  }));
  g.stats.caught = entries.length;
  g.stats.nightValue = entries.reduce((s, e) => s + e[2], 0);
}

export function stageShot(g, name) {
  g.frozen = true;
  g.t = 42.6;
  if (name === 'cover') {
    // The whole game in one frame: moonlit water, taut line, a big fish in the air,
    // the creel counted up top and the log pricing the night at the side.
    g.phase = 'fight';
    g.spot = 2;
    g.clockMin = 21 * 60 + 48;
    g.coins = 214;
    g.gear = { rod: 2, line: 2, bait: 1, lantern: 2 };
    stockCreel(g, [['mackerel', 1.42, 34], ['perch', 0.86, 15], ['carp', 3.1, 50], ['dace', 0.94, 24], ['puffer', 1.35, 51], ['loach', 1.72, 59]]);
    const species = speciesById('seabass');
    g.bobber = { x: 902, y: WATER_Y };
    g.fight = {
      species,
      rolled: { speciesId: 'seabass', name: species.name, kg: 7.4, cm: 78, value: 355, trophy: false, rarity: 4 },
      dist: 0.3, tension: 82, stamina: 0.44, state: 'surge', stateT: 0.6,
      runDir: 1, rodLean: 0.8, x: 668, y: WATER_Y - 66, leapT: 0.4, reelClickT: 0,
    };
    splash(g, 668, WATER_Y, 34, 170);
    splash(g, 902, WATER_Y, 12, 90);
    g.floaters.push({ x: 668, y: WATER_Y - 168, text: 'OPAL SEABASS!', color: '#ffd76a', size: 34, born: g.t - 0.25, life: 1.6 });
  } else if (name === 'catch') {
    g.phase = 'catch';
    g.spot = 1;
    g.clockMin = 5 * 60 + 12 + 24 * 60;
    g.coins = 342;
    g.gear = { rod: 2, line: 2, bait: 2, lantern: 2 };
    stockCreel(g, [['perch', 0.7, 13], ['carp', 2.4, 38], ['catfish', 5.2, 114], ['dace', 1.1, 29], ['eel', 3.3, 145], ['puffer', 1.6, 61], ['mackerel', 1.2, 29], ['loach', 2.0, 68]]);
    const species = speciesById('aurora');
    g.catchCard = {
      speciesId: 'aurora', name: species.name, kg: 11.86, cm: 92, value: 1708,
      trophy: true, rarity: 5, isNew: true, junk: false, note: species.note,
      at: '05:12', spot: 'Reed Beds',
    };
    sparkle(g, 640, 276, 40);
  } else if (name === 'shop') {
    g.phase = 'aim';
    g.panel = 'shop';
    g.spot = 1;
    g.clockMin = 23 * 60 + 40;
    g.coins = 386;
    g.gear = { rod: 2, line: 1, bait: 2, lantern: 1 };
    g.seen = new Set(['sprat', 'perch', 'carp', 'mackerel', 'dace', 'catfish', 'puffer', 'loach', 'eel']);
    stockCreel(g, [['catfish', 6.4, 141], ['eel', 2.8, 123], ['puffer', 1.9, 72], ['dace', 0.8, 21], ['perch', 1.02, 18]]);
  } else if (name === 'bite') {
    // Last light in the shallows, the bobber plunging, the fish right under it.
    g.phase = 'wait';
    g.spot = 0;
    g.clockMin = 18 * 60 + 42;
    g.coins = 96;
    g.gear = { rod: 1, line: 1, bait: 1, lantern: 1 };
    stockCreel(g, [['sprat', 0.22, 3], ['perch', 0.64, 12]]);
    g.bobber = { x: 848, y: WATER_Y };
    g.baitY = WATER_Y + 88;
    const species = speciesById('carp');
    g.shadow = {
      species, junk: null, x: 826, y: g.baitY, state: 'circle', t: 0.4, wait: 3,
      nibblesLeft: 0, len: 118,
    };
    g.bite = { state: 'take', t: 0.8 };
    splash(g, 848, WATER_Y, 20, 110);
    g.floaters.push({ x: 892, y: WATER_Y - 66, text: '!', color: '#ffd76a', size: 52, born: g.t - 0.1, life: 1.6 });
  }
  return g;
}
