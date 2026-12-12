// render.js — turns game state into DOM: HUD, title, map, combat, rewards.
// Pure view code: it reads state and emits HTML; main.js owns input and rules.

import { CARDS, RELICS } from './cards.js';
import { intentLabel, intentTitle } from './enemies.js';
import { ROOM_TYPES, nodePosition, FLOORS } from './map.js';
import { creatureSvg } from './art.js';
import { isMuted } from './audio.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function starsHtml(count = 70) {
  let out = '<div class="stars">';
  let seed = 42;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < count; i++) {
    const s = 1.5 + rand() * 2.6;
    out += `<i style="left:${(rand() * 100).toFixed(1)}%;top:${(rand() * 62).toFixed(1)}%;width:${s}px;height:${s}px;animation-delay:${(rand() * 2.4).toFixed(1)}s"></i>`;
  }
  return out + '</div>';
}

export function hudHtml(run) {
  const pct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  const relics = run.relics.map((id) =>
    `<span title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].glyph}</span>`).join('');
  return `<div class="hud">
    <div class="brand">🏮 LANTERNFALL</div>
    <div class="stat">❤️ <div class="hpbar"><div style="width:${pct}%"></div></div> ${run.hp}<small>/${run.maxHp} HP</small></div>
    <div class="stat">💧 ${run.gold} <small>Dewdrops</small></div>
    <div class="stat">🕳️ <small>Floor</small> ${run.floor + 1}<small>/${FLOORS}</small></div>
    <div class="stat">🃏 ${run.deck.length} <small>cards</small></div>
    <div class="relics">${relics}</div>
    <div class="spacer"></div>
    <button class="ghost" data-action="deck">View deck (D)</button>
    <button class="ghost" data-action="mute">${isMuted() ? '🔇 Sound off' : '🔊 Sound on'} (M)</button>
  </div>`;
}

export function cardHtml(cardId, opts = {}) {
  const card = CARDS[cardId];
  const classes = ['card'];
  if (opts.unplayable) classes.push('unplayable');
  if (opts.selected) classes.push('selected');
  const style = `--hue:${card.hue};${opts.style || ''}`;
  const attrs = opts.attrs || '';
  return `<button class="${classes.join(' ')}" style="${style}" ${attrs}
      title="${esc(card.name)} — ${esc(card.text)}">
    <span class="cost">${card.cost}</span>
    <span class="cname">${esc(card.name)}</span>
    <span class="cart">${card.glyph}</span>
    <span class="ctype">${card.type}</span>
    <span class="ctext">${esc(card.text)}</span>
    ${opts.key ? `<span class="keyhint">${opts.key}</span>` : ''}
    <span class="rarity">${card.rarity}</span>
  </button>`;
}

export function titleHtml(run) {
  return `<div class="screen center-col">${starsHtml()}
    <div class="hero-art">${creatureSvg('hero', 'The lantern-moth')}</div>
    <h1 class="title">LANTERNFALL</h1>
    <p class="subtitle">You are the last lantern-moth. Descend the hollow tree through
      <b>${FLOORS} floors</b> of night fauna, build a deck of wingbeats, pollen and moonlight,
      read every enemy's intent — and ring the <b>Dawn Bell</b> at the roots.</p>
    <button class="big-btn" data-action="start">🏮 Begin the descent</button>
    <div class="howto">
      <div class="tip"><b>⚔️ Read the intent</b>The bubble above each enemy shows exactly what it will do next turn. Block the big hits, race the buffs.</div>
      <div class="tip"><b>🌼 Build a plan</b>Pollen ticks every turn, Exposed makes attacks bite, Glow stacks. Cards combine — draft for synergy, not just size.</div>
      <div class="tip"><b>🗺️ Choose your road</b>Elites pay in relics, rest hollows heal, peddlers sell cards. Every run's tree — and deck — is different.</div>
    </div>
    <p class="subtitle" style="font-size:14px">Mouse or keys 1–9 to play cards · Space ends turn · D deck · M sound ${run && run.bestFloor ? `· Best descent: floor ${run.bestFloor}` : ''}</p>
  </div>`;
}

