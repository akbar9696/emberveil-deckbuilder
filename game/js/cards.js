// cards.js — the Emberveil card pool: every card definition, rarity, cost and effect,
// plus helpers to instantiate, upgrade and describe a card. Combat interprets `fx`.

const RARITY = { starter: 0, common: 1, uncommon: 2, rare: 3 };

// fx keys combat.js understands: dmg, hits, block, draw, energy, kindling (burn stacks),
// exposed (+50% damage taken), dimmed (-25% attack), might (+damage), heal, exhaust,
// retain, all (hits every enemy), dmgPerKindling, blockAsDmg, discardThenDraw,
// loseHp, gold, vulnerableSelf, strengthTurn, blockPerCard, drawPerEnemy, copyToHand.
const CARDS = [
  // ---- starter deck ----
  { id: 'cinder-jab', name: 'Cinder Jab', cost: 1, type: 'Attack', rarity: 'starter', target: 'enemy', icon: 'flame',
    text: 'Deal 7 damage.', fx: { dmg: 7 }, up: { text: 'Deal 10 damage.', fx: { dmg: 10 } } },
  { id: 'lantern-guard', name: 'Lantern Guard', cost: 1, type: 'Skill', rarity: 'starter', target: 'self', icon: 'shield',
    text: 'Gain 7 Block.', fx: { block: 7 }, up: { text: 'Gain 10 Block.', fx: { block: 10 } } },
  { id: 'rekindle', name: 'Rekindle', cost: 0, type: 'Skill', rarity: 'starter', target: 'self', icon: 'spark',
    text: 'Draw 2 cards. Exhaust.', fx: { draw: 2, exhaust: true },
    up: { text: 'Draw 3 cards. Exhaust.', fx: { draw: 3, exhaust: true } } },

  // ---- common ----
  { id: 'twin-sparks', name: 'Twin Sparks', cost: 1, type: 'Attack', rarity: 'common', target: 'enemy', icon: 'spark',
    text: 'Deal 4 damage twice.', fx: { dmg: 4, hits: 2 }, up: { text: 'Deal 5 damage twice.', fx: { dmg: 5, hits: 2 } } },
  { id: 'oil-flask', name: 'Oil Flask', cost: 1, type: 'Skill', rarity: 'common', target: 'enemy', icon: 'flask',
    text: 'Apply 4 Kindling. Kindling burns at turn start.', fx: { kindling: 4 },
    up: { text: 'Apply 6 Kindling. Kindling burns at turn start.', fx: { kindling: 6 } } },
  { id: 'ash-veil', name: 'Ash Veil', cost: 1, type: 'Skill', rarity: 'common', target: 'self', icon: 'moon',
    text: 'Gain 7 Block. Dim ALL enemies (they attack for 25% less).', fx: { block: 7, dimmedAll: 1 },
    up: { text: 'Gain 10 Block. Dim ALL enemies.', fx: { block: 10, dimmedAll: 1 } } },
  { id: 'mark-the-wick', name: 'Mark the Wick', cost: 1, type: 'Skill', rarity: 'common', target: 'enemy', icon: 'eye',
    text: 'Apply 2 Exposed. Exposed enemies take 50% more damage.', fx: { exposed: 2 },
    up: { text: 'Apply 3 Exposed.', fx: { exposed: 3 } } },
  { id: 'shove', name: 'Shove', cost: 0, type: 'Attack', rarity: 'common', target: 'enemy', icon: 'wave',
    text: 'Deal 3 damage. Draw 1 card.', fx: { dmg: 3, draw: 1 }, up: { text: 'Deal 5 damage. Draw 1 card.', fx: { dmg: 5, draw: 1 } } },
  { id: 'ember-step', name: 'Ember Step', cost: 1, type: 'Skill', rarity: 'common', target: 'self', icon: 'boot',
    text: 'Gain 4 Block and 1 Energy.', fx: { block: 4, energy: 1 },
    up: { text: 'Gain 7 Block and 1 Energy.', fx: { block: 7, energy: 1 } } },
  { id: 'soot-sweep', name: 'Soot Sweep', cost: 1, type: 'Attack', rarity: 'common', target: 'all', icon: 'broom',
    text: 'Deal 5 damage to ALL enemies.', fx: { dmg: 5, all: true },
    up: { text: 'Deal 7 damage to ALL enemies.', fx: { dmg: 7, all: true } } },
  { id: 'second-wind', name: 'Second Wind', cost: 1, type: 'Skill', rarity: 'common', target: 'self', icon: 'wind',
    text: 'Discard your hand, then draw that many cards.', fx: { discardThenDraw: true },
    up: { cost: 0, text: 'Discard your hand, then draw that many cards.', fx: { discardThenDraw: true } } },
  { id: 'heavy-bell', name: 'Heavy Bell', cost: 2, type: 'Attack', rarity: 'common', target: 'enemy', icon: 'bell',
    text: 'Deal 14 damage.', fx: { dmg: 14 }, up: { text: 'Deal 18 damage.', fx: { dmg: 18 } } },
  { id: 'tide-wall', name: 'Tide Wall', cost: 2, type: 'Skill', rarity: 'common', target: 'self', icon: 'wave',
    text: 'Gain 12 Block.', fx: { block: 12 }, up: { text: 'Gain 16 Block.', fx: { block: 16 } } },

  // ---- uncommon ----
  { id: 'fan-the-flame', name: 'Fan the Flame', cost: 1, type: 'Attack', rarity: 'uncommon', target: 'enemy', icon: 'flame',
    text: 'Deal 5 damage. Double its Kindling.', fx: { dmg: 5, doubleKindling: true },
    up: { text: 'Deal 8 damage. Double its Kindling.', fx: { dmg: 8, doubleKindling: true } } },
  { id: 'glass-dagger', name: 'Glass Dagger', cost: 1, type: 'Attack', rarity: 'uncommon', target: 'enemy', icon: 'dagger',
    text: 'Deal 7 damage. If the target is Exposed, deal 7 more.', fx: { dmg: 7, bonusIfExposed: 7 },
    up: { text: 'Deal 9 damage. If Exposed, deal 9 more.', fx: { dmg: 9, bonusIfExposed: 9 } } },
  { id: 'mirror-guard', name: 'Mirror Guard', cost: 1, type: 'Skill', rarity: 'uncommon', target: 'enemy', icon: 'shield',
    text: 'Gain 6 Block. Deal damage equal to your Block.', fx: { block: 6, blockAsDmg: true },
    up: { text: 'Gain 9 Block. Deal damage equal to your Block.', fx: { block: 9, blockAsDmg: true } } },
  { id: 'kindled-fury', name: 'Kindled Fury', cost: 2, type: 'Attack', rarity: 'uncommon', target: 'enemy', icon: 'flame',
    text: 'Deal 4 damage plus 2 per Kindling on the target.', fx: { dmg: 4, dmgPerKindling: 2 },
    up: { text: 'Deal 6 damage plus 3 per Kindling.', fx: { dmg: 6, dmgPerKindling: 3 } } },
  { id: 'deep-breath', name: 'Deep Breath', cost: 1, type: 'Skill', rarity: 'uncommon', target: 'self', icon: 'wind',
    text: 'Gain 2 Might. Might adds damage to every hit.', fx: { might: 2 },
    up: { text: 'Gain 3 Might.', fx: { might: 3 } } },
  { id: 'candle-thief', name: 'Candle Thief', cost: 1, type: 'Attack', rarity: 'uncommon', target: 'enemy', icon: 'coin',
    text: 'Deal 8 damage. Gain 12 gold.', fx: { dmg: 8, gold: 12 },
    up: { text: 'Deal 11 damage. Gain 18 gold.', fx: { dmg: 11, gold: 18 } } },
  { id: 'wax-armor', name: 'Wax Armor', cost: 1, type: 'Power', rarity: 'uncommon', target: 'self', icon: 'shield',
    text: 'Power: at the start of your turn, gain 3 Block.', fx: { power: 'waxArmor', powerAmt: 3 },
    up: { text: 'Power: at the start of your turn, gain 5 Block.', fx: { power: 'waxArmor', powerAmt: 5 } } },
  { id: 'moth-swarm', name: 'Moth Swarm', cost: 2, type: 'Attack', rarity: 'uncommon', target: 'all', icon: 'moth',
    text: 'Deal 3 damage to ALL enemies 3 times.', fx: { dmg: 3, hits: 3, all: true },
    up: { text: 'Deal 4 damage to ALL enemies 3 times.', fx: { dmg: 4, hits: 3, all: true } } },
  { id: 'blood-oil', name: 'Blood Oil', cost: 0, type: 'Skill', rarity: 'uncommon', target: 'self', icon: 'flask',
    text: 'Lose 3 HP. Gain 2 Energy. Exhaust.', fx: { loseHp: 3, energy: 2, exhaust: true },
    up: { text: 'Lose 2 HP. Gain 2 Energy. Exhaust.', fx: { loseHp: 2, energy: 2, exhaust: true } } },
  { id: 'patient-ember', name: 'Patient Ember', cost: 1, type: 'Attack', rarity: 'uncommon', target: 'enemy', icon: 'flame',
    text: 'Retain. Deal 10 damage.', fx: { dmg: 10, retain: true },
    up: { text: 'Retain. Deal 14 damage.', fx: { dmg: 14, retain: true } } },
  { id: 'lantern-oath', name: 'Lantern Oath', cost: 1, type: 'Skill', rarity: 'uncommon', target: 'self', icon: 'lantern',
    text: 'Heal 6 HP. Exhaust.', fx: { heal: 6, exhaust: true },
    up: { text: 'Heal 10 HP. Exhaust.', fx: { heal: 10, exhaust: true } } },
  { id: 'echo-chime', name: 'Echo Chime', cost: 1, type: 'Skill', rarity: 'uncommon', target: 'self', icon: 'bell',
    text: 'Add a copy of a random card in your hand to your hand. It costs 0 this turn.', fx: { copyToHand: true, exhaust: true },
    up: { cost: 0, text: 'Add a copy of a random card in your hand. It costs 0 this turn.', fx: { copyToHand: true, exhaust: true } } },

  // ---- rare ----
  { id: 'pyre-dance', name: 'Pyre Dance', cost: 3, type: 'Attack', rarity: 'rare', target: 'all', icon: 'flame',
    text: 'Deal 12 damage to ALL enemies. Apply 3 Kindling to ALL.', fx: { dmg: 12, all: true, kindlingAll: 3 },
    up: { text: 'Deal 16 damage to ALL. Apply 5 Kindling to ALL.', fx: { dmg: 16, all: true, kindlingAll: 5 } } },
  { id: 'heart-of-coal', name: 'Heart of Coal', cost: 2, type: 'Power', rarity: 'rare', target: 'self', icon: 'heart',
    text: 'Power: whenever you play an Attack, apply 2 Kindling to a random enemy.', fx: { power: 'heartOfCoal', powerAmt: 2 },
    up: { text: 'Power: Attacks apply 3 Kindling to a random enemy.', fx: { power: 'heartOfCoal', powerAmt: 3 } } },
  { id: 'veil-of-stars', name: 'Veil of Stars', cost: 2, type: 'Power', rarity: 'rare', target: 'self', icon: 'moon',
    text: 'Power: draw 1 extra card each turn.', fx: { power: 'veilOfStars', powerAmt: 1 },
    up: { cost: 1, text: 'Power: draw 1 extra card each turn.', fx: { power: 'veilOfStars', powerAmt: 1 } } },
  { id: 'final-toll', name: 'Final Toll', cost: 2, type: 'Attack', rarity: 'rare', target: 'enemy', icon: 'bell',
    text: 'Deal 10 damage. Double damage if the target has Kindling.', fx: { dmg: 10, doubleIfKindling: true },
    up: { text: 'Deal 14 damage. Double if it has Kindling.', fx: { dmg: 14, doubleIfKindling: true } } },
  { id: 'gilded-shroud', name: 'Gilded Shroud', cost: 1, type: 'Skill', rarity: 'rare', target: 'self', icon: 'coin',
    text: 'Gain 8 Block. Gain 1 Block per 10 gold you carry.', fx: { block: 8, blockPerGold: 10 },
    up: { text: 'Gain 12 Block. Gain 1 Block per 10 gold.', fx: { block: 12, blockPerGold: 10 } } },
  { id: 'storm-lantern', name: 'Storm Lantern', cost: 2, type: 'Attack', rarity: 'rare', target: 'enemy', icon: 'lantern',
    text: 'Deal 6 damage. Repeat for each card in your hand.', fx: { dmg: 6, hitsPerHand: true },
    up: { text: 'Deal 8 damage. Repeat for each card in your hand.', fx: { dmg: 8, hitsPerHand: true } } },
];

