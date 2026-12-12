// combat.js — the turn engine: energy, hand, block, statuses (Kindling, Exposed,
// Dimmed, Might), enemy intents telegraphed a turn ahead, and win/lose checks.
// Pure logic over the run state — render.js draws it, main.js feeds it clicks.


let floaterId = 1;

/** Begin a fight for a room kind: battle, elite or boss. */
function startCombat(run, kind) {
  const ids = encounterFor(run.rng, run.floor, kind);
  const combat = {
    kind, turn: 1, energy: 3, maxEnergy: 3, block: 0,
    enemies: ids.map((id) => spawnEnemy(run.rng, id, run.floor)),
    hand: [], drawPile: shuffle(run, run.deck.map((c) => ({ ...c, costOverride: null }))),
    discardPile: [], exhaustPile: [],
    status: { might: 0, dimmed: 0, exposed: 0 },
    powers: {}, selected: null, floaters: [], log: [], over: null,
  };
  run.combat = combat;
  if (hasRelic(run, 'brass-lantern')) combat.energy += 1;
  if (hasRelic(run, 'soot-cloak')) combat.block += 7;
  if (hasRelic(run, 'iron-bell')) combat.status.might += 1;
  if (hasRelic(run, 'kindling-pouch')) {
    const e = combat.enemies[Math.floor(run.rng() * combat.enemies.length)];
    e.status.kindling += 4;
  }
  for (const e of combat.enemies) rollIntent(run, e);
  drawCards(run, 5 + (hasRelic(run, 'moth-charm') ? 2 : 0));
  log(combat, kind === 'boss' ? 'The Drowned Bell tolls for you.' :
    kind === 'elite' ? 'An elite blocks the stair!' : 'Something stirs in the dark…');
  return combat;
}

function shuffle(run, pile) {
  for (let i = pile.length - 1; i > 0; i--) {
    const j = Math.floor(run.rng() * (i + 1));
    [pile[i], pile[j]] = [pile[j], pile[i]];
  }
  return pile;
}

function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discardPile.length) return;
      c.drawPile = shuffle(run, c.discardPile.splice(0));
      log(c, 'Discard shuffled back into the deck.');
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}

function log(c, text) { c.log.push(text); if (c.log.length > 4) c.log.shift(); }
function float(c, target, text, kind) { c.floaters.push({ id: floaterId++, target, text, kind }); }

/** Choose an enemy's next move (its intent), avoiding the same move three times. */
function rollIntent(run, enemy) {
  const def = enemyDef(enemy.defId);
  if (enemy.charging) {
    enemy.intent = { kind: 'attack', dmg: enemy.charging.dmg, hits: enemy.charging.hits, label: enemy.charging.label, unleashed: true };
    enemy.charging = null;
    return;
  }
  const moves = def.boss && enemy.phase === 2 ? def.phase2 : def.moves;
  let pool = moves.filter((m) => !(m.label === enemy.lastMove && enemy.sameMoveCount >= 2));
  if (pool.some((m) => m.kind === 'summon') && run.combat.enemies.length >= 3) {
    pool = pool.filter((m) => m.kind !== 'summon');
  }
  if (pool.some((m) => m.kind === 'mend') && run.combat.enemies.every((e) => e.hp >= e.maxHp)) {
    pool = pool.filter((m) => m.kind !== 'mend');
  }
  const total = pool.reduce((s, m) => s + m.w, 0);
  let roll = run.rng() * total;
  let move = pool[0];
  for (const m of pool) { roll -= m.w; if (roll <= 0) { move = m; break; } }
  enemy.sameMoveCount = move.label === enemy.lastMove ? enemy.sameMoveCount + 1 : 1;
  enemy.lastMove = move.label;
  enemy.intent = { ...move };
}

/** What an intent will actually do, after Might/Dimmed — shown to the player. */
function intentView(enemy) {
  const it = enemy.intent;
  if (!it) return { icon: 'eye', text: '…', label: '' };
  if (it.kind === 'attack' || it.kind === 'charge') {
    let dmg = it.dmg + enemy.status.might;
    if (enemy.status.dimmed > 0) dmg = Math.floor(dmg * 0.75);
    const hits = it.hits > 1 ? ` ×${it.hits}` : '';
    return { icon: it.kind === 'charge' ? 'charge' : 'sword', text: `${dmg}${hits}`, label: it.label, danger: dmg * (it.hits || 1) };
  }
  if (it.kind === 'defend') return { icon: 'shield', text: `+${it.amount}`, label: it.label };
  if (it.kind === 'buff') return { icon: 'might', text: `+${it.amount} Might`, label: it.label };
  if (it.kind === 'hex') return { icon: 'eye', text: it.hex === 'dimmed' ? 'Dims you' : 'Exposes you', label: it.label };
  if (it.kind === 'summon') return { icon: 'moth', text: 'Summons', label: it.label };
  if (it.kind === 'mend') return { icon: 'heart', text: `Heals ${it.amount}`, label: it.label };
  return { icon: 'eye', text: '?', label: it.label };
}

