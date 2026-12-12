// enemies.js — the hollow tree's night fauna: stats, art keys and intent patterns.
// An intent is what the enemy will do next turn, shown above its head so the
// player can plan: attack (sword + number), block (shield), buff, debuff, summon.

export const ENEMIES = {
  aphid:      { name: 'Sap Aphid',     hp: [14, 18], art: 'aphid',      scale: 0.8,
                moves: [ { kind: 'attack', dmg: 5 }, { kind: 'attack', dmg: 6 }, { kind: 'block', amt: 6 } ] },
  beetle:     { name: 'Bark Beetle',   hp: [26, 32], art: 'beetle',     scale: 1.0,
                moves: [ { kind: 'attack', dmg: 7 }, { kind: 'block', amt: 9 }, { kind: 'attack', dmg: 9 } ] },
  wasp:       { name: 'Lantern Wasp',  hp: [20, 24], art: 'wasp',       scale: 0.95,
                moves: [ { kind: 'attack', dmg: 6, hits: 2 }, { kind: 'attack', dmg: 10 }, { kind: 'buff', amt: 2 } ] },
  spider:     { name: 'Veil Spider',   hp: [24, 30], art: 'spider',     scale: 1.05,
                moves: [ { kind: 'debuff', status: 'dulled' }, { kind: 'attack', dmg: 9 }, { kind: 'attack', dmg: 12 } ] },
  bat:        { name: 'Gloam Bat',     hp: [18, 22], art: 'bat',        scale: 0.9,
                moves: [ { kind: 'attack', dmg: 5, hits: 2 }, { kind: 'attack', dmg: 8 }, { kind: 'block', amt: 7 } ] },
  snail:      { name: 'Iron Snail',    hp: [38, 46], art: 'snail',      scale: 1.1,
                moves: [ { kind: 'block', amt: 12 }, { kind: 'attack', dmg: 11 }, { kind: 'block', amt: 8 }, { kind: 'attack', dmg: 14 } ] },
  mantis:     { name: 'Pale Mantis',   hp: [30, 36], art: 'mantis',     scale: 1.05,
                moves: [ { kind: 'attack', dmg: 8, hits: 2 }, { kind: 'buff', amt: 3 }, { kind: 'attack', dmg: 15 } ] },
  frog:       { name: 'Pond Frog',     hp: [28, 34], art: 'frog',       scale: 1.0,
                moves: [ { kind: 'attack', dmg: 10 }, { kind: 'debuff', status: 'exposed' }, { kind: 'attack', dmg: 13 } ] },
  // Elites guard the richer branches.
  owl:        { name: 'Hollow Owl',    hp: [62, 70], art: 'owl',        scale: 1.35, elite: true,
                moves: [ { kind: 'attack', dmg: 12 }, { kind: 'debuff', status: 'dulled' }, { kind: 'attack', dmg: 9, hits: 2 }, { kind: 'buff', amt: 3 } ] },
  centipede:  { name: 'Root Centipede',hp: [70, 80], art: 'centipede',  scale: 1.3, elite: true,
                moves: [ { kind: 'attack', dmg: 7, hits: 3 }, { kind: 'block', amt: 14 }, { kind: 'attack', dmg: 18 } ] },
  // The boss at the roots: the Dawn Bell's keeper.
  bellKeeper: { name: 'The Bell Keeper', hp: [118, 118], art: 'keeper', scale: 1.6, boss: true,
                moves: [ { kind: 'attack', dmg: 14 }, { kind: 'summon' }, { kind: 'attack', dmg: 10, hits: 2 },
                         { kind: 'buff', amt: 3 }, { kind: 'attack', dmg: 22 }, { kind: 'block', amt: 18 } ] },
};

// Encounter tables by depth: early floors are gentle, deep floors bite.
export function pickEncounter(rng, floor, kind) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  if (kind === 'boss') return ['bellKeeper'];
  if (kind === 'elite') return [pick(['owl', 'centipede'])];
  if (floor <= 2) return pick([['aphid'], ['aphid', 'aphid'], ['beetle'], ['bat']]);
  if (floor <= 5) return pick([['wasp'], ['spider'], ['beetle', 'aphid'], ['bat', 'bat'], ['frog']]);
  if (floor <= 8) return pick([['mantis'], ['snail'], ['wasp', 'bat'], ['spider', 'aphid'], ['frog', 'beetle']]);
  return pick([['mantis', 'wasp'], ['snail', 'spider'], ['frog', 'frog'], ['mantis', 'bat'], ['centipede']]);
}

export function spawnEnemy(rng, id, floor) {
  const def = ENEMIES[id];
  const hp = def.hp[0] + Math.floor(rng() * (def.hp[1] - def.hp[0] + 1)) + Math.floor(floor * 0.6);
  return {
    id, name: def.name, art: def.art, scale: def.scale, elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, block: 0, strength: 0,
    pollen: 0, exposed: 0, dulled: 0,
    moveIndex: Math.floor(rng() * def.moves.length),
    intent: null, flash: 0, dead: false,
  };
}

export function nextIntent(enemy) {
  const def = ENEMIES[enemy.id];
  const move = def.moves[enemy.moveIndex % def.moves.length];
  enemy.moveIndex += 1;
  enemy.intent = { ...move };
  return enemy.intent;
}

// Human-readable intent, e.g. "⚔ 9×2" — shown in the bubble above the enemy.
export function intentLabel(enemy) {
  const it = enemy.intent;
  if (!it) return '';
  if (it.kind === 'attack') {
    let dmg = it.dmg + enemy.strength;
    if (enemy.dulled > 0) dmg = Math.floor(dmg * 0.75);
    return `⚔ ${dmg}${it.hits > 1 ? '×' + it.hits : ''}`;
  }
  if (it.kind === 'block') return `🛡 ${it.amt}`;
  if (it.kind === 'buff') return `⬆ +${it.amt} str`;
  if (it.kind === 'debuff') return it.status === 'dulled' ? '💧 Dulled' : '🔆 Exposed';
  if (it.kind === 'summon') return '🔔 Summon';
  return '?';
}

export function intentTitle(enemy) {
  const it = enemy.intent;
  if (!it) return '';
  return {
    attack: `Intends to attack for ${intentLabel(enemy).slice(2)}`,
    block: `Intends to gain ${it.amt} Block`,
    buff: `Intends to gain ${it.amt} Strength`,
    debuff: `Intends to apply ${it.status}`,
    summon: 'Intends to ring the bell and summon help',
  }[it.kind] || '';
}