export function mapHtml(run) {
  const floors = run.map;
  const available = new Set(run.available);
  let edges = '';
  for (const floor of floors) for (const node of floor) {
    const a = nodePosition(floors, node);
    for (const nextId of node.next) {
      const target = floors.flat().find((n) => n.id === nextId);
      const b = nodePosition(floors, target);
      const hot = run.currentNodeId === node.id && available.has(nextId);
      const walked = node.visited && target.visited;
      edges += `<line x1="${a.x * 100}" y1="${a.y * 100}" x2="${b.x * 100}" y2="${b.y * 100}"
        stroke="${hot ? '#7de8c3' : walked ? '#ffcf7d' : '#5a549a'}" stroke-width="${hot ? 0.55 : 0.34}"
        stroke-dasharray="${walked || hot ? '' : '1.2 1'}" opacity="${hot || walked ? 0.95 : 0.55}"/>`;
    }
  }
  let nodes = '';
  for (const floor of floors) for (const node of floor) {
    const pos = nodePosition(floors, node);
    const room = ROOM_TYPES[node.type];
    const state = node.id === run.currentNodeId ? 'current'
      : available.has(node.id) ? 'available'
      : node.visited ? 'visited' : 'locked';
    nodes += `<button class="map-node ${state} ${node.type === 'boss' ? 'boss' : ''}"
      style="left:${pos.x * 100}%;top:${pos.y * 100}%"
      ${state === 'available' ? `data-action="room" data-node="${node.id}"` : 'disabled'}
      title="${room.label} — ${room.blurb}">${room.glyph}${state === 'available' || state === 'current' || node.type === 'boss' ? `<small>${room.label}</small>` : ''}</button>`;
  }
  let labels = '';
  for (let f = 0; f < FLOORS; f++) {
    const y = 0.04 + (f / (FLOORS - 1)) * 0.92;
    labels += `<div class="floor-label" style="top:${y * 100}%">F${f + 1}</div>`;
  }
  return `<div class="screen">${starsHtml(40)}
    <div class="map-title"><h2>🕳️ The Hollow Tree</h2>
    <p>${run.currentNodeId ? 'Choose your next room — the glowing paths are open.' : 'Pick a starting branch at the canopy.'}
       Elites 👁️ pay relics · Rest 🔥 heals · The Dawn Bell 🔔 waits at the roots.</p></div>
    <div class="map-wrap">
      <svg class="map-edges" viewBox="0 0 100 100" preserveAspectRatio="none">${edges}</svg>
      ${labels}${nodes}
    </div></div>`;
}

function statusChips(pairs) {
  return pairs.filter(([, v]) => v > 0)
    .map(([label, v]) => `<span class="chip">${label} ${v}</span>`).join('');
}

function enemyHtml(enemy, index, total, targeting) {
  const pct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
  const left = total === 1 ? 62 : total === 2 ? 52 + index * 27 : 44 + index * 24;
  const danger = enemy.intent && enemy.intent.kind === 'attack' && (enemy.intent.dmg + enemy.strength) >= 12;
  const size = Math.round(148 * enemy.scale);
  return `<div class="fighter enemy ${enemy.dead ? 'dead' : ''} ${targeting && !enemy.dead ? 'targetable' : ''}"
      style="left:${left}%" data-enemy="${index}" title="${esc(intentTitle(enemy))}">
    ${enemy.dead ? '' : `<div class="intent ${danger ? 'danger' : ''}">${intentLabel(enemy)}<small>INTENT</small></div>`}
    <div class="art" style="width:${size}px;height:${size}px">${creatureSvg(enemy.art, enemy.name)}</div>
    <div class="name">${enemy.elite ? '👁️ ' : enemy.boss ? '🔔 ' : ''}${esc(enemy.name)}</div>
    <div class="hpwrap">
      ${enemy.block > 0 ? `<span class="block-badge">🛡️ ${enemy.block}</span>` : ''}
      <div class="hpbar"><div style="width:${pct}%"></div></div>
      <span class="hpnum">${enemy.hp}/${enemy.maxHp}</span>
    </div>
    <div class="status-row">${statusChips([
      ['🌼 Pollen', enemy.pollen], ['🔆 Exposed', enemy.exposed],
      ['💧 Dulled', enemy.dulled], ['💪 Str', enemy.strength],
    ])}</div>
  </div>`;
}

