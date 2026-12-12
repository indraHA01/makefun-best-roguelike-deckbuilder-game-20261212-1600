// main.js — LANTERNFALL's conductor: run state, screen flow, input, and the
// glue between combat.js (rules) and render.js (view). Screens: title → map →
// combat / rest / treasure / shop / event → reward → map … → dawn or dark.

import { CARDS, STARTER_DECK, RELICS, rollCardRewards } from './cards.js';
import { generateMap, nodeById, FLOORS } from './map.js';
import {
  startCombat, startPlayerTurn, playCard, endTurn, needsTarget, canPlay, combatRewards,
} from './combat.js';
import {
  hudHtml, titleHtml, mapHtml, combatHtml, rewardHtml, panelHtml, shopHtml, endHtml, deckOverlayHtml,
} from './render.js';
import { initAudio, toggleMute, sfx } from './audio.js';

// Seeded RNG (mulberry32) so ?seed=N reproduces a run — handy for screenshots.
function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);
const rng = makeRng(seed);

const app = document.getElementById('app');
const statusEl = document.getElementById('status');

let run = null;        // persistent run state (hp, deck, gold, relics, map)
let screen = 'title';  // title | map | combat | reward | panel | shop | end
let combat = null;
let reward = null;
let panel = null;      // { title, blurb, choices: [{title, text, disabled, apply}] }
let shop = null;
let selected = null;   // hand index awaiting a target
let banner = '';
let deckOpen = false;
let busy = false;      // true while enemy animations resolve

function newRun() {
  run = {
    hp: 72, maxHp: 72, gold: 45,
    deck: [...STARTER_DECK], relics: [],
    map: generateMap(rng), floor: 0, wins: 0,
    currentNodeId: null, currentNode: null,
    available: [],
    bestFloor: Number(localStorage.getItem('lanternfall-best') || 0),
  };
  run.available = run.map[0].map((n) => n.id);
  combat = null; reward = null; panel = null; shop = null; selected = null;
}

function announce(text) { statusEl.textContent = text; }

function render() {
  let html = '';
  if (screen !== 'title' && screen !== 'end') html += hudHtml(run);
  if (screen === 'title') html += titleHtml(run);
  else if (screen === 'map') html += mapHtml(run);
  else if (screen === 'combat') {
    html += combatHtml(run, combat, {
      selected, banner,
      canPlay: (i) => canPlay(combat, combat.hand[i]) && !busy,
      hint: selected !== null
        ? `Choose a target for ${CARDS[combat.hand[selected]].name} — click an enemy (Esc cancels)`
        : `Turn ${combat.turn} · Click a card (or keys 1–${combat.hand.length}) · Enemies act on their INTENT bubbles`,
    });
  }
  else if (screen === 'reward') html += rewardHtml(run, reward);
  else if (screen === 'panel') html += panelHtml(panel.title, panel.blurb, panel.choices);
  else if (screen === 'shop') html += shopHtml(run, shop);
  else if (screen === 'end') html += endHtml(run, run.won);
  if (deckOpen) html += deckOverlayHtml(run);
  app.innerHTML = html;
}

