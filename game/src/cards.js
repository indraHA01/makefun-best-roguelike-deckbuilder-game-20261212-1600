// cards.js — every card in LANTERNFALL: name, cost, rarity, art glyph and effect.
// Effects are data: combat.js interprets them, so adding a card never touches the engine.
//
// Status vocabulary (all original to this game):
//   pollen  — damage over time, ticks at the start of the enemy turn, then fades by 1
//   exposed — takes +50% attack damage (like a moth caught in lamplight)
//   dulled  — deals 25% less attack damage (wings heavy with dew)
//   glow    — player strength: +1 attack damage per stack, for the whole fight
//   shroud  — player dexterity: +1 block per stack from cards, for the whole fight

export const CARD_TYPES = { attack: 'Attack', skill: 'Skill', power: 'Power' };

export const CARDS = {
  // ---- starter deck ----
  wingSlash:   { name: 'Wing Slash',    cost: 1, type: 'attack', rarity: 'starter', glyph: '🪽', hue: 42,
                 text: 'Deal 6 damage.', fx: { dmg: 6 } },
  mothVeil:    { name: 'Moth Veil',     cost: 1, type: 'skill',  rarity: 'starter', glyph: '🌫️', hue: 220,
                 text: 'Gain 5 Block.', fx: { block: 5 } },
  emberFlick:  { name: 'Ember Flick',   cost: 0, type: 'attack', rarity: 'starter', glyph: '✨', hue: 28,
                 text: 'Deal 3 damage. Draw 1 card.', fx: { dmg: 3, draw: 1 } },

  // ---- common attacks ----
  pollenBurst: { name: 'Pollen Burst',  cost: 1, type: 'attack', rarity: 'common', glyph: '🌼', hue: 52,
                 text: 'Deal 4 damage. Apply 3 Pollen.', fx: { dmg: 4, pollen: 3 } },
  twinFangs:   { name: 'Twin Antennae', cost: 1, type: 'attack', rarity: 'common', glyph: '🦋', hue: 280,
                 text: 'Deal 4 damage twice.', fx: { dmg: 4, hits: 2 } },
  lanternJab:  { name: 'Lantern Jab',   cost: 1, type: 'attack', rarity: 'common', glyph: '🏮', hue: 36,
                 text: 'Deal 8 damage. Apply 1 Exposed.', fx: { dmg: 8, exposed: 1 } },
  dewStrike:   { name: 'Dew Strike',    cost: 1, type: 'attack', rarity: 'common', glyph: '💧', hue: 200,
                 text: 'Deal 7 damage. Apply 1 Dulled.', fx: { dmg: 7, dulled: 1 } },
  gustWing:    { name: 'Gust Wing',     cost: 2, type: 'attack', rarity: 'common', glyph: '🌬️', hue: 170,
                 text: 'Deal 9 damage to ALL enemies.', fx: { dmg: 9, all: true } },
  siphonBite:  { name: 'Siphon Bite',   cost: 1, type: 'attack', rarity: 'common', glyph: '🩸', hue: 350,
                 text: 'Deal 6 damage. Heal 2 HP.', fx: { dmg: 6, heal: 2 } },

  // ---- common skills ----
  barkShell:   { name: 'Bark Shell',    cost: 1, type: 'skill', rarity: 'common', glyph: '🪵', hue: 30,
                 text: 'Gain 8 Block.', fx: { block: 8 } },
  quickFlutter:{ name: 'Quick Flutter', cost: 0, type: 'skill', rarity: 'common', glyph: '🍃', hue: 130,
                 text: 'Gain 3 Block. Draw 1 card.', fx: { block: 3, draw: 1 } },
  sporeCloud:  { name: 'Spore Cloud',   cost: 1, type: 'skill', rarity: 'common', glyph: '🍄', hue: 90,
                 text: 'Apply 4 Pollen to ALL enemies.', fx: { pollen: 4, all: true } },
  dimTheLamp:  { name: 'Dim the Lamp',  cost: 1, type: 'skill', rarity: 'common', glyph: '🕯️', hue: 45,
                 text: 'Apply 2 Dulled to ALL enemies.', fx: { dulled: 2, all: true } },
  brightFlare: { name: 'Bright Flare',  cost: 1, type: 'skill', rarity: 'common', glyph: '🔆', hue: 48,
                 text: 'Apply 2 Exposed. Draw 1 card.', fx: { exposed: 2, draw: 1 } },
  nectarSip:   { name: 'Nectar Sip',    cost: 1, type: 'skill', rarity: 'common', glyph: '🍯', hue: 40,
                 text: 'Heal 5 HP. Exhaust.', fx: { heal: 5, exhaust: true } },
  secondWind:  { name: 'Second Wind',   cost: 1, type: 'skill', rarity: 'common', glyph: '🌪️', hue: 190,
                 text: 'Draw 2 cards.', fx: { draw: 2 } },

  // ---- uncommon ----
  crescentDive:{ name: 'Crescent Dive', cost: 2, type: 'attack', rarity: 'uncommon', glyph: '🌙', hue: 250,
                 text: 'Deal 14 damage.', fx: { dmg: 14 } },
  pollenStorm: { name: 'Pollen Storm',  cost: 2, type: 'attack', rarity: 'uncommon', glyph: '🌻', hue: 55,
                 text: 'Deal 6 damage to ALL. Apply 3 Pollen to ALL.', fx: { dmg: 6, pollen: 3, all: true } },
  glassWing:   { name: 'Glass Wing',    cost: 1, type: 'attack', rarity: 'uncommon', glyph: '🪟', hue: 195,
                 text: 'Deal 5 damage. Gain 1 Energy.', fx: { dmg: 5, energy: 1 } },
  thornVeil:   { name: 'Thorn Veil',    cost: 1, type: 'skill', rarity: 'uncommon', glyph: '🌵', hue: 120,
                 text: 'Gain 6 Block. Attackers take 3 damage this turn.', fx: { block: 6, thorns: 3 } },
  moonShroud:  { name: 'Moon Shroud',   cost: 2, type: 'skill', rarity: 'uncommon', glyph: '🌚', hue: 240,
                 text: 'Gain 13 Block. Draw 1 card.', fx: { block: 13, draw: 1 } },
  kindle:      { name: 'Kindle',        cost: 1, type: 'power', rarity: 'uncommon', glyph: '🔥', hue: 18,
                 text: 'Gain 2 Glow (attacks deal +2).', fx: { glow: 2 } },
  silkArmor:   { name: 'Silk Armor',    cost: 1, type: 'power', rarity: 'uncommon', glyph: '🧵', hue: 300,
                 text: 'Gain 2 Shroud (Block cards give +2).', fx: { shroud: 2 } },
  echoChime:   { name: 'Echo Chime',    cost: 1, type: 'skill', rarity: 'uncommon', glyph: '🔔', hue: 46,
                 text: 'Draw 3 cards. Exhaust.', fx: { draw: 3, exhaust: true } },
  harvestMoon: { name: 'Harvest Moon',  cost: 2, type: 'skill', rarity: 'uncommon', glyph: '🌕', hue: 44,
                 text: 'Heal 4 HP. Gain 8 Block.', fx: { heal: 4, block: 8 } },
  venomDust:   { name: 'Venom Dust',    cost: 1, type: 'attack', rarity: 'uncommon', glyph: '☠️', hue: 100,
                 text: 'Apply 7 Pollen.', fx: { pollen: 7 } },

  // ---- rare ----
  dawnBreaker: { name: 'Dawnbreaker',   cost: 3, type: 'attack', rarity: 'rare', glyph: '🌅', hue: 24,
                 text: 'Deal 24 damage to ALL enemies. Exhaust.', fx: { dmg: 24, all: true, exhaust: true } },
  supernova:   { name: 'Supernova Moth',cost: 2, type: 'attack', rarity: 'rare', glyph: '💥', hue: 14,
                 text: 'Deal 18 damage. Apply 2 Exposed.', fx: { dmg: 18, exposed: 2 } },
  eternalFlame:{ name: 'Eternal Flame', cost: 2, type: 'power', rarity: 'rare', glyph: '♾️', hue: 32,
                 text: 'Gain 3 Glow. Draw 1 card each turn.', fx: { glow: 3, drawPerTurn: 1 } },
  chrysalis:   { name: 'Chrysalis',     cost: 2, type: 'power', rarity: 'rare', glyph: '🫘', hue: 80,
                 text: 'Gain 3 Shroud. Heal 6 HP.', fx: { shroud: 3, heal: 6 } },
  starfall:    { name: 'Starfall',      cost: 1, type: 'attack', rarity: 'rare', glyph: '🌠', hue: 265,
                 text: 'Deal 4 damage 3 times to random enemies.', fx: { dmg: 4, hits: 3, random: true } },
  timeDilation:{ name: 'Slow Hour',     cost: 1, type: 'skill', rarity: 'rare', glyph: '⏳', hue: 210,
                 text: 'Gain 2 Energy. Draw 2 cards. Exhaust.', fx: { energy: 2, draw: 2, exhaust: true } },
};

