// relics.js — passive treasures that bend a run's rules. Hooks are applied in
// combat.js (fight start / victory) and state.js (pickup, gold, shop prices).

const RELICS = [
  { id: 'brass-lantern', name: 'Brass Lantern', icon: 'lantern', price: 150,
    text: 'Start each combat with 1 extra Energy.' },
  { id: 'soot-cloak', name: 'Soot Cloak', icon: 'moon', price: 120,
    text: 'Start each combat with 7 Block.' },
  { id: 'moth-charm', name: 'Moth Charm', icon: 'moth', price: 130,
    text: 'Draw 2 extra cards on the first turn of combat.' },
  { id: 'ember-heart', name: 'Ember Heart', icon: 'heart', price: 140,
    text: 'Heal 3 HP after each combat.' },
  { id: 'gilded-wick', name: 'Gilded Wick', icon: 'coin', price: 110,
    text: 'Gain 25% more gold from combat.' },
  { id: 'iron-bell', name: 'Iron Bell', icon: 'bell', price: 160,
    text: 'Start each combat with 1 Might.' },
  { id: 'tide-pearl', name: 'Tide Pearl', icon: 'wave', price: 120,
    text: 'Raise max HP by 12 and heal 12.' },
  { id: 'ash-ledger', name: 'Ash Ledger', icon: 'eye', price: 100,
    text: 'Shop prices are 20% lower.' },
  { id: 'kindling-pouch', name: 'Kindling Pouch', icon: 'flask', price: 130,
    text: 'At combat start, apply 4 Kindling to a random enemy.' },
  { id: 'second-flame', name: 'Second Flame', icon: 'flame', price: 200,
    text: 'The first time you would die, revive at 30% HP instead.' },
  { id: 'quiet-candle', name: 'Quiet Candle', icon: 'spark', price: 90,
    text: 'Resting heals 50% more.' },
  { id: 'storm-compass', name: 'Storm Compass', icon: 'wind', price: 150,
    text: 'Elites and the boss take 15% more damage from you.' },
];

const RELIC_BY_ID = new Map(RELICS.map((r) => [r.id, r]));
function relicDef(id) { return RELIC_BY_ID.get(id); }
function hasRelic(run, id) { return run.relics.includes(id); }

/** A random relic the run does not own yet (null when the pool is dry). */
function rollRelic(rng, run) {
  const pool = RELICS.filter((r) => !run.relics.includes(r.id));
  if (!pool.length) return null;
  return pool[Math.floor(rng() * pool.length)].id;
}

/** Apply pickup side-effects and record the relic. */
function gainRelic(run, id) {
  if (!id || run.relics.includes(id)) return;
  run.relics.push(id);
  if (id === 'tide-pearl') { run.maxHp += 12; run.hp = Math.min(run.maxHp, run.hp + 12); }
}
