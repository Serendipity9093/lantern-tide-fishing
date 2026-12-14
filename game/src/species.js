// The bay's catalogue: every species, where and when it feeds, what it is worth,
// and the palette and pattern the renderer draws it with. Spots and gear live here too,
// so balance is one file a designer can read top to bottom.

export const SPOTS = [
  { id: 'shallows', name: 'Lantern Shallows', key: '1', depth: 0.32, blurb: 'Warm water by the pier lamps. Small, eager fish.' },
  { id: 'reeds', name: 'Reed Beds', key: '2', depth: 0.55, blurb: 'Weed and shadow. Patient fish, better prices.' },
  { id: 'deep', name: 'Deep Channel', key: '3', depth: 0.86, blurb: 'Cold and dark. The big ones cruise here after midnight.' },
];

// hours are [from, to] on a 24h clock, wrapping past midnight; the night runs 18:00 to 06:00.
export const SPECIES = [
  { id: 'sprat', name: 'Glass Sprat', spots: ['shallows'], hours: [17, 23], rarity: 1, kg: [0.08, 0.35], pricePerKg: 14, fight: 0.25,
    body: '#bfe3ea', belly: '#f4fbff', fin: '#7fb8c9', pattern: 'shine', shape: 'slim', note: 'So clear you can read the lantern through it.' },
  { id: 'perch', name: 'Reed Perch', spots: ['reeds', 'shallows'], hours: [17, 2], rarity: 1, kg: [0.3, 1.1], pricePerKg: 18, fight: 0.45,
    body: '#7fae56', belly: '#e8e3b0', fin: '#d97b3f', pattern: 'stripes', shape: 'deep', note: 'Orange fins, bad temper, excellent supper.' },
  { id: 'carp', name: 'Ember Carp', spots: ['shallows', 'reeds'], hours: [17, 22], rarity: 2, kg: [1.2, 4.5], pricePerKg: 16, fight: 0.7,
    body: '#c96f3b', belly: '#f2c184', fin: '#8a3f22', pattern: 'scales', shape: 'deep', note: 'Glows like a coal when the sun goes down.' },
  { id: 'mackerel', name: 'Silver Mackerel', spots: ['deep', 'shallows'], hours: [17, 21], rarity: 2, kg: [0.5, 1.8], pricePerKg: 24, fight: 0.85,
    body: '#5d84a6', belly: '#eef4f8', fin: '#33506b', pattern: 'stripes', shape: 'slim', note: 'Runs in silver schools at last light.' },
  { id: 'dace', name: 'Moon Dace', spots: ['reeds', 'deep'], hours: [20, 4], rarity: 2, kg: [0.4, 1.4], pricePerKg: 26, fight: 0.6,
    body: '#a9b8d8', belly: '#f6f8ff', fin: '#6d80ad', pattern: 'spots', shape: 'slim', note: 'Only feeds when the moon is on the water.' },
  { id: 'catfish', name: 'Bramble Catfish', spots: ['reeds'], hours: [21, 5], rarity: 3, kg: [2.5, 9], pricePerKg: 22, fight: 1.15,
    body: '#5b5a72', belly: '#b9b4c9', fin: '#3c3a52', pattern: 'plain', shape: 'deep', whiskers: true, note: 'Whiskers like bramble thorns. Mind your fingers.' },
  { id: 'puffer', name: 'Lantern Puffer', spots: ['shallows', 'reeds'], hours: [19, 3], rarity: 3, kg: [0.6, 2.2], pricePerKg: 38, fight: 0.5,
    body: '#e8c85a', belly: '#fff3c4', fin: '#c99a2e', pattern: 'spikes', shape: 'round', glow: '#ffd76a', note: 'Inflates and lights up. The dock kids love it.' },
  { id: 'loach', name: 'Cinder Loach', spots: ['deep'], hours: [22, 5], rarity: 3, kg: [0.8, 2.6], pricePerKg: 34, fight: 0.8,
    body: '#4a3a3a', belly: '#8a6a5a', fin: '#2c2020', pattern: 'spots', shape: 'long', note: 'Black as a cinder, warm as one too. Nobody knows why.' },
  { id: 'eel', name: 'Moon Eel', spots: ['deep', 'reeds'], hours: [23, 5], rarity: 4, kg: [1.5, 5.5], pricePerKg: 44, fight: 1.3,
    body: '#7d9bb8', belly: '#dfeaf4', fin: '#4d6a88', pattern: 'shine', shape: 'eel', note: 'A ribbon of moonlight that fights like a rope.' },
  { id: 'seabass', name: 'Opal Seabass', spots: ['deep'], hours: [0, 6], rarity: 4, kg: [3, 10], pricePerKg: 48, fight: 1.45,
    body: '#8fa8b8', belly: '#f2f6f4', fin: '#5a7284', pattern: 'scales', shape: 'deep', glow: '#bfe8dd', note: 'Opal sheen, dawn hunter, worth the wait.' },
  { id: 'skate', name: 'Velvet Skate', spots: ['deep'], hours: [21, 4], rarity: 4, kg: [4, 13], pricePerKg: 40, fight: 1.5,
    body: '#6a5a7d', belly: '#cfc4dd', fin: '#463a56', pattern: 'spots', shape: 'flat', note: 'Flies through the channel on velvet wings.' },
  { id: 'aurora', name: 'Aurora Carp', spots: ['reeds'], hours: [3, 6], rarity: 5, kg: [5, 14], pricePerKg: 90, fight: 1.7,
    body: '#e8a83e', belly: '#ffe9b0', fin: '#b86a1e', pattern: 'scales', shape: 'deep', glow: '#ffcf6a', note: 'Gold at first light. One a season, if you are lucky.' },
  { id: 'tuna', name: 'Starfall Tuna', spots: ['deep'], hours: [2, 6], rarity: 5, kg: [9, 26], pricePerKg: 85, fight: 2.0,
    body: '#33506e', belly: '#e8eef4', fin: '#c9a83e', pattern: 'stripes', shape: 'torpedo', note: 'It fell out of the sky, the old fishers swear. It fights like it.' },
];

