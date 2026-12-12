// combat.js — the fight engine: turns, energy, piles, damage and statuses.
// It mutates a combat state and returns a list of events ("hit", "block",
// "poison"...) that render.js turns into floating numbers and shakes.

import { CARDS } from './cards.js';
import { spawnEnemy, nextIntent, pickEncounter } from './enemies.js';

export function shuffle(rng, arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function startCombat(run, rng, kind) {
  const floor = run.currentNode ? run.currentNode.floor : 0;
  const ids = pickEncounter(rng, floor, kind);
  const combat = {
    kind, floor, turn: 0, over: false, won: false,
    drawPile: shuffle(rng, run.deck),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 0, maxEnergy: 3,
    block: 0, glow: 0, shroud: 0, thorns: 0, drawPerTurn: 0,
    playerExposed: 0, playerDulled: 0,
    enemies: ids.map((id) => spawnEnemy(rng, id, floor)),
    log: [],
  };
  if (run.relics.includes('brassKey')) combat.block += 6;
  if (run.relics.includes('pollenPouch')) combat.enemies.forEach((e) => { e.pollen += 2; });
  if (run.relics.includes('thornCrown')) combat.thorns += 2;
  combat.enemies.forEach(nextIntent);
  return combat;
}

export function drawCards(combat, rng, count, events) {
  for (let i = 0; i < count; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) break;
      combat.drawPile = shuffle(rng, combat.discardPile);
      combat.discardPile = [];
      events.push({ kind: 'shuffle' });
    }
    if (combat.hand.length >= 10) break;
    combat.hand.push(combat.drawPile.pop());
    events.push({ kind: 'draw' });
  }
}

export function startPlayerTurn(run, combat, rng) {
  const events = [];
  combat.turn += 1;
  combat.block = combat.turn === 1 ? combat.block : 0;
  combat.energy = combat.maxEnergy + (combat.turn === 1 && run.relics.includes('emberCore') ? 1 : 0);
  const draw = 5 + combat.drawPerTurn + (combat.turn === 1 && run.relics.includes('silkScarf') ? 1 : 0);
  drawCards(combat, rng, draw, events);
  if (combat.playerExposed > 0) combat.playerExposed -= 1;
  if (combat.playerDulled > 0) combat.playerDulled -= 1;
  events.push({ kind: 'turn', turn: combat.turn });
  return events;
}

function damageEnemy(combat, enemy, raw, events, source = 'attack') {
  if (enemy.dead) return;
  let dmg = raw;
  if (source === 'attack' && enemy.exposed > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  enemy.flash = Date.now();
  events.push({ kind: source === 'pollen' ? 'poison' : 'hit', target: enemy, amount: dealt, blocked });
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.dead = true;
    events.push({ kind: 'enemyDie', target: enemy });
  }
}

