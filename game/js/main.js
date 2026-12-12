// main.js — Emberveil's conductor: boots the game, routes clicks and keys into the
// combat/map engines, generates shops, rests, events and rewards, and stages the
// deterministic scenes used for the entry screenshots (#shot=combat|map|reward|shop).


const app = document.getElementById('app');

function draw() { app.innerHTML = renderApp(G); }
function sound(name) { if (!G.muted) sfx[name]?.(); }

function startRun(seed) {
  G.run = newRun(seed);
  G.overlay = null;
  draw();
}

/** Enter the chosen room and set up whatever waits inside. */
function enterRoom(col, row) {
  const run = G.run;
  const node = run.map.cols[col][row];
  if (!node) return;
  run.pos = { col, row };
  run.floor = col;
  if (!run.visited.includes(`${col},${row}`)) run.visited.push(`${col},${row}`);
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(run, node.type);
    run.screen = 'combat';
    sound(node.type === 'boss' ? 'bell' : 'turn');
  } else if (node.type === 'shop') {
    run.shop = makeShop(run);
    run.screen = 'shop';
    sound('coin');
  } else if (node.type === 'rest') {
    run.rest = { done: null, upgrading: false };
    run.screen = 'rest';
  } else if (node.type === 'event') {
    run.event = { def: rollEvent(run.rng), result: null };
    run.screen = 'event';
  }
  draw();
}

function priceFor(run, base) {
  return Math.round(base * (hasRelic(run, 'ash-ledger') ? 0.8 : 1));
}

function makeShop(run) {
  const cards = [];
  while (cards.length < 5) {
    const id = rollRewardCard(run.rng, run.floor, run.rng() < 0.3);
    if (cards.some((c) => c.id === id)) continue;
    const rarity = effectiveCard(makeCard(id)).rarity;
    const base = rarity === 'rare' ? 150 : rarity === 'uncommon' ? 95 : 55;
    cards.push({ id, price: priceFor(run, base + Math.floor(run.rng() * 20)), sold: false });
  }
  const relics = [];
  const owned = [...run.relics];
  while (relics.length < 2) {
    const id = rollRelic(run.rng, { relics: owned });
    if (!id) break;
    owned.push(id);
    relics.push({ id, price: priceFor(run, relicDef(id).price), sold: false });
  }
  return { cards, relics, removePrice: priceFor(run, 75), removed: false, removing: false };
}

function backToMap(message) {
  const run = G.run;
  run.screen = 'map';
  run.combat = null;
  run.message = message;
  draw();
}

/** After a won fight: bank the gold/relic, then offer the card choice. */
function showReward() {
  const run = G.run;
  const reward = combatReward(run);
  gainGold(run, reward.gold);
  if (reward.relic) gainRelic(run, reward.relic);
  run.reward = reward;
  run.screen = 'reward';
  sound('win');
  draw();
}

function finishReward(cardId) {
  const run = G.run;
  if (cardId) run.deck.push(makeCard(cardId));
  if (run.reward.kind === 'boss') {
    run.won = true;
    run.screen = 'end';
    draw();
    return;
  }
  backToMap(cardId ? 'Card added. Choose the next room — the Bell is closer.'
    : 'Deck kept lean. Choose the next room.');
}

function tryPlayCard(handIdx, targetIdx = null) {
  const run = G.run;
  const c = run.combat;
  const inst = c.hand[handIdx];
  if (!inst) return;
  const card = effectiveCard(inst);
  if (card.target === 'enemy' && targetIdx == null) {
    c.selected = c.selected === handIdx ? null : handIdx;
    sound('click');
    draw();
    return;
  }
  c.floaters = [];
  if (playCard(run, handIdx, targetIdx)) {
    sound(card.type === 'Attack' ? 'hit' : card.fx.gold ? 'coin' : 'card');
    draw();
    afterCombatAction();
  } else {
    sound('click');
  }
}

function afterCombatAction() {
  const run = G.run;
  const c = run.combat;
  if (!c?.over || G.shotMode) return;
  if (c.over === 'won') setTimeout(showReward, 1250);
  else setTimeout(() => { run.screen = 'end'; sound('lose'); draw(); }, 1500);
}

