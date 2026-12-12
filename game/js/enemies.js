// enemies.js — the creatures of the drowned bell-tower: stats, move sets (their intents),
// encounter tables per depth, and the boss. Combat.js rolls and executes these moves.

// Move kinds: attack (dmg x hits), defend (block), buff (gain Might), hex (Dim/Expose the
// player), summon (call an ally), mend (heal allies), charge (telegraph a huge hit next turn).
const ENEMIES = [
  { id: 'soot-moth', name: 'Soot Moth', hp: [24, 30], tier: 1, art: 'moth', hue: '#c98a4b',
    flavor: 'It eats the light first, then you.',
    moves: [
      { kind: 'attack', dmg: 5, hits: 1, w: 3, label: 'Wing Buffet' },
      { kind: 'attack', dmg: 3, hits: 2, w: 2, label: 'Double Flutter' },
      { kind: 'hex', hex: 'dimmed', amount: 1, w: 1, label: 'Soot Cloud' },
    ] },
  { id: 'brine-husk', name: 'Brine Husk', hp: [34, 42], tier: 1, art: 'husk', hue: '#5f9ea0',
    flavor: 'A drowned keeper, still on shift.',
    moves: [
      { kind: 'attack', dmg: 7, hits: 1, w: 3, label: 'Rusty Hook' },
      { kind: 'defend', amount: 8, w: 2, label: 'Salt Shell' },
      { kind: 'attack', dmg: 5, hits: 1, buffSelf: 1, w: 1, label: 'Bitter Surge' },
    ] },
  { id: 'tallow-imp', name: 'Tallow Imp', hp: [20, 26], tier: 1, art: 'imp', hue: '#e0b34c',
    flavor: 'Made of candle ends and spite.',
    moves: [
      { kind: 'attack', dmg: 6, hits: 1, w: 3, label: 'Wax Claws' },
      { kind: 'buff', amount: 2, w: 1, label: 'Stoke Itself' },
      { kind: 'attack', dmg: 4, hits: 2, w: 2, label: 'Spatter' },
    ] },
  { id: 'gutter-eel', name: 'Gutter Eel', hp: [28, 36], tier: 1, art: 'eel', hue: '#7fd4c1',
    flavor: 'It nests in the flooded stairwell.',
    moves: [
      { kind: 'attack', dmg: 5, hits: 2, w: 3, label: 'Twin Bite' },
      { kind: 'hex', hex: 'exposed', amount: 1, w: 1, label: 'Slime Mark' },
      { kind: 'attack', dmg: 9, hits: 1, w: 1, label: 'Lunge' },
    ] },
  { id: 'bell-acolyte', name: 'Bell Acolyte', hp: [30, 38], tier: 2, art: 'acolyte', hue: '#9a7fd4',
    flavor: 'It rings for the tide, never for you.',
    moves: [
      { kind: 'attack', dmg: 8, hits: 1, w: 2, label: 'Chime Strike' },
      { kind: 'mend', amount: 10, w: 2, label: 'Toll of Mending' },
      { kind: 'buff', amount: 2, all: true, w: 1, label: 'Rallying Peal' },
    ] },
  { id: 'rust-knight', name: 'Rust Knight', hp: [52, 62], tier: 2, art: 'knight', hue: '#b0563a',
    flavor: 'Its oath outlived its body.',
    moves: [
      { kind: 'attack', dmg: 11, hits: 1, w: 3, label: 'Oathblade' },
      { kind: 'defend', amount: 12, w: 2, label: 'Raise Aegis' },
      { kind: 'charge', dmg: 20, hits: 1, w: 1, label: 'Gathering Doom' },
    ] },
  { id: 'mirror-wraith', name: 'Mirror Wraith', hp: [36, 44], tier: 2, art: 'wraith', hue: '#a8c8e8',
    flavor: 'Your reflection, one second late.',
    moves: [
      { kind: 'attack', dmg: 6, hits: 3, w: 2, label: 'Echo Strikes' },
      { kind: 'hex', hex: 'dimmed', amount: 2, w: 1, label: 'Fogged Glass' },
      { kind: 'attack', dmg: 12, hits: 1, w: 2, label: 'Shatter' },
    ] },
  { id: 'coal-golem', name: 'Coal Golem', hp: [58, 70], tier: 2, art: 'golem', hue: '#ff7a3c',
    flavor: 'A furnace that learned to walk.',
    moves: [
      { kind: 'attack', dmg: 10, hits: 1, w: 3, label: 'Slag Fist' },
      { kind: 'buff', amount: 3, w: 1, label: 'Feed the Furnace' },
      { kind: 'attack', dmg: 7, hits: 2, w: 1, label: 'Ember Rain' },
    ] },
  { id: 'tide-herald', name: 'Tide Herald', hp: [44, 54], tier: 3, art: 'herald', hue: '#4b8ac9',
    flavor: 'It announces the flood politely.',
    moves: [
      { kind: 'summon', summon: 'gutter-eel', w: 1, label: 'Call the Flood' },
      { kind: 'attack', dmg: 9, hits: 2, w: 2, label: 'Double Wave' },
      { kind: 'hex', hex: 'exposed', amount: 2, w: 1, label: 'Undertow Mark' },
    ] },
  { id: 'ash-djinn', name: 'Ash Djinn', hp: [48, 58], tier: 3, art: 'djinn', hue: '#d46a9a',
    flavor: 'Three wishes, all of them fires.',
    moves: [
      { kind: 'attack', dmg: 8, hits: 3, w: 2, label: 'Cinder Wish' },
      { kind: 'defend', amount: 14, w: 1, label: 'Smoke Veil' },
      { kind: 'charge', dmg: 24, hits: 1, w: 1, label: 'Third Wish' },
    ] },

  // ---- elites ----
  { id: 'warden-of-wicks', name: 'Warden of Wicks', hp: [96, 110], tier: 4, elite: true, art: 'warden', hue: '#ffb03c',
    flavor: 'It trims flames that climb too high.',
    moves: [
      { kind: 'attack', dmg: 12, hits: 1, w: 3, label: 'Wick Snip' },
      { kind: 'attack', dmg: 6, hits: 3, w: 2, label: 'Trimming Flurry' },
      { kind: 'buff', amount: 2, w: 1, label: 'Tend the Flames' },
      { kind: 'hex', hex: 'dimmed', amount: 2, w: 1, label: 'Snuff' },
    ] },
  { id: 'the-flooded-choir', name: 'The Flooded Choir', hp: [88, 100], tier: 4, elite: true, art: 'choir', hue: '#6a9ad4',
    flavor: 'Twelve voices, one drowned note.',
    moves: [
      { kind: 'summon', summon: 'soot-moth', w: 1, label: 'Raise a Voice' },
      { kind: 'attack', dmg: 14, hits: 1, w: 3, label: 'Drowning Chord' },
      { kind: 'mend', amount: 14, w: 1, label: 'Sustained Note' },
    ] },
  { id: 'iron-tollkeeper', name: 'Iron Tollkeeper', hp: [110, 124], tier: 4, elite: true, art: 'knight', hue: '#8a8f98',
    flavor: 'Every crossing has a price.',
    moves: [
      { kind: 'attack', dmg: 15, hits: 1, w: 3, label: 'Toll of Iron' },
      { kind: 'defend', amount: 16, buffSelf: 1, w: 2, label: 'Gate Stance' },
      { kind: 'charge', dmg: 28, hits: 1, w: 1, label: 'Final Collection' },
    ] },

  // ---- boss ----
  { id: 'drowned-bell', name: 'The Drowned Bell', hp: [160, 160], tier: 5, boss: true, art: 'bell', hue: '#ffd76a',
    flavor: 'When it tolls, the sea answers.',
    moves: [
      { kind: 'attack', dmg: 13, hits: 1, w: 3, label: 'Deep Toll' },
      { kind: 'summon', summon: 'tallow-imp', w: 1, label: 'Ring Up Servants' },
      { kind: 'hex', hex: 'exposed', amount: 2, w: 1, label: 'Marked by the Tide' },
      { kind: 'charge', dmg: 30, hits: 1, w: 1, label: 'The Sea Holds Its Breath' },
    ],
    phase2: [
      { kind: 'attack', dmg: 9, hits: 3, w: 3, label: 'Fractured Peal' },
      { kind: 'buff', amount: 3, w: 1, label: 'Crack and Kindle' },
      { kind: 'attack', dmg: 18, hits: 1, w: 2, label: 'Shattering Toll' },
      { kind: 'charge', dmg: 36, hits: 1, w: 1, label: 'Last Wave' },
    ] },
];