function damagePlayer(run, combat, raw, events, attacker) {
  let dmg = raw;
  if (combat.playerExposed > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(combat.block, dmg);
  combat.block -= blocked;
  const dealt = dmg - blocked;
  run.hp -= dealt;
  events.push({ kind: 'playerHit', amount: dealt, blocked });
  if (attacker && combat.thorns > 0 && dealt + blocked > 0) {
    damageEnemy(combat, attacker, combat.thorns, events, 'thorns');
  }
  if (run.hp <= 0) { run.hp = 0; combat.over = true; combat.won = false; }
}

export function needsTarget(cardId) {
  const fx = CARDS[cardId].fx;
  return !fx.all && !fx.random && (fx.dmg || fx.pollen || fx.exposed || fx.dulled);
}

export function canPlay(combat, cardId) {
  return !combat.over && CARDS[cardId].cost <= combat.energy;
}

// Play hand[index] at target enemy (or null for self/all cards). Returns events.
export function playCard(run, combat, rng, handIndex, target) {
  const events = [];
  const cardId = combat.hand[handIndex];
  const card = CARDS[cardId];
  if (!card || !canPlay(combat, cardId)) return events;
  combat.energy -= card.cost;
  combat.hand.splice(handIndex, 1);
  const fx = card.fx;
  const alive = () => combat.enemies.filter((e) => !e.dead);
  const targets = fx.all ? alive()
    : fx.random ? []
    : target && !target.dead ? [target]
    : needsTarget(cardId) ? [alive()[0]].filter(Boolean)
    : [];

  if (fx.dmg) {
    const hits = fx.hits || 1;
    for (let h = 0; h < hits; h++) {
      const victims = fx.random
        ? [alive()[Math.floor(rng() * alive().length)]].filter(Boolean)
        : targets.filter((e) => !e.dead);
      for (const enemy of victims) {
        let dmg = fx.dmg + combat.glow;
        if (combat.playerDulled > 0) dmg = Math.floor(dmg * 0.75);
        damageEnemy(combat, enemy, dmg, events);
      }
    }
    events.push({ kind: 'attackSound' });
  }
  for (const enemy of targets) {
    if (fx.pollen) { enemy.pollen += fx.pollen; events.push({ kind: 'status', target: enemy, text: `🌼 ${fx.pollen}` }); }
    if (fx.exposed) { enemy.exposed += fx.exposed; events.push({ kind: 'status', target: enemy, text: `🔆 ${fx.exposed}` }); }
    if (fx.dulled) { enemy.dulled += fx.dulled; events.push({ kind: 'status', target: enemy, text: `💧 ${fx.dulled}` }); }
  }
  if (fx.block) {
    combat.block += fx.block + combat.shroud;
    events.push({ kind: 'block', amount: fx.block + combat.shroud });
  }
  if (fx.heal) {
    run.hp = Math.min(run.maxHp, run.hp + fx.heal);
    events.push({ kind: 'heal', amount: fx.heal });
  }
  if (fx.energy) combat.energy += fx.energy;
  if (fx.glow) { combat.glow += fx.glow; events.push({ kind: 'power', text: `🔥 Glow ${combat.glow}` }); }
  if (fx.shroud) { combat.shroud += fx.shroud; events.push({ kind: 'power', text: `🧵 Shroud ${combat.shroud}` }); }
  if (fx.thorns) combat.thorns += fx.thorns;
  if (fx.drawPerTurn) combat.drawPerTurn += fx.drawPerTurn;
  if (fx.draw) drawCards(combat, rng, fx.draw, events);

  if (fx.exhaust || card.type === 'power') combat.exhaustPile.push(cardId);
  else combat.discardPile.push(cardId);

  if (alive().length === 0) { combat.over = true; combat.won = true; }
  return events;
}

// End turn: discard hand, pollen ticks, enemies act on their intents, new intents.
export function endTurn(run, combat, rng) {
  const events = [];
  combat.discardPile.push(...combat.hand);
  combat.hand = [];

  for (const enemy of combat.enemies) {
    if (enemy.dead) continue;
    if (enemy.pollen > 0) {
      damageEnemy(combat, enemy, enemy.pollen, events, 'pollen');
      enemy.pollen = Math.max(0, enemy.pollen - 1);
    }
    if (enemy.exposed > 0) enemy.exposed -= 1;
    if (enemy.dulled > 0) enemy.dulled -= 1;
  }
  if (combat.enemies.every((e) => e.dead)) {
    combat.over = true; combat.won = true;
    return events;
  }

  for (const enemy of combat.enemies) {
    if (enemy.dead || combat.over) continue;
    enemy.block = 0;
    const it = enemy.intent;
    if (!it) continue;
    if (it.kind === 'attack') {
      const hits = it.hits || 1;
      for (let h = 0; h < hits && !combat.over && !enemy.dead; h++) {
        let dmg = it.dmg + enemy.strength;
        if (enemy.dulled > 0) dmg = Math.floor(dmg * 0.75);
        damagePlayer(run, combat, dmg, events, enemy);
      }
      events.push({ kind: 'enemyAttack', target: enemy });
    } else if (it.kind === 'block') {
      enemy.block += it.amt;
      events.push({ kind: 'enemyBlock', target: enemy, amount: it.amt });
    } else if (it.kind === 'buff') {
      enemy.strength += it.amt;
      events.push({ kind: 'status', target: enemy, text: `💪 +${it.amt}` });
    } else if (it.kind === 'debuff') {
      if (it.status === 'dulled') combat.playerDulled += 1;
      else combat.playerExposed += 1;
      events.push({ kind: 'playerStatus', text: it.status === 'dulled' ? '💧 Dulled' : '🔆 Exposed' });
    } else if (it.kind === 'summon') {
      if (combat.enemies.filter((e) => !e.dead).length < 3) {
        const helper = spawnEnemy(rng, 'aphid', combat.floor);
        nextIntent(helper);
        combat.enemies.push(helper);
        events.push({ kind: 'summon', target: helper });
      }
    }
  }

  combat.thorns = run.relics.includes('thornCrown') ? 2 : 0;
  if (!combat.over) {
    combat.enemies.filter((e) => !e.dead).forEach(nextIntent);
    events.push(...startPlayerTurn(run, combat, rng));
  }
  return events;
}

export function combatRewards(run, combat, rng) {
  let gold = combat.kind === 'boss' ? 120 : combat.kind === 'elite' ? 45 + Math.floor(rng() * 25) : 14 + Math.floor(rng() * 16);
  if (run.relics.includes('moonCoin')) gold = Math.floor(gold * 1.4);
  return { gold };
}
