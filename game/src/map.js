// map.js — the descent: a branching map of rooms down the hollow tree.
// 12 floors; floor 0 is the canopy entrance, floor 11 the Dawn Bell (boss).
// Each floor has 2–4 nodes; edges connect a node to 1–2 nodes on the next floor,
// so every run is a real route-planning choice (elites vs. rest vs. treasure).

export const FLOORS = 12;

export const ROOM_TYPES = {
  battle:   { glyph: '⚔️', label: 'Battle',   blurb: 'Night fauna block the branch.' },
  elite:    { glyph: '👁️', label: 'Elite',    blurb: 'Something old and hungry. Rich reward.' },
  rest:     { glyph: '🔥', label: 'Rest',     blurb: 'A warm hollow. Heal or sharpen a card.' },
  treasure: { glyph: '🎁', label: 'Treasure', blurb: 'A forgotten cache in the bark.' },
  shop:     { glyph: '🛒', label: 'Peddler',  blurb: 'A beetle merchant sells cards for Dewdrops.' },
  event:    { glyph: '❓', label: 'Mystery',  blurb: 'A strange glow between the roots.' },
  boss:     { glyph: '🔔', label: 'Dawn Bell',blurb: 'The Bell Keeper waits. End the night.' },
};

function roomTypeFor(rng, floor) {
  if (floor === 0) return 'battle';
  if (floor === 5) return rng() < 0.7 ? 'treasure' : 'shop';   // mid-tree breather
  if (floor === FLOORS - 2) return 'rest';                       // camp before the boss
  const roll = rng();
  if (floor >= 3 && roll < 0.14) return 'elite';
  if (roll < 0.28) return 'rest';
  if (roll < 0.40) return 'event';
  if (roll < 0.50) return 'shop';
  if (roll < 0.58) return 'treasure';
  return 'battle';
}

export function generateMap(rng) {
  const floors = [];
  for (let f = 0; f < FLOORS; f++) {
    if (f === FLOORS - 1) {
      floors.push([{ id: `${f}-0`, floor: f, col: 0, type: 'boss', next: [], visited: false }]);
      continue;
    }
    const count = f === 0 ? 3 : 2 + Math.floor(rng() * 3); // 2–4
    const nodes = [];
    for (let c = 0; c < count; c++) {
      nodes.push({ id: `${f}-${c}`, floor: f, col: c, type: roomTypeFor(rng, f), next: [], visited: false });
    }
    floors.push(nodes);
  }
  // Wire edges: every node reaches 1–2 nodes below; every node below is reachable.
  for (let f = 0; f < FLOORS - 1; f++) {
    const cur = floors[f];
    const below = floors[f + 1];
    for (const node of cur) {
      const span = below.length === 1 ? [0]
        : [Math.round((node.col / Math.max(1, cur.length - 1)) * (below.length - 1))];
      if (below.length > 1 && rng() < 0.55) {
        const alt = span[0] + (rng() < 0.5 ? -1 : 1);
        if (alt >= 0 && alt < below.length && !span.includes(alt)) span.push(alt);
      }
      node.next = [...new Set(span)].sort((a, b) => a - b).map((c) => below[c].id);
    }
    // Guarantee reachability of every node on the floor below.
    const reached = new Set(cur.flatMap((n) => n.next));
    for (const target of below) {
      if (!reached.has(target.id)) {
        const nearest = cur[Math.min(cur.length - 1, Math.round((target.col / Math.max(1, below.length - 1)) * (cur.length - 1)))];
        if (!nearest.next.includes(target.id)) nearest.next.push(target.id);
      }
    }
  }
  return floors;
}

export function nodeById(floors, id) {
  for (const floor of floors) for (const node of floor) if (node.id === id) return node;
  return null;
}

// Layout helper for rendering: x in [0,1] across, y in [0,1] down the tree.
export function nodePosition(floors, node) {
  const count = floors[node.floor].length;
  const x = 0.5 + (node.col - (count - 1) / 2) * 0.21;
  const y = 0.04 + (node.floor / (FLOORS - 1)) * 0.92;
  return { x, y };
}