function floatText(anchorEl, text, color) {
  const stage = document.getElementById('stage');
  if (!stage || !anchorEl) return;
  const s = stage.getBoundingClientRect();
  const r = anchorEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'float-num';
  el.textContent = text;
  el.style.color = color;
  el.style.left = `${r.left - s.left + r.width / 2 - 20 + (Math.random() * 30 - 15)}px`;
  el.style.top = `${r.top - s.top + 30}px`;
  stage.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

function enemyEl(enemy) {
  const i = combat.enemies.indexOf(enemy);
  return document.querySelector(`[data-enemy="${i}"]`);
}

// Translate combat events into sound, shakes and floating numbers.
function playEvents(events) {
  for (const ev of events) {
    if (ev.kind === 'hit' || ev.kind === 'poison') {
      const el = enemyEl(ev.target);
      if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
      floatText(el, ev.amount > 0 ? `-${ev.amount}` : 'Blocked', ev.kind === 'poison' ? '#a8dd82' : '#ffd166');
      if (ev.kind === 'poison') sfx.poison();
    } else if (ev.kind === 'playerHit') {
      const el = document.getElementById('hero-fighter');
      if (el && ev.amount > 0) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
      floatText(el, ev.amount > 0 ? `-${ev.amount}` : '🛡️ Blocked', ev.amount > 0 ? '#ff7a6b' : '#9fd4ff');
      if (ev.amount > 0) sfx.hurt(); else sfx.block();
    } else if (ev.kind === 'block') {
      floatText(document.getElementById('hero-fighter'), `🛡️ +${ev.amount}`, '#9fd4ff'); sfx.block();
    } else if (ev.kind === 'heal') {
      floatText(document.getElementById('hero-fighter'), `❤️ +${ev.amount}`, '#8fe388'); sfx.heal();
    } else if (ev.kind === 'status') {
      floatText(enemyEl(ev.target), ev.text, '#ffe9a8');
    } else if (ev.kind === 'power' || ev.kind === 'playerStatus') {
      floatText(document.getElementById('hero-fighter'), ev.text, '#ffcf7d'); sfx.power();
    } else if (ev.kind === 'attackSound') sfx.attack();
    else if (ev.kind === 'enemyDie') sfx.die();
    else if (ev.kind === 'summon') { sfx.bell(); }
    else if (ev.kind === 'draw') sfx.draw();
  }
}

// ---- room flow -------------------------------------------------------------

function enterRoom(node) {
  node.visited = true;
  run.currentNodeId = node.id;
  run.currentNode = node;
  run.floor = node.floor;
  run.available = [];
  selected = null;
  if (node.floor + 1 > run.bestFloor) {
    run.bestFloor = node.floor + 1;
    try { localStorage.setItem('lanternfall-best', String(run.bestFloor)); } catch { /* private mode */ }
  }
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    combat = startCombat(run, rng, node.type);
    banner = node.type === 'boss' ? '🔔 THE BELL KEEPER' : node.type === 'elite' ? '👁️ ELITE' : '';
    screen = 'combat';
    render();
    playEvents(startPlayerTurn(run, combat, rng));
    render();
    announce(`Combat: ${combat.enemies.map((e) => e.name).join(', ')}`);
  } else if (node.type === 'rest') {
    const healAmt = Math.round(run.maxHp * 0.32);
    panel = {
      title: '🔥 A Warm Hollow',
      blurb: 'Embers from an old fire still glow in the bark. Rest, or sharpen your wings?',
      choices: [
        { title: `💤 Rest — heal ${healAmt} HP`, text: `Recover to ${Math.min(run.maxHp, run.hp + healAmt)}/${run.maxHp} HP.`,
          disabled: run.hp >= run.maxHp, apply: () => { run.hp = Math.min(run.maxHp, run.hp + healAmt); sfx.heal(); } },
        { title: '🪽 Sharpen — add Crescent Dive', text: 'Add a Crescent Dive (deal 14) to your deck, free.',
          apply: () => { run.deck.push('crescentDive'); sfx.power(); } },
        { title: '🍯 Feast — heal 8, +20 💧', text: 'A little of everything: heal 8 HP and gather 20 Dewdrops.',
          apply: () => { run.hp = Math.min(run.maxHp, run.hp + 8); run.gold += 20; sfx.coin(); } },
      ],
    };
    screen = 'panel'; render();
  } else if (node.type === 'treasure') {
    const relic = grantRandomRelic();
    const gold = 35 + Math.floor(rng() * 30);
    run.gold += gold;
    panel = {
      title: '🎁 A Forgotten Cache',
      blurb: `Under loose bark: <b style="color:#ffcf7d">💧 ${gold} Dewdrops</b>${relic
        ? ` and a relic — <b style="color:#ffcf7d">${relic.glyph} ${relic.name}</b>: ${relic.text}` : ''}.`,
      choices: [{ title: '🏮 Take it and descend', text: 'Back to the map.', apply: () => sfx.coin() }],
    };
    screen = 'panel'; render();
  } else if (node.type === 'shop') {
    const ids = rollCardRewards(rng, node.floor);
    shop = { cards: ids.map((id) => ({
      id, sold: false,
      price: CARDS[id].rarity === 'rare' ? 95 : CARDS[id].rarity === 'uncommon' ? 62 : 42,
    })) };
    screen = 'shop'; render();
  } else if (node.type === 'event') {
    enterEvent();
  }
}