const CARD_BY_ID = new Map(CARDS.map((c) => [c.id, c]));
let uidCounter = 1;

/** Look up a card definition by id. */
function cardDef(id) { return CARD_BY_ID.get(id); }

/** Create a card instance for a deck or hand. */
function makeCard(id, upgraded = false) {
  return { id, up: upgraded, uid: uidCounter++, costOverride: null };
}

/** The effective definition of an instance (upgrade applied). */
function effectiveCard(inst) {
  const def = CARD_BY_ID.get(inst.id);
  if (!inst.up || !def.up) return { ...def, up: false };
  return {
    ...def,
    up: true,
    name: def.name + '+',
    cost: def.up.cost ?? def.cost,
    text: def.up.text ?? def.text,
    fx: def.up.fx ?? def.fx,
  };
}

/** Energy cost of an instance right now (Echo Chime copies cost 0). */
function cardCost(inst) {
  return inst.costOverride ?? effectiveCard(inst).cost;
}

/** The ten-card deck every run begins with. */
function starterDeck() {
  return [
    ...Array.from({ length: 5 }, () => makeCard('cinder-jab')),
    ...Array.from({ length: 4 }, () => makeCard('lantern-guard')),
    makeCard('rekindle'),
  ];
}

/** Weighted random reward pool (no starters), rarity odds shift with floor depth. */
function rewardPool(floor, elite) {
  const rareChance = elite ? 0.22 : 0.06 + floor * 0.008;
  const uncommonChance = elite ? 0.45 : 0.34;
  return { rareChance, uncommonChance };
}

function rollRewardCard(rng, floor, elite) {
  const { rareChance, uncommonChance } = rewardPool(floor, elite);
  const roll = rng();
  const rarity = roll < rareChance ? 'rare' : roll < rareChance + uncommonChance ? 'uncommon' : 'common';
  const pool = CARDS.filter((c) => c.rarity === rarity);
  return pool[Math.floor(rng() * pool.length)].id;
}