const actions = {
  start: () => { sound('bell'); startRun(); },
  title: () => { G.run = null; draw(); },
  help: () => { if (G.run) G.run.overlay = 'help'; else G.overlay = 'help'; draw(); },
  deck: () => { G.run.overlay = 'deck'; draw(); },
  'close-overlay': () => { if (G.run) G.run.overlay = null; G.overlay = null; draw(); },
  mute: () => { G.muted = !G.muted; draw(); },
  'map-node': (arg) => {
    if (G.run.screen !== 'map') return;
    const [col, row] = arg.split(',').map(Number);
    sound('click');
    enterRoom(col, row);
  },
  card: (arg) => tryPlayCard(Number(arg)),
  enemy: (arg) => {
    const c = G.run.combat;
    if (c.selected != null) tryPlayCard(c.selected, Number(arg));
  },
  'end-turn': () => {
    const run = G.run;
    run.combat.floaters = [];
    endTurn(run);
    sound(run.hp > 0 ? 'turn' : 'hurt');
    draw();
    afterCombatAction();
  },
  'reward-card': (arg) => { sound('card'); finishReward(arg); },
  'reward-skip': () => finishReward(null),
  'shop-card': (arg) => {
    const run = G.run;
    const item = run.shop.cards[Number(arg)];
    if (item.sold || run.gold < item.price) return;
    run.gold -= item.price;
    item.sold = true;
    run.deck.push(makeCard(item.id));
    sound('coin');
    draw();
  },
  'shop-relic': (arg) => {
    const run = G.run;
    const item = run.shop.relics[Number(arg)];
    if (item.sold || run.gold < item.price) return;
    run.gold -= item.price;
    item.sold = true;
    gainRelic(run, item.id);
    sound('coin');
    draw();
  },
  'shop-remove': () => { G.run.shop.removing = true; draw(); },
  'shop-back': () => { G.run.shop.removing = false; draw(); },
  'remove-card': (arg) => {
    const run = G.run;
    const idx = run.deck.findIndex((c) => c.uid === Number(arg));
    if (idx < 0 || run.gold < run.shop.removePrice) return;
    run.gold -= run.shop.removePrice;
    run.deck.splice(idx, 1);
    run.shop.removed = true;
    run.shop.removing = false;
    sound('coin');
    draw();
  },
  'shop-leave': () => backToMap('The merchant waves a waxy hand. Choose the next room.'),
  'rest-heal': () => {
    const run = G.run;
    const amt = Math.round(run.maxHp * 0.3 * (hasRelic(run, 'quiet-candle') ? 1.5 : 1));
    const healed = heal(run, amt);
    run.rest.done = `You rest by the small fire and heal ${healed} HP.`;
    sound('card');
    draw();
  },
  'rest-upgrade': () => { G.run.rest.upgrading = true; draw(); },
  'rest-back': () => { G.run.rest.upgrading = false; draw(); },
  'upgrade-card': (arg) => {
    const run = G.run;
    const card = run.deck.find((c) => c.uid === Number(arg));
    if (!card) return;
    card.up = true;
    run.rest.upgrading = false;
    run.rest.done = `${effectiveCard(card).name} burns brighter now.`;
    sound('card');
    draw();
  },
  'rest-leave': () => backToMap('Rested. The stairs continue up.'),
  'event-choice': (arg) => {
    const run = G.run;
    const choice = run.event.def.choices[Number(arg)];
    if (choice.can && !choice.can(run)) return;
    run.event.result = choice.apply(run);
    sound('coin');
    draw();
  },
  'event-continue': () => backToMap('The tower rearranges itself behind you. Choose the next room.'),
};

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-act]');
  if (!el || el.disabled) return;
  actions[el.dataset.act]?.(el.dataset.arg);
});

document.addEventListener('keydown', (event) => {
  const run = G.run;
  if (event.key === 'Escape') {
    if (run?.overlay || G.overlay) actions['close-overlay']();
    else if (run?.combat?.selected != null) { run.combat.selected = null; draw(); }
    return;
  }
  if (!run) {
    if (event.key === 'Enter' || event.key === ' ') actions.start();
    return;
  }
  if (run.screen === 'combat' && !run.overlay) {
    if (/^[1-9]$/.test(event.key)) {
      const idx = Number(event.key) - 1;
      if (run.combat.hand[idx]) tryPlayCard(idx);
    } else if (event.key === 'e' || event.key === 'E' || event.key === ' ') {
      event.preventDefault();
      if (!run.combat.over) actions['end-turn']();
    } else if (event.key === 'm' || event.key === 'M') {
      run.overlay = 'map';
      draw();
    }
  } else if (event.key === 'm' || event.key === 'M') {
    if (run.overlay === 'map') { run.overlay = null; draw(); }
  }
});