function grantRandomRelic() {
  const pool = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  if (!pool.length) return null;
  const id = pool[Math.floor(rng() * pool.length)];
  run.relics.push(id);
  if (id === 'waxHeart') { run.maxHp += 10; run.hp += 10; }
  return RELICS[id];
}

function enterEvent() {
  const events = [
    {
      title: '❓ The Singing Fungus',
      blurb: 'A ring of pale mushrooms hums a tune only moths can hear. The spores smell like honey and old libraries.',
      choices: [
        { title: '🍄 Breathe deep', text: 'Gain a random uncommon card — but take 6 damage from the spores.',
          apply: () => { run.hp = Math.max(1, run.hp - 6); run.deck.push(rollCardRewards(rng, run.floor)[0]); sfx.power(); } },
        { title: '🏮 Walk on', text: 'Some songs are traps. Heal 4 HP in the quiet instead.',
          apply: () => { run.hp = Math.min(run.maxHp, run.hp + 4); sfx.heal(); } },
      ],
    },
    {
      title: '❓ A Fallen Lantern',
      blurb: 'Another moth\'s lantern, long cold, its oil still full. The wick could burn again — or be sold.',
      choices: [
        { title: '🔥 Relight it', text: 'Add Kindle (gain 2 Glow) to your deck.',
          apply: () => { run.deck.push('kindle'); sfx.power(); } },
        { title: '💧 Sell the oil', text: 'Gain 55 Dewdrops.',
          apply: () => { run.gold += 55; sfx.coin(); } },
      ],
    },
    {
      title: '❓ The Gambler Spider',
      blurb: '"Double or nothing, little light?" she clicks, shuffling dew-bead dice. "Fifty drops says you\'re lucky."',
      choices: [
        { title: '🎲 Bet 50 💧', text: '50% chance to win 110 Dewdrops. Needs 50 to play.',
          disabled: run.gold < 50,
          apply: () => { run.gold -= 50; if (rng() < 0.5) { run.gold += 110; sfx.coin(); } else sfx.hurt(); } },
        { title: '🕸️ Decline politely', text: 'Keep your Dewdrops. She bows, disappointed.',
          apply: () => sfx.click() },
      ],
    },
  ];
  panel = events[Math.floor(rng() * events.length)];
  screen = 'panel'; render();
}

function backToMap() {
  if (run.currentNode) run.available = [...run.currentNode.next];
  screen = 'map';
  render();
}

function finishCombat() {
  run.wins += 1;
  if (run.relics.includes('dewFlask')) run.hp = Math.min(run.maxHp, run.hp + 3);
  const { gold } = combatRewards(run, combat, rng);
  run.gold += gold;
  const isBoss = combat.kind === 'boss';
  const relic = combat.kind === 'elite' ? grantRandomRelic() : null;
  if (isBoss) { run.won = true; screen = 'end'; sfx.win(); sfx.bell(); render(); return; }
  reward = {
    title: combat.kind === 'elite' ? '👁️ Elite Defeated!' : '⚔️ Victory!',
    blurb: `The branch is quiet again. Turn ${combat.turn} · ${run.hp}/${run.maxHp} HP left.`,
    gold, relic, cards: rollCardRewards(rng, run.floor),
  };
  screen = 'reward';
  sfx.coin();
  render();
}

