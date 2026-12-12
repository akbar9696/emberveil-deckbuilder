// map.js — the tower chart: a branching map of rooms (battle, elite, rest, shop,
// event, boss) that ends the run, plus the strange events found between floors.


const ROOM_TYPES = {
  battle: { icon: 'sword', label: 'Battle', color: '#ff9a3c' },
  elite: { icon: 'skull', label: 'Elite', color: '#ff5a5a' },
  rest: { icon: 'moon', label: 'Rest', color: '#7fd4c1' },
  shop: { icon: 'coin', label: 'Shop', color: '#ffd76a' },
  event: { icon: 'eye', label: 'Event', color: '#9a7fd4' },
  boss: { icon: 'bell', label: 'The Drowned Bell', color: '#ffd76a' },
};

const COLS = 9;   // room columns before the boss
const ROWS = 3;

/**
 * Generate the branching chart. Column 0 is always a battle, the middle holds a
 * shop, the last column before the boss is a rest, and every node keeps at least
 * one path forward so no route can dead-end.
 */
function generateMap(rng) {
  const cols = [];
  for (let col = 0; col < COLS; col++) {
    const column = [];
    for (let row = 0; row < ROWS; row++) {
      if (col > 0 && rng() < 0.18) { column.push(null); continue; }
      column.push({ col, row, type: roomTypeFor(rng, col), edges: [] });
    }
    if (column.every((n) => !n)) column[1] = { col, row: 1, type: 'battle', edges: [] };
    cols.push(column);
  }
  // Guarantee one shop and one elite on the chart.
  forceType(rng, cols, 4, 'shop');
  forceType(rng, cols, 6, 'elite');
  // Wire edges to the next column (same row or one step sideways).
  for (let col = 0; col < COLS - 1; col++) {
    for (const node of cols[col].filter(Boolean)) {
      const targets = [node.row - 1, node.row, node.row + 1]
        .filter((r) => r >= 0 && r < ROWS && cols[col + 1][r]);
      node.edges = targets.filter(() => rng() < 0.75);
      if (!node.edges.length) node.edges = [targets[Math.floor(rng() * targets.length)]];
    }
    // Every node in the next column must be reachable from somewhere.
    for (const node of cols[col + 1].filter(Boolean)) {
      const linked = cols[col].some((n) => n && n.edges.includes(node.row));
      if (!linked) {
        const from = cols[col].filter(Boolean)
          .sort((a, b) => Math.abs(a.row - node.row) - Math.abs(b.row - node.row))[0];
        from.edges.push(node.row);
      }
    }
  }
  const boss = { col: COLS, row: 1, type: 'boss', edges: [] };
  for (const node of cols[COLS - 1].filter(Boolean)) node.edges = [1];
  cols.push([null, boss, null]);
  return { cols, bossCol: COLS, rows: ROWS };
}

function roomTypeFor(rng, col) {
  if (col === 0) return 'battle';
  if (col === COLS - 1) return 'rest';
  const roll = rng();
  if (col >= 3 && roll < 0.14) return 'elite';
  if (roll < 0.24) return 'event';
  if (roll < 0.34) return 'rest';
  if (roll < 0.42) return 'shop';
  return 'battle';
}

function forceType(rng, cols, col, type) {
  if (cols.some((c) => c.some((n) => n && n.type === type))) return;
  const nodes = cols[col].filter(Boolean);
  nodes[Math.floor(rng() * nodes.length)].type = type;
}

// ---- events: a short scene, two or three choices, real consequences ----
const EVENTS = [
  { id: 'wishing-well', title: 'The Wishing Well', icon: 'wave',
    body: 'A well of black water hums at a pitch you feel in your teeth. Something glints far below.',
    choices: [
      { label: 'Toss in 30 gold', hint: 'The glint rises…', can: (r) => r.gold >= 30,
        apply: (r) => { r.gold -= 30; const id = rollRelic(r.rng, r); gainRelic(r, id); return id ? 'A relic floats up, dry as bone.' : 'Only your reflection, smiling.'; } },
      { label: 'Drink deeply', hint: 'Heal 14 HP', apply: (r) => { r.hp = Math.min(r.maxHp, r.hp + 14); return 'It tastes of rain and old coins. You feel better.'; } },
      { label: 'Walk away', hint: 'Nothing happens', apply: () => 'The humming follows you for one floor.' },
    ] },
  { id: 'candle-shrine', title: 'Shrine of Candles', icon: 'flame',
    body: 'Nine hundred candles, one unlit. A plaque reads: LIGHT IT WITH SOMETHING OF YOURS.',
    choices: [
      { label: 'Offer 8 HP', hint: 'Upgrade a random card', can: (r) => r.hp > 8,
        apply: (r) => { r.hp -= 8; const c = r.deck.filter((x) => !x.up); if (c.length) c[Math.floor(r.rng() * c.length)].up = true; return 'The flame takes. One of your cards burns brighter.'; } },
      { label: 'Take the wax', hint: 'Gain 45 gold', apply: (r) => { r.gold += 45; return 'You sell the wax to nobody in particular. Somehow, gold.'; } },
    ] },
  { id: 'drowned-library', title: 'The Drowned Library', icon: 'eye',
    body: 'Books swell like sponges. One page is still legible: a technique for burning brighter.',
    choices: [
      { label: 'Study the page', hint: 'Gain a random uncommon or rare card',
        apply: (r) => { const id = rollRewardCard(r.rng, 6, true); r.deck.push(makeCard(id)); return 'You memorize it before the ink runs.'; } },
      { label: 'Rest among the stacks', hint: 'Heal 10 HP', apply: (r) => { r.hp = Math.min(r.maxHp, r.hp + 10); return 'Quiet, but for the dripping.'; } },
    ] },
  { id: 'gambling-imp', title: 'The Gambling Imp', icon: 'coin',
    body: '"Double or nothing, keeper!" The imp shakes a cup of knucklebones. It is definitely cheating.',
    choices: [
      { label: 'Bet 40 gold', hint: '55% to win 90 gold', can: (r) => r.gold >= 40,
        apply: (r) => { r.gold -= 40; if (r.rng() < 0.55) { r.gold += 90; return 'You win. The imp applauds with too many hands.'; } return 'You lose. The imp bows, delighted.'; } },
      { label: 'Refuse politely', hint: 'Gain 15 gold for your manners', apply: (r) => { r.gold += 15; return '"A keeper with manners!" It tips you.'; } },
    ] },
  { id: 'mirror-pool', title: 'The Mirror Pool', icon: 'moon',
    body: 'Your reflection holds a card you do not own, and offers to trade.',
    choices: [
      { label: 'Trade a random card', hint: 'Lose a random card, gain a rare',
        apply: (r) => { const i = Math.floor(r.rng() * r.deck.length); r.deck.splice(i, 1); r.deck.push(makeCard(rollRewardCard(r.rng, 8, true))); return 'The reflection nods, satisfied with the exchange.'; } },
      { label: 'Break the surface', hint: 'Lose 5 HP, gain 60 gold', can: (r) => r.hp > 5,
        apply: (r) => { r.hp -= 5; r.gold += 60; return 'Coins spill from the ripples. Your hand stings.'; } },
    ] },
];

function rollEvent(rng) {
  return EVENTS[Math.floor(rng() * EVENTS.length)];
}