export function combatHtml(run, combat, ui) {
  const pct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  const hand = combat.hand.map((cardId, i) => {
    const mid = (combat.hand.length - 1) / 2;
    const rot = (i - mid) * 4.2;
    const lift = Math.abs(i - mid) * 7;
    return cardHtml(cardId, {
      key: i + 1,
      unplayable: !ui.canPlay(i),
      selected: ui.selected === i,
      style: `transform:rotate(${rot}deg) translateY(${lift}px);z-index:${i + 1}`,
      attrs: `data-action="card" data-index="${i}"`,
    });
  }).join('');
  const targeting = ui.selected !== null && ui.selected !== undefined;
  return `<div class="screen">
    <div class="stage" id="stage">${starsHtml(46)}
      <div class="moon"></div>
      ${ui.banner ? `<div class="turn-banner">${esc(ui.banner)}</div>` : ''}
      <div class="hint-line">${esc(ui.hint)}</div>
      <div class="fighter hero" id="hero-fighter">
        <div class="art">${creatureSvg('hero', 'You, the lantern-moth')}</div>
        <div class="name">🏮 Lantern-Moth (you)</div>
        <div class="hpwrap">
          ${combat.block > 0 ? `<span class="block-badge">🛡️ ${combat.block}</span>` : ''}
          <div class="hpbar"><div style="width:${pct}%"></div></div>
          <span class="hpnum">${run.hp}/${run.maxHp}</span>
        </div>
        <div class="status-row">${statusChips([
          ['🔥 Glow', combat.glow], ['🧵 Shroud', combat.shroud],
          ['🌵 Thorns', combat.thorns], ['🔆 Exposed', combat.playerExposed],
          ['💧 Dulled', combat.playerDulled],
        ])}</div>
      </div>
      ${combat.enemies.map((e, i) => enemyHtml(e, i, combat.enemies.length, targeting)).join('')}
    </div>
    <div class="hand-zone">
      <div class="energy-orb" title="Energy: spend it to play cards, refills each turn">
        <b>${combat.energy}/${combat.maxEnergy}</b><small>ENERGY</small></div>
      <div class="pile draw"><div class="stack">🃏</div>Draw ${combat.drawPile.length}</div>
      <div class="hand">${hand || '<p style="color:#b9b3d9;font-weight:650;padding-bottom:70px">No cards in hand — end your turn.</p>'}</div>
      <button class="end-turn" data-action="end-turn">End Turn<small>Space · enemies act on their intents</small></button>
      <div class="pile discard"><div class="stack">🗑️</div>Discard ${combat.discardPile.length}</div>
    </div>
  </div>`;
}

export function rewardHtml(run, reward) {
  const cards = reward.cards.map((id) =>
    cardHtml(id, { attrs: `data-action="reward-card" data-card="${id}"` })).join('');
  return `<div class="screen center-col">${starsHtml(36)}
    <div class="panel">
      <h2>${reward.title}</h2>
      <p>${reward.blurb}<br><b style="color:#ffcf7d">+${reward.gold} 💧 Dewdrops</b>
      ${reward.relic ? `<br>Relic found: <b style="color:#ffcf7d">${reward.relic.glyph} ${esc(reward.relic.name)}</b> — ${esc(reward.relic.text)}` : ''}</p>
      <p style="margin-top:10px">Choose a card to add to your deck:</p>
      <div class="choices">${cards}</div>
      <button class="skip-btn" data-action="reward-skip">Skip — keep the deck lean</button>
    </div></div>`;
}