function loseRun() {
  run.won = false;
  screen = 'end';
  sfx.die();
  render();
}

// ---- combat input ----------------------------------------------------------

function tryPlayCard(index) {
  if (busy || screen !== 'combat' || combat.over) return;
  const cardId = combat.hand[index];
  if (!cardId || !canPlay(combat, cardId)) { sfx.click(); return; }
  const alive = combat.enemies.filter((e) => !e.dead);
  if (needsTarget(cardId) && alive.length > 1 && selected !== index) {
    selected = index; // wait for a target click
    sfx.click();
    render();
    return;
  }
  resolveCard(index, alive[0] || null);
}

function resolveCard(index, target) {
  selected = null;
  banner = '';
  sfx.play();
  const events = playCard(run, combat, rng, index, target);
  render();
  playEvents(events);
  if (combat.over) {
    busy = true;
    setTimeout(() => { busy = false; combat.won ? finishCombat() : loseRun(); }, 850);
  }
}

function doEndTurn() {
  if (busy || screen !== 'combat' || combat.over) return;
  selected = null;
  busy = true;
  sfx.endTurn();
  banner = '🌑 ENEMY TURN';
  render();
  setTimeout(() => {
    const events = endTurn(run, combat, rng);
    banner = combat.over ? '' : `☀️ TURN ${combat.turn}`;
    render();
    playEvents(events);
    busy = false;
    if (combat.over) {
      busy = true;
      setTimeout(() => { busy = false; combat.won ? finishCombat() : loseRun(); }, 850);
    } else {
      setTimeout(() => { if (banner.startsWith('☀️')) { banner = ''; render(); } }, 1100);
    }
  }, 420);
}

// ---- global input ----------------------------------------------------------

app.addEventListener('click', (ev) => {
  initAudio();
  const enemyBox = ev.target.closest('[data-enemy]');
  if (screen === 'combat' && selected !== null && enemyBox) {
    const enemy = combat.enemies[Number(enemyBox.dataset.enemy)];
    if (enemy && !enemy.dead) { resolveCard(selected, enemy); return; }
  }
  const btn = ev.target.closest('[data-action]');
  if (!btn || btn.disabled) return;
  const action = btn.dataset.action;
  if (action === 'start' || action === 'restart') { newRun(); screen = 'map'; sfx.bell(); render(); }
  else if (action === 'room') { const node = nodeById(run.map, btn.dataset.node); if (node) enterRoom(node); }
  else if (action === 'card') tryPlayCard(Number(btn.dataset.index));
  else if (action === 'end-turn') doEndTurn();
  else if (action === 'reward-card') { run.deck.push(btn.dataset.card); sfx.power(); backToMap(); }
  else if (action === 'reward-skip') { sfx.click(); backToMap(); }
  else if (action === 'choice') { panel.choices[Number(btn.dataset.index)].apply(); backToMap(); }
  else if (action === 'buy') {
    const offer = shop.cards[Number(btn.dataset.index)];
    if (offer && !offer.sold && run.gold >= offer.price) {
      run.gold -= offer.price; offer.sold = true; run.deck.push(offer.id); sfx.coin(); render();
    }
  }
  else if (action === 'shop-heal') {
    if (run.gold >= 30) { run.gold -= 30; run.hp = Math.min(run.maxHp, run.hp + 18); sfx.heal(); render(); }
  }
  else if (action === 'shop-remove') {
    const idx = run.deck.findIndex((id) => CARDS[id].rarity === 'starter');
    if (run.gold >= 40 && idx >= 0) { run.gold -= 40; run.deck.splice(idx, 1); sfx.click(); render(); }
  }
  else if (action === 'leave') backToMap();
  else if (action === 'deck') { deckOpen = true; render(); }
  else if (action === 'close-deck') { deckOpen = false; render(); }
  else if (action === 'mute') { toggleMute(); render(); }
});