const ENEMY_BY_ID = new Map(ENEMIES.map((e) => [e.id, e]));
function enemyDef(id) { return ENEMY_BY_ID.get(id); }

/** Encounter tables: groups of enemy ids by run depth (floor = map column). */
function encounterFor(rng, floor, kind) {
  if (kind === 'boss') return ['drowned-bell'];
  if (kind === 'elite') {
    const elites = ENEMIES.filter((e) => e.elite);
    return [elites[Math.floor(rng() * elites.length)].id];
  }
  const early = [['soot-moth', 'soot-moth'], ['brine-husk'], ['tallow-imp', 'soot-moth'], ['gutter-eel'], ['tallow-imp', 'tallow-imp']];
  const mid = [['bell-acolyte', 'soot-moth'], ['rust-knight'], ['mirror-wraith', 'tallow-imp'], ['coal-golem'], ['gutter-eel', 'gutter-eel'], ['bell-acolyte', 'brine-husk']];
  const late = [['tide-herald', 'gutter-eel'], ['ash-djinn'], ['rust-knight', 'bell-acolyte'], ['coal-golem', 'tallow-imp'], ['mirror-wraith', 'mirror-wraith'], ['tide-herald', 'soot-moth']];
  const table = floor <= 2 ? early : floor <= 5 ? mid : late;
  return table[Math.floor(rng() * table.length)].slice();
}

/** Spawn a live enemy instance with rolled HP. */
function spawnEnemy(rng, id, floor) {
  const def = enemyDef(id);
  const scale = def.boss || def.elite ? 1 : 0.88 + Math.max(0, floor - 3) * 0.05;
  const hp = Math.round((def.hp[0] + rng() * (def.hp[1] - def.hp[0])) * scale);
  return {
    defId: id, name: def.name, hp, maxHp: hp, block: 0,
    status: { kindling: 0, exposed: 0, dimmed: 0, might: 0 },
    intent: null, lastMove: null, sameMoveCount: 0, charging: null, phase: 1, flash: 0,
  };
}
