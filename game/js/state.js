// state.js — one run of Emberveil: seeded RNG, player vitals, deck, relics, map
// position and which screen is showing. Everything else reads or mutates this shape.


/** Deterministic RNG (mulberry32) so a seed always deals the same tower. */
function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomSeed() {
  return Math.floor(Math.random() * 900000) + 100000;
}

/** Fresh run state. Screens: title, map, combat, reward, shop, rest, event, end. */
function newRun(seed = randomSeed()) {
  const rng = makeRng(seed);
  return {
    seed, rng,
    screen: 'map',
    hp: 80, maxHp: 80, gold: 60,
    deck: starterDeck(),
    relics: [],
    map: generateMap(rng),
    pos: null,               // {col,row} of the room the player stands in
    visited: [],             // "col,row" keys already cleared
    floor: 0,
    combat: null, reward: null, shop: null, event: null, rest: null,
    overlay: null,           // 'deck' | 'help' | null
    message: 'Choose your first room. The bell is waiting at the top.',
    stats: { combatsWon: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0, elitesSlain: 0 },
    revived: false,
    won: false,
  };
}

/** The single live run the UI renders (null on the title screen before starting). */
const G = { run: null, muted: false, shotMode: null };

function heal(run, amount) {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + amount);
  return run.hp - before;
}

function gainGold(run, amount) {
  run.gold += amount;
  if (amount > 0) run.stats.goldEarned += amount;
}

/** Rooms the player may enter next: first column, or edges out of the current room. */
function reachableRooms(run) {
  if (!run.pos) return run.map.cols[0].filter(Boolean);
  const here = run.map.cols[run.pos.col][run.pos.row];
  return here.edges.map((row) => run.map.cols[run.pos.col + 1][row]).filter(Boolean);
}