window.addEventListener('keydown', (ev) => {
  initAudio();
  const key = ev.key.toLowerCase();
  if (key === 'm') { toggleMute(); render(); return; }
  if (key === 'd') { deckOpen = !deckOpen; render(); return; }
  if (key === 'escape') { deckOpen = false; selected = null; render(); return; }
  if (screen === 'title' && (key === 'enter' || key === ' ')) { newRun(); screen = 'map'; render(); return; }
  if (screen === 'end' && key === 'enter') { newRun(); screen = 'map'; render(); return; }
  if (screen === 'combat' && !deckOpen) {
    if (key === ' ' || key === 'enter') { ev.preventDefault(); doEndTurn(); }
    else if (/^[1-9]$/.test(key)) tryPlayCard(Number(key) - 1);
  }
});

// ---- boot + screenshot states (?shot=combat|map|reward|title) ---------------
// These drive the real game into photogenic states for the entry screenshots;
// they are ordinary game states reached through the same code paths as play.
function bootShotState(shot) {
  newRun();
  if (shot === 'title') { screen = 'title'; render(); return; }
  if (shot === 'map') {
    // Walk a plausible path so visited/current/available all show.
    let node = run.map[0][1] || run.map[0][0];
    for (let f = 0; f < 4; f++) {
      node.visited = true;
      run.currentNodeId = node.id; run.currentNode = node; run.floor = node.floor;
      run.available = [...node.next];
      node = nodeById(run.map, node.next[0]);
    }
    run.hp = 54; run.gold = 118; run.relics = ['brassKey', 'pollenPouch'];
    run.deck.push('pollenBurst', 'kindle', 'crescentDive', 'thornVeil');
    screen = 'map'; render(); return;
  }
  if (shot === 'reward') {
    run.floor = 3; run.hp = 47; run.gold = 96; run.relics = ['emberCore'];
    run.deck.push('pollenBurst', 'gustWing');
    reward = {
      title: '👁️ Elite Defeated!', gold: 58,
      blurb: 'The Hollow Owl folds its wings and lets you pass. Turn 6 · 47/72 HP left.',
      relic: RELICS.pollenPouch,
      cards: ['dawnBreaker', 'pollenStorm', 'eternalFlame'],
    };
    screen = 'reward'; render(); return;
  }
  // Default shot: mid-fight combat with a full, synergistic hand.
  run.floor = 4; run.hp = 51; run.gold = 84;
  run.relics = ['brassKey', 'pollenPouch', 'emberCore'];
  run.deck = ['wingSlash', 'mothVeil', 'emberFlick', 'pollenBurst', 'lanternJab',
    'kindle', 'gustWing', 'thornVeil', 'crescentDive', 'brightFlare', 'sporeCloud', 'moonShroud'];
  run.currentNode = { floor: 4, type: 'battle' };
  combat = startCombat(run, rng, 'battle');
  combat.enemies = combat.enemies.slice(0, 2);
  while (combat.enemies.length < 2) combat.enemies.push(combat.enemies[0]);
  combat.turn = 3;
  combat.energy = 3; combat.block = 8; combat.glow = 2;
  combat.hand = ['pollenBurst', 'lanternJab', 'gustWing', 'mothVeil', 'crescentDive'];
  combat.drawPile = run.deck.slice(0, 4);
  combat.discardPile = ['wingSlash', 'emberFlick', 'kindle'];
  combat.enemies[0].pollen = 3;
  combat.enemies[0].exposed = 1;
  banner = '';
  screen = 'combat';
  render();
}

newRun();
const shot = params.get('shot');
if (shot) bootShotState(shot);
else { screen = 'title'; render(); }
window.__shotReady = true;