export function panelHtml(title, blurb, choices) {
  const btns = choices.map((c, i) =>
    `<button class="choice-btn" data-action="choice" data-index="${i}" ${c.disabled ? 'disabled' : ''}>
       <b>${c.title}</b>${c.text}</button>`).join('');
  return `<div class="screen center-col">${starsHtml(36)}
    <div class="panel"><h2>${title}</h2><p>${blurb}</p>
    <div class="choices">${btns}</div></div></div>`;
}

export function shopHtml(run, shop) {
  const cards = shop.cards.map((offer, i) => `
    <div style="text-align:center">
      ${cardHtml(offer.id, { attrs: `data-action="buy" data-index="${i}" ${offer.sold || run.gold < offer.price ? 'disabled style="--hue:' + '0;opacity:.45"' : ''}` })}
      <div style="font-weight:850;margin-top:8px;color:#ffcf7d">${offer.sold ? 'SOLD' : `💧 ${offer.price}`}</div>
    </div>`).join('');
  return `<div class="screen center-col">${starsHtml(30)}
    <div class="panel"><h2>🛒 The Beetle Peddler</h2>
    <p>"Fine cards, little moth. You carry <b style="color:#ffcf7d">💧 ${run.gold}</b> Dewdrops."</p>
    <div class="choices">${cards}</div>
    <div class="choices">
      <button class="choice-btn" data-action="shop-heal" ${run.gold < 30 || run.hp >= run.maxHp ? 'disabled' : ''}>
        <b>🍯 Nectar draught — 💧 30</b>Heal 18 HP now.</button>
      <button class="choice-btn" data-action="shop-remove" ${run.gold < 40 ? 'disabled' : ''}>
        <b>✂️ Trim the deck — 💧 40</b>Remove your weakest starter card for good.</button>
    </div>
    <button class="skip-btn" data-action="leave">Leave the peddler →</button>
    </div></div>`;
}

export function endHtml(run, won) {
  return `<div class="screen center-col">${starsHtml(90)}
    <div class="hero-art">${creatureSvg(won ? 'hero' : 'owl', won ? 'Dawn' : 'The night wins')}</div>
    <h1 class="title" style="font-size:52px">${won ? '🌅 DAWN BREAKS' : '🌑 THE LANTERN FADES'}</h1>
    <p class="subtitle">${won
      ? 'The Dawn Bell rings, gold light spills down the hollow tree, and every moth in the forest wakes. You did it, little lantern.'
      : `The dark closes over floor ${run.floor + 1}. But a moth always returns to the light — shuffle up and descend again.`}</p>
    <p class="subtitle" style="font-size:16px">
      Floors descended: <b>${run.floor + 1}/${FLOORS}</b> · Battles won: <b>${run.wins}</b> ·
      Deck: <b>${run.deck.length} cards</b> · Relics: <b>${run.relics.length}</b> ·
      Dewdrops: <b>💧 ${run.gold}</b></p>
    <button class="big-btn" data-action="restart">🏮 Descend again</button>
  </div>`;
}

export function deckOverlayHtml(run) {
  const sorted = [...run.deck].sort((a, b) => CARDS[a].name.localeCompare(CARDS[b].name));
  return `<div class="overlay"><h2>🃏 Your deck — ${run.deck.length} cards</h2>
    <div class="deck-grid">${sorted.map((id) => cardHtml(id)).join('')}</div>
    <div style="text-align:center;padding-bottom:20px">
      <button class="skip-btn" data-action="close-deck">Close (D / Esc)</button></div></div>`;
}