export const STARTER_DECK = [
  'wingSlash', 'wingSlash', 'wingSlash', 'wingSlash',
  'mothVeil', 'mothVeil', 'mothVeil', 'mothVeil',
  'emberFlick', 'emberFlick',
];

export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');

// Roll 3 distinct reward cards; rarity odds shift deeper into the tree.
export function rollCardRewards(rng, floor) {
  const rareChance = 0.06 + floor * 0.012;
  const uncommonChance = 0.34;
  const picks = new Set();
  let guard = 0;
  while (picks.size < 3 && guard++ < 200) {
    const roll = rng();
    const want = roll < rareChance ? 'rare' : roll < rareChance + uncommonChance ? 'uncommon' : 'common';
    const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === want && !picks.has(id));
    if (pool.length) picks.add(pool[Math.floor(rng() * pool.length)]);
  }
  return [...picks];
}

// Relics: passive trinkets found in treasure rooms and after elites.
export const RELICS = {
  waxHeart:    { name: 'Wax Heart',     glyph: '🫀', text: 'Max HP +10. Heal 10 now.' },
  brassKey:    { name: 'Brass Key',     glyph: '🗝️', text: 'Start each fight with 6 Block.' },
  pollenPouch: { name: 'Pollen Pouch',  glyph: '👝', text: 'Enemies start each fight with 2 Pollen.' },
  moonCoin:    { name: 'Moon Coin',     glyph: '🪙', text: 'Gain 40% more Dewdrops (gold).' },
  emberCore:   { name: 'Ember Core',    glyph: '🧡', text: '+1 Energy on the first turn of each fight.' },
  silkScarf:   { name: 'Silk Scarf',    glyph: '🧣', text: 'Draw 1 extra card on the first turn.' },
  thornCrown:  { name: 'Thorn Crown',   glyph: '👑', text: 'Attackers take 2 damage, always.' },
  dewFlask:    { name: 'Dew Flask',     glyph: '🧪', text: 'Heal 3 HP after every fight.' },
};