/** Damage an enemy through block, Exposed and relic multipliers. Returns HP lost. */
function damageEnemy(run, enemy, raw) {
  const c = run.combat;
  let dmg = raw;
  if (enemy.status.exposed > 0) dmg = Math.floor(dmg * 1.5);
  const def = enemyDef(enemy.defId);
  if ((def.elite || def.boss) && hasRelic(run, 'storm-compass')) dmg = Math.floor(dmg * 1.15);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const lost = Math.min(enemy.hp, dmg - blocked);
  enemy.hp -= lost;
  enemy.flash = Date.now();
  run.stats.damageDealt += lost;
  float(c, run.combat.enemies.indexOf(enemy), blocked && !lost ? 'Blocked' : `-${lost}`, lost ? 'dmg' : 'block');
  if (def.boss && enemy.phase === 1 && enemy.hp > 0 && enemy.hp <= enemy.maxHp / 2) {
    enemy.phase = 2;
    enemy.status.might += 2;
    log(c, 'The Bell cracks! Its peal turns furious (+2 Might).');
    float(c, run.combat.enemies.indexOf(enemy), 'CRACKED!', 'buff');
  }
  return lost;
}

/** Damage the player through block and Exposed; Second Flame can save a run. */
function damagePlayer(run, raw) {
  const c = run.combat;
  let dmg = raw;
  if (c.status.exposed > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(c.block, dmg);
  c.block -= blocked;
  const lost = dmg - blocked;
  run.hp -= lost;
  float(c, 'hero', blocked && !lost ? 'Blocked' : `-${lost}`, lost ? 'hurt' : 'block');
  if (run.hp <= 0 && hasRelic(run, 'second-flame') && !run.revived) {
    run.revived = true;
    run.hp = Math.ceil(run.maxHp * 0.3);
    log(c, 'The Second Flame flares — you refuse to go out!');
    float(c, 'hero', 'REVIVED', 'buff');
  }
  return lost;
}

function aliveEnemies(c) { return c.enemies.filter((e) => e.hp > 0); }

/**
 * Play hand[handIdx] at enemies[targetIdx] (ignored for self/all cards).
 * Returns false when the play is illegal (cost, dead target, fight over).
 */
function playCard(run, handIdx, targetIdx = null) {
  const c = run.combat;
  if (!c || c.over) return false;
  const inst = c.hand[handIdx];
  if (!inst) return false;
  const card = effectiveCard(inst);
  const cost = cardCost(inst);
  if (cost > c.energy) return false;
  let target = null;
  if (card.target === 'enemy') {
    target = c.enemies[targetIdx];
    if (!target || target.hp <= 0) return false;
  }
  c.energy -= cost;
  c.hand.splice(handIdx, 1);
  c.selected = null;
  run.stats.cardsPlayed++;
  const fx = card.fx;
  const targets = card.target === 'all' ? aliveEnemies(c) : target ? [target] : [];

  if (fx.block) {
    let block = fx.block + (fx.blockPerGold ? Math.floor(run.gold / fx.blockPerGold) : 0);
    c.block += block;
    float(c, 'hero', `+${block} Block`, 'block');
  }
  if (fx.might) { c.status.might += fx.might; float(c, 'hero', `+${fx.might} Might`, 'buff'); }
  if (fx.energy) { c.energy += fx.energy; float(c, 'hero', `+${fx.energy} Energy`, 'buff'); }
  if (fx.heal) { const healed = Math.min(run.maxHp - run.hp, fx.heal); run.hp += healed; float(c, 'hero', `+${healed} HP`, 'heal'); }
  if (fx.loseHp) { run.hp -= fx.loseHp; float(c, 'hero', `-${fx.loseHp} HP`, 'hurt'); }
  if (fx.gold) { run.gold += fx.gold; float(c, 'hero', `+${fx.gold} gold`, 'gold'); }
  if (fx.power) {
    c.powers[fx.power] = (c.powers[fx.power] || 0) + fx.powerAmt;
    float(c, 'hero', card.name, 'buff');
    log(c, `${card.name} takes hold.`);
  }
  if (fx.dimmedAll) for (const e of aliveEnemies(c)) e.status.dimmed += fx.dimmedAll;

  for (const e of targets) {
    if (fx.kindling) { e.status.kindling += fx.kindling; float(c, c.enemies.indexOf(e), `+${fx.kindling} Kindling`, 'kindling'); }
    if (fx.exposed) { e.status.exposed += fx.exposed; float(c, c.enemies.indexOf(e), 'Exposed', 'debuff'); }
    if (fx.doubleKindling && e.status.kindling) {
      e.status.kindling *= 2;
      float(c, c.enemies.indexOf(e), `Kindling ×2 (${e.status.kindling})`, 'kindling');
    }
  }
  if (fx.kindlingAll) for (const e of aliveEnemies(c)) e.status.kindling += fx.kindlingAll;

  if (fx.dmg || fx.blockAsDmg) {
    for (const e of targets) {
      if (e.hp <= 0) continue;
      let per = fx.blockAsDmg ? c.block : fx.dmg + c.status.might;
      if (fx.dmgPerKindling) per += fx.dmgPerKindling * e.status.kindling;
      if (fx.bonusIfExposed && e.status.exposed > 0) per += fx.bonusIfExposed;
      if (fx.doubleIfKindling && e.status.kindling > 0) per *= 2;
      if (c.status.dimmed > 0 && !fx.blockAsDmg) per = Math.floor(per * 0.75);
      const hits = fx.hitsPerHand ? c.hand.length + 1 : fx.hits || 1;
      for (let h = 0; h < hits && e.hp > 0; h++) damageEnemy(run, e, per);
    }
  }
  if (card.type === 'Attack' && c.powers.heartOfCoal) {
    const pool = aliveEnemies(c);
    if (pool.length) {
      const e = pool[Math.floor(run.rng() * pool.length)];
      e.status.kindling += c.powers.heartOfCoal;
      float(c, c.enemies.indexOf(e), `+${c.powers.heartOfCoal} Kindling`, 'kindling');
    }
  }
  if (fx.copyToHand && c.hand.length) {
    const src = c.hand[Math.floor(run.rng() * c.hand.length)];
    const copy = makeCard(src.id, src.up);
    copy.costOverride = 0;
    c.hand.push(copy);
    log(c, 'The chime echoes a card into your hand.');
  }
  if (fx.discardThenDraw) {
    const n = c.hand.length;
    c.discardPile.push(...c.hand.splice(0).map((x) => ({ ...x, costOverride: null })));
    drawCards(run, n);
  }
  if (fx.draw) drawCards(run, fx.draw);

  if (card.type !== 'Power') {
    (fx.exhaust ? c.exhaustPile : c.discardPile).push({ ...inst, costOverride: null });
  }
  log(c, `You play ${card.name}.`);
  checkCombatEnd(run);
  return true;
}

/** End the player turn: Kindling burns, enemies act on their intents, new turn. */
function endTurn(run) {
  const c = run.combat;
  if (!c || c.over) return;
  c.selected = null;
  // Retain cards stay; the rest are discarded.
  const kept = [];
  for (const inst of c.hand) {
    if (effectiveCard(inst).fx.retain) kept.push(inst);
    else c.discardPile.push({ ...inst, costOverride: null });
  }
  c.hand = kept;

  // Kindling burns before enemies act — a planned kill can cancel an intent.
  for (const e of aliveEnemies(c)) {
    if (e.status.kindling > 0) {
      const burn = e.status.kindling;
      e.status.kindling = Math.max(0, e.status.kindling - 1);
      const lost = Math.min(e.hp, burn);
      e.hp -= lost;
      float(c, c.enemies.indexOf(e), `-${lost} burn`, 'kindling');
      if (e.hp <= 0) log(c, `${e.name} burns away before it can act!`);
    }
  }
  if (checkCombatEnd(run)) return;

  for (const e of aliveEnemies(c)) {
    actOnIntent(run, e);
    if (run.hp <= 0) { checkCombatEnd(run); return; }
  }
  // Statuses tick down after a full round.
  for (const e of c.enemies) {
    e.status.exposed = Math.max(0, e.status.exposed - 1);
    e.status.dimmed = Math.max(0, e.status.dimmed - 1);
    e.block = 0;
  }
  c.status.exposed = Math.max(0, c.status.exposed - 1);
  c.status.dimmed = Math.max(0, c.status.dimmed - 1);

  c.turn++;
  c.block = 0;
  c.energy = c.maxEnergy;
  if (c.powers.waxArmor) c.block += c.powers.waxArmor;
  for (const e of aliveEnemies(c)) rollIntent(run, e);
  drawCards(run, 5 + (c.powers.veilOfStars || 0));
  log(c, `Turn ${c.turn}. The intents above each enemy are what comes next.`);
}

function actOnIntent(run, e) {
  const c = run.combat;
  const it = e.intent;
  if (!it) return;
  if (it.kind === 'attack') {
    let dmg = it.dmg + e.status.might;
    if (e.status.dimmed > 0) dmg = Math.floor(dmg * 0.75);
    for (let h = 0; h < (it.hits || 1); h++) damagePlayer(run, dmg);
    log(c, `${e.name}: ${it.label} (${dmg}${it.hits > 1 ? ' ×' + it.hits : ''}).`);
  } else if (it.kind === 'charge') {
    e.charging = { dmg: it.dmg, hits: it.hits, label: it.label };
    log(c, `${e.name} is ${it.label.toLowerCase()} — brace or kill it!`);
    float(c, c.enemies.indexOf(e), 'CHARGING', 'debuff');
  } else if (it.kind === 'defend') {
    e.block += it.amount;
    if (it.buffSelf) e.status.might += it.buffSelf;
    float(c, c.enemies.indexOf(e), `+${it.amount} Block`, 'block');
    log(c, `${e.name}: ${it.label}.`);
  } else if (it.kind === 'buff') {
    const who = it.all ? aliveEnemies(c) : [e];
    for (const x of who) { x.status.might += it.amount; float(c, c.enemies.indexOf(x), `+${it.amount} Might`, 'buff'); }
    log(c, `${e.name}: ${it.label}.`);
  } else if (it.kind === 'hex') {
    c.status[it.hex] += it.amount;
    float(c, 'hero', it.hex === 'dimmed' ? 'Dimmed' : 'Exposed', 'debuff');
    log(c, `${e.name}: ${it.label}.`);
  } else if (it.kind === 'summon') {
    if (c.enemies.length < 3) {
      const ally = spawnEnemy(run.rng, it.summon, run.floor);
      c.enemies.push(ally);
      rollIntent(run, ally);
      log(c, `${e.name} calls a ${ally.name}!`);
    }
  } else if (it.kind === 'mend') {
    for (const x of aliveEnemies(c)) {
      const healed = Math.min(x.maxHp - x.hp, it.amount);
      if (healed > 0) { x.hp += healed; float(c, c.enemies.indexOf(x), `+${healed} HP`, 'heal'); }
    }
    log(c, `${e.name}: ${it.label}.`);
  }
}

/** Set combat.over and run rewards when a side has fallen. Returns true if over. */
function checkCombatEnd(run) {
  const c = run.combat;
  if (!c || c.over) return !!c?.over;
  if (run.hp <= 0) {
    c.over = 'lost';
    run.won = false;
    return true;
  }
  if (aliveEnemies(c).length === 0) {
    c.over = 'won';
    run.stats.combatsWon++;
    if (c.kind === 'elite') run.stats.elitesSlain++;
    run.hp = Math.min(run.maxHp, run.hp + 3 + (hasRelic(run, 'ember-heart') ? 3 : 0)); // catch your breath
    return true;
  }
  return false;
}

/** Gold, card choices and (for elites/boss) a relic after a victory. */
function combatReward(run) {
  const c = run.combat;
  let gold = c.kind === 'boss' ? 120 : c.kind === 'elite' ? 55 + Math.floor(run.rng() * 30)
    : 16 + Math.floor(run.rng() * 18) + run.floor * 2;
  if (hasRelic(run, 'gilded-wick')) gold = Math.floor(gold * 1.25);
  const cards = [];
  while (cards.length < 3) {
    const id = rollRewardCard(run.rng, run.floor, c.kind !== 'battle');
    if (!cards.includes(id)) cards.push(id);
  }
  const relic = c.kind === 'battle' ? null : rollRelic(run.rng, run);
  return { gold, cards, relic, kind: c.kind };
}