export const JUNK = [
  { id: 'boot', name: 'Old Boot', kg: 0.9, value: 1, note: 'Left foot. Someone out there hops.' },
  { id: 'can', name: 'Tin Can', kg: 0.2, value: 1, note: 'Still smells of peaches.' },
  { id: 'bottle', name: 'Message Bottle', kg: 0.4, value: 12, note: 'The note reads: "The big one feeds at dawn. — M."' },
  { id: 'kettle', name: 'Brass Kettle', kg: 1.6, value: 9, note: 'Polished by the tide. The shop will take it.' },
];

// Four upgrade tracks, three tiers each. Tier 0 is what you start the first night with.
export const GEAR = [
  { id: 'rod', name: 'Rod', tiers: ['Bamboo Pole', 'Glass Rod', 'Carbon Rod', 'Masterwork Rod'],
    prices: [0, 60, 160, 380], blurb: 'Reel speed and cast reach.' },
  { id: 'line', name: 'Line', tiers: ['Twine', 'Nylon Line', 'Braided Line', 'Silksteel Line'],
    prices: [0, 50, 140, 330], blurb: 'How much tension before it snaps.' },
  { id: 'bait', name: 'Bait', tiers: ['Bread Crust', 'Worms', 'Glow Shrimp', 'Moon Moths'],
    prices: [0, 45, 130, 300], blurb: 'Rarer fish come to look.' },
  { id: 'lantern', name: 'Lantern', tiers: ['Candle Jar', 'Oil Lantern', 'Storm Lantern', 'Lighthouse Lamp'],
    prices: [0, 40, 120, 280], blurb: 'Bites come sooner after dark.' },
];

export function hourActive(hours, hour) {
  const [from, to] = hours;
  return from <= to ? hour >= from && hour < to : hour >= from || hour < to;
}

/** Weight of a species right now: spot, hour and bait tier all pull on the odds. */
export function speciesWeight(species, spotId, hour, baitTier) {
  if (!species.spots.includes(spotId)) return 0;
  const active = hourActive(species.hours, hour);
  const rarityPull = Math.pow(0.42, species.rarity - 1) * (1 + baitTier * 0.55 * (species.rarity - 1));
  return rarityPull * (active ? 1 : 0.06);
}

/** Pick what is nosing at the bait, or null when the spot is dead at this hour. */
export function pickSpecies(spotId, hour, baitTier, rng) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    const w = speciesWeight(s, spotId, hour, baitTier);
    total += w;
    return w;
  });
  if (total <= 0) return null;
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

/** Roll one landed fish: weight skews small, a trophy is rare, price follows weight and rarity. */
export function rollCatch(species, rng) {
  const [lo, hi] = species.kg;
  const skew = Math.pow(rng(), 1.6);
  const kg = lo + (hi - lo) * skew;
  const trophy = skew > 0.93;
  const value = Math.max(1, Math.round(kg * species.pricePerKg * (trophy ? 1.6 : 1)));
  const cm = Math.round(14 + Math.cbrt(kg) * 26 + rng() * 4);
  return { speciesId: species.id, name: species.name, kg: Math.round(kg * 100) / 100, cm, value, trophy, rarity: species.rarity };
}

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || null;
}

export function rarityStars(rarity) {
  return '★'.repeat(rarity) + '☆'.repeat(5 - rarity);
}