/** A mid-run state shared by the screenshot scenes: floor 5, scarred, well-equipped. */
function stagedRun() {
  const run = newRun(424242);
  run.floor = 4;
  run.hp = 54; run.gold = 137;
  run.relics = ['brass-lantern', 'soot-cloak', 'moth-charm', 'ember-heart'];
  for (const id of ['glass-dagger', 'oil-flask', 'fan-the-flame', 'mark-the-wick', 'mirror-guard', 'pyre-dance']) {
    run.deck.push(makeCard(id));
  }
  // Stand on floor 5 with a believable trail behind.
  for (let col = 0; col <= 4; col++) {
    if (!run.map.cols[col][1]) run.map.cols[col][1] = { col, row: 1, type: 'battle', edges: [1] };
    run.visited.push(`${col},1`);
  }
  run.pos = { col: 4, row: 1 };
  run.stats = { combatsWon: 5, cardsPlayed: 41, damageDealt: 386, goldEarned: 214, elitesSlain: 1 };
  run.message = 'Floor 5 cleared. Glowing rooms are reachable — the Bell waits at the top.';
  return run;
}

function stageShot(kind) {
  G.shotMode = kind;
  document.body.classList.add('shot');
  const run = stagedRun();
  G.run = run;
  if (kind === 'combat') {
    startCombat(run, 'battle');
    const c = run.combat;
    const knight = spawnEnemy(run.rng, 'rust-knight', 4);
    knight.hp = 41; knight.maxHp = 58; knight.status.exposed = 2; knight.status.kindling = 6;
    knight.intent = { kind: 'attack', dmg: 12, hits: 1, label: 'Oathblade' };
    const acolyte = spawnEnemy(run.rng, 'bell-acolyte', 4);
    acolyte.hp = 30; acolyte.maxHp = 36; acolyte.block = 6;
    acolyte.intent = { kind: 'buff', amount: 2, all: true, label: 'Rallying Peal' };
    const moth = spawnEnemy(run.rng, 'soot-moth', 4);
    moth.hp = 19; moth.maxHp = 27; moth.status.dimmed = 1;
    moth.intent = { kind: 'attack', dmg: 4, hits: 2, label: 'Double Flutter' };
    c.enemies = [knight, acolyte, moth];
    c.hand = [makeCard('glass-dagger'), makeCard('fan-the-flame'), makeCard('lantern-guard', true),
      makeCard('mark-the-wick'), makeCard('pyre-dance')];
    c.energy = 3; c.maxEnergy = 3; c.block = 8; c.turn = 3;
    c.status.might = 1;
    c.drawPile = run.deck.slice(0, 9);
    c.discardPile = run.deck.slice(9, 13);
    c.exhaustPile = [makeCard('rekindle')];
    c.log = ['Glass Dagger found the Exposed seam.', 'The Acolyte prepares a Rallying Peal.',
      'Turn 3. Intents above each enemy show what comes next.'];
    c.floaters = [
      { id: 901, target: 0, text: '-14', kind: 'dmg' },
      { id: 902, target: 'hero', text: '+8 Block', kind: 'block' },
    ];
    run.screen = 'combat';
  } else if (kind === 'map') {
    run.screen = 'map';
  } else if (kind === 'reward') {
    run.reward = { gold: 64, cards: ['pyre-dance', 'mirror-guard', 'heart-of-coal'], relic: 'storm-compass', kind: 'elite' };
    run.screen = 'reward';
  } else if (kind === 'shop') {
    run.gold = 214;
    run.shop = {
      cards: [
        { id: 'final-toll', price: 152, sold: false },
        { id: 'wax-armor', price: 98, sold: false },
        { id: 'twin-sparks', price: 58, sold: false },
        { id: 'blood-oil', price: 92, sold: false },
        { id: 'veil-of-stars', price: 148, sold: false },
      ],
      relics: [
        { id: 'second-flame', price: 200, sold: false },
        { id: 'iron-bell', price: 160, sold: false },
      ],
      removePrice: 75, removed: false, removing: false,
    };
    run.screen = 'shop';
  }
  draw();
}

const shot = new URLSearchParams(location.search).get('shot')
  || (location.hash.startsWith('#shot=') ? location.hash.slice(6) : null);
if (shot) stageShot(shot);
else draw();
