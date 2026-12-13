// Dawnledger Lake — deterministic randomness, the species book, weather moods and the tackle shop shelf.
// Everything the lake contains is decided by a seeded stream, so a given seed always stocks the same water.

export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  const next = () => {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => Math.floor(lo + next() * (hi - lo + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (p) => next() < p,
  };
}

// Depth zones are fractions of the underwater column: 0 just under the skin of the lake, 1 on the silt.
export const DEPTH_ZONES = [
  { name: 'Sunlit Shallows', top: 0.02, bottom: 0.30 },
  { name: 'Reed Midwater', top: 0.30, bottom: 0.62 },
  { name: 'The Cold Deep', top: 0.62, bottom: 0.98 },
];

// The Dawnledger species book. Colours are body / belly / fin / stripe so each fish reads at a glance.
export const SPECIES_BOOK = [
  { id: 'ember-perch', name: 'Ember Perch', zone: 0, rarity: 'Common', rarityRank: 0, weightKg: [0.2, 0.9], coins: 9, strength: 0.35, speed: 46, length: 34, colors: ['#f28c3c', '#ffd9a0', '#c85a1e', '#8a3b12'], note: 'Glows like a coal at first light.' },
  { id: 'copper-dace', name: 'Copper Dace', zone: 0, rarity: 'Common', rarityRank: 0, weightKg: [0.1, 0.5], coins: 8, strength: 0.28, speed: 58, length: 28, colors: ['#d98a4a', '#f6e3c2', '#a85f2c', '#7c421c'], note: 'A pocketful of small change.' },
  { id: 'mistfin', name: 'Mistfin', zone: 0, rarity: 'Uncommon', rarityRank: 1, weightKg: [0.4, 1.4], coins: 20, strength: 0.5, speed: 52, length: 40, colors: ['#9fc6d8', '#eef7fa', '#5f93a8', '#3d6a80'], note: 'Half fog, half fish.' },
  { id: 'velvet-pike', name: 'Velvet Pike', zone: 1, rarity: 'Uncommon', rarityRank: 1, weightKg: [1.2, 4.2], coins: 38, strength: 0.85, speed: 64, length: 62, colors: ['#3f7d5a', '#cfe8c8', '#2a5a3e', '#173d28'], note: 'Ambushes from the reeds, politely.' },
  { id: 'moonscale-trout', name: 'Moonscale Trout', zone: 1, rarity: 'Rare', rarityRank: 2, weightKg: [0.8, 3.0], coins: 60, strength: 0.95, speed: 72, length: 52, colors: ['#7a8fd0', '#e6ecff', '#4a5fa8', '#2c3a70'], note: 'Each scale holds a little moon.' },
  { id: 'brass-bream', name: 'Brass Bream', zone: 1, rarity: 'Common', rarityRank: 0, weightKg: [0.6, 2.2], coins: 18, strength: 0.55, speed: 40, length: 46, colors: ['#c9a227', '#f4e3a1', '#96741a', '#6b5210'], note: 'Rings faintly when it turns.' },
  { id: 'thunder-catfish', name: 'Thunder Catfish', zone: 2, rarity: 'Rare', rarityRank: 2, weightKg: [3.5, 11.0], coins: 95, strength: 1.35, speed: 44, length: 78, colors: ['#4a4a72', '#b9b9d9', '#2e2e4e', '#1c1c34'], note: 'You hear it before you see it.' },
  { id: 'gilded-sturgeon', name: 'Gilded Sturgeon', zone: 2, rarity: 'Epic', rarityRank: 3, weightKg: [6.0, 18.0], coins: 170, strength: 1.6, speed: 38, length: 92, colors: ['#b8860b', '#ffe9a8', '#8a6508', '#5e4504'], note: 'The ledger has a page just for it.' },
  { id: 'ghost-koi', name: 'Ghost Koi of Dawnledger', zone: 2, rarity: 'Legendary', rarityRank: 4, weightKg: [2.0, 5.5], coins: 280, strength: 1.8, speed: 80, length: 66, colors: ['#f4f1e8', '#ffffff', '#d8d2c0', '#b8b09a'], note: 'Seen by three anglers. Landed by none. Yet.' },
];

export const RARITY_COLORS = ['#b8c4cc', '#7fd08a', '#6ab8ff', '#c792ff', '#ffd24a'];

// Weather moods roll through the day; each one bends bite rate, wind on the cast and which zone wakes up.
export const WEATHER_MOODS = [
  { name: 'Dawn Calm', icon: 'sun', biteRate: 1.0, wind: 0, hotZone: 0, tint: 'rgba(255,180,90,0.10)' },
  { name: 'Reed Breeze', icon: 'wind', biteRate: 1.15, wind: -26, hotZone: 1, tint: 'rgba(160,220,200,0.08)' },
  { name: 'Silver Drizzle', icon: 'rain', biteRate: 1.35, wind: 10, hotZone: 0, tint: 'rgba(140,170,220,0.16)' },
  { name: 'Deep Stirring', icon: 'wave', biteRate: 1.1, wind: 0, hotZone: 2, tint: 'rgba(90,120,200,0.14)' },
  { name: 'Golden Hour', icon: 'sun', biteRate: 1.5, wind: -8, hotZone: 1, tint: 'rgba(255,150,60,0.16)' },
];

// The tackle shelf: three upgrade ladders, bought with coins the ledger has already counted.
export const TACKLE_SHELF = [
  { id: 'rod', name: 'Rod', blurb: 'Reel faster, tire fish', tiers: [
    { label: 'Willow Switch', cost: 0 }, { label: 'Hazel Rod', cost: 40 },
    { label: 'Carbon Ledger Rod', cost: 110 }, { label: 'Dawnforged Rod', cost: 240 }] },
  { id: 'lure', name: 'Lure', blurb: 'Quicker, rarer bites', tiers: [
    { label: 'Bread Crumb', cost: 0 }, { label: 'Copper Spoon', cost: 35 },
    { label: 'Ember Spinner', cost: 100 }, { label: 'Moonmoth Fly', cost: 220 }] },
  { id: 'line', name: 'Line', blurb: 'Wider safe tension band', tiers: [
    { label: 'Twine', cost: 0 }, { label: 'Braided Silk', cost: 30 },
    { label: 'Riversteel Line', cost: 95 }, { label: 'Ghostthread', cost: 210 }] },
];

export function speciesById(id) {
  return SPECIES_BOOK.find((s) => s.id === id) || SPECIES_BOOK[0];
}

export function rollCatchWeight(rng, species) {
  const [lo, hi] = species.weightKg;
  const skew = Math.pow(rng.next(), 1.6); // most fish modest, a few are stories
  return Math.round((lo + skew * (hi - lo)) * 10) / 10;
}

export function coinValueForCatch(species, weightKg) {
  const [lo, hi] = species.weightKg;
  const sizeBonus = hi > lo ? (weightKg - lo) / (hi - lo) : 0;
  return Math.max(1, Math.round(species.coins * (0.7 + sizeBonus * 0.9)));
}
