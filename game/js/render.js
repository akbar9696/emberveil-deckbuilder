// render.js — every screen of Emberveil as HTML strings: title, tower map, combat
// (hand, energy orb, deck/discard piles, enemy intents), reward, shop, rest, event
// and the run's end. All art is inline SVG drawn here; main.js wires the clicks.


const ICONS = {
  flame: 'M12 3c2 4 6 6.5 6 11a6 6 0 1 1-12 0c0-3 1.8-5 3-7 .8 1.8 1.8 2.8 3 3.2C11.8 7.6 11.8 5.2 12 3z',
  shield: 'M12 3l7 2.6V12c0 4.6-2.9 7.4-7 9-4.1-1.6-7-4.4-7-9V5.6z',
  spark: 'M12 2v6M12 16v6M2 12h6M16 12h6M4.5 4.5l4 4M15.5 15.5l4 4M19.5 4.5l-4 4M8.5 15.5l-4 4',
  flask: 'M10 3h4M11 3v5.5L5.6 18a2 2 0 0 0 1.8 3h9.2a2 2 0 0 0 1.8-3L13 8.5V3M8 15h8',
  moon: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  wave: 'M2 9c3.3-3 6.7-3 10 0s6.7 3 10 0M2 15c3.3-3 6.7-3 10 0s6.7 3 10 0',
  boot: 'M8 3v10l-3.5 4.5A1.5 1.5 0 0 0 5.7 20H19v-4h-7V3z',
  broom: 'M16 3l-5 9M5 21l2.5-8.5L14 15l-1.5 6zM8 12l5 1.5',
  wind: 'M3 8h10a3 3 0 1 0-3-3M2 13h14a3 3 0 1 1-3 3M3 18h7',
  bell: 'M12 3a6 6 0 0 1 6 6c0 4.5 1.8 6 1.8 6H4.2S6 13.5 6 9a6 6 0 0 1 6-6zM10 19a2.2 2.2 0 0 0 4 0',
  dagger: 'M5 19l8.5-8.5M13 4l7 7-4.5 1L14 7.5zM4 14l6 6M3 21l2.5-2.5',
  coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z',
  moth: 'M12 9C8.5 3.5 3 3 3 7.5c0 4 5 5.5 9 3.5M12 9c3.5-5.5 9-6 9-1.5 0 4-5 5.5-9 3.5M12 8v11M9 21l3-2 3 2',
  heart: 'M12 20.5S4 15.5 4 9.3A4.6 4.6 0 0 1 12 6a4.6 4.6 0 0 1 8 3.3c0 6.2-8 11.2-8 11.2z',
  lantern: 'M9.5 2.5h5M10.5 2.5V5h3V2.5M8 7h8l1.2 11H6.8zM6.5 21h11M12 14.5a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6z',
  sword: 'M5.5 18.5L17 7M14.5 3.5l6 6M12 5l7 7M3.5 15.5l5 5M3 21l3-3',
  skull: 'M12 3a7.5 7.5 0 0 1 7.5 7.5c0 2.8-1.8 4-2 6.5H6.5c-.2-2.5-2-3.7-2-6.5A7.5 7.5 0 0 1 12 3zM9 12.5h.01M15 12.5h.01M10 20v-2.5M14 20v-2.5',
  charge: 'M13 2L4.5 13.5H10L8.8 22l8.7-11.5H12z',
  might: 'M12 3l5.5 6.5H14V21h-4V9.5H6.5z',
};

function iconSvg(name, cls = 'icon') {
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[name] || ICONS.spark}"/></svg>`;
}

/** Original creature portraits, drawn as layered SVG silhouettes with glowing eyes. */
function creatureSvg(art, hue) {
  const eye = (x, y, r = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffe9a8"/><circle cx="${x}" cy="${y}" r="${r * 2.1}" fill="#ffca5f" opacity="0.25"/>`;
  const body = {
    moth: `<ellipse cx="34" cy="52" rx="30" ry="17" fill="${hue}" opacity=".75" transform="rotate(-24 34 52)"/><ellipse cx="86" cy="52" rx="30" ry="17" fill="${hue}" opacity=".75" transform="rotate(24 86 52)"/><ellipse cx="38" cy="82" rx="22" ry="12" fill="${hue}" opacity=".5" transform="rotate(20 38 82)"/><ellipse cx="82" cy="82" rx="22" ry="12" fill="${hue}" opacity=".5" transform="rotate(-20 82 82)"/><ellipse cx="60" cy="66" rx="13" ry="30" fill="#3a2a1c"/><path d="M54 40Q44 22 32 18M66 40Q76 22 88 18" stroke="${hue}" stroke-width="3" fill="none"/>${eye(55, 48)}${eye(65, 48)}`,
    husk: `<path d="M38 112V58q0-26 22-26t22 26v54l-8-9-7 9-7-9-7 9-7-9z" fill="${hue}"/><path d="M38 70q-16 8-14 30M82 70q16 8 14 30" stroke="${hue}" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="60" cy="40" r="17" fill="#2c3e42"/>${eye(53, 40)}${eye(67, 40)}<path d="M50 54q10 5 20 0" stroke="#9fd8d2" stroke-width="2.5" fill="none"/>`,
    imp: `<path d="M60 26q26 8 22 42-3 30-22 44-19-14-22-44-4-34 22-42z" fill="${hue}"/><path d="M42 34Q28 18 20 22q6 14 16 20M78 34q14-16 22-12-6 14-16 20" fill="#8a5a24"/>${eye(50, 56, 4)}${eye(70, 56, 4)}<path d="M46 78q14 10 28 0l-5 8-5-6-4 7-4-7-5 6z" fill="#5a3a14"/><path d="M60 26q3-12 12-14-2 9-6 14" fill="#ff9a3c"/>`,
    eel: `<path d="M14 88Q40 58 62 78t44-26" stroke="${hue}" stroke-width="17" fill="none" stroke-linecap="round"/><path d="M14 88Q40 58 62 78t44-26" stroke="#dff7ef" stroke-width="4" fill="none" stroke-linecap="round" opacity=".5"/><circle cx="104" cy="50" r="13" fill="${hue}"/>${eye(108, 46, 3.4)}<path d="M112 58l7 3-7 4z" fill="#e8fff6"/><path d="M40 66l-6-14M64 84l-2-15" stroke="${hue}" stroke-width="5" stroke-linecap="round"/>`,
    acolyte: `<path d="M32 114l9-54q3-18 19-18t19 18l9 54z" fill="#4a3a6e"/><path d="M41 66q19 9 38 0l3 48H38z" fill="#3a2c58"/><circle cx="60" cy="36" r="15" fill="#1c1430"/><path d="M45 38q1-20 15-20t15 20q-15-8-30 0z" fill="#6a54a8"/>${eye(54, 37)}${eye(66, 37)}<path d="M88 48v46" stroke="#c9a84c" stroke-width="4" stroke-linecap="round"/><path d="M88 26a10 10 0 0 1 10 10l2 7H76l2-7a10 10 0 0 1 10-10z" fill="${hue}"/><circle cx="88" cy="47" r="3.5" fill="#c9a84c"/><path d="M50 84h20" stroke="#c9a84c" stroke-width="3"/>`,
    knight: `<path d="M60 6q14 4 16 18l-10-4q-2-8-6-14z" fill="#c93a3a"/><path d="M34 114V66q0-12 12-15l14-3 14 3q12 3 12 15v48z" fill="${hue}"/><path d="M34 70q-12 4-13 18l13 4zM86 70q12 4 13 18l-13 4z" fill="#8a4a30"/><path d="M43 50V34q0-14 17-14t17 14v16q0 8-17 8t-17-8z" fill="#9a6a4a"/><path d="M47 42h26" stroke="#1c1410" stroke-width="6" stroke-linecap="round"/>${eye(54, 42, 2.4)}${eye(66, 42, 2.4)}<path d="M60 46v10M52 58h16" stroke="#5e3a24" stroke-width="3"/><path d="M90 62l15-34 6 3-12 36z" fill="#d8dce4"/><path d="M44 84h32M60 72v30" stroke="#6e3a24" stroke-width="3.5"/><circle cx="60" cy="84" r="7" fill="#3a2a20" stroke="#c9a84c" stroke-width="2.5"/>`,
    wraith: `<path d="M60 14q30 6 28 44-1 30-12 54l-8-13-8 13-8-13-8 13Q33 88 32 58 30 20 60 14z" fill="${hue}" opacity=".82"/><ellipse cx="60" cy="46" rx="17" ry="21" fill="#eaf4ff" opacity=".85"/>${eye(53, 44, 3.4)}${eye(67, 44, 3.4)}<path d="M52 62q8 6 16 0" stroke="#5a7a9e" stroke-width="3" fill="none"/>`,
    golem: `<rect x="34" y="46" width="52" height="62" rx="10" fill="#4a3428"/><rect x="42" y="20" width="36" height="30" rx="8" fill="#5a4030"/>${eye(52, 34, 3.6)}${eye(68, 34, 3.6)}<path d="M34 58L14 88M86 58l20 30" stroke="#4a3428" stroke-width="15" stroke-linecap="round"/><path d="M48 66l10 12-6 14M72 62l-8 16 8 12" stroke="#ff7a3c" stroke-width="3.5" fill="none"/><circle cx="60" cy="80" r="8" fill="#ffb03c"/><circle cx="60" cy="80" r="15" fill="#ff7a3c" opacity=".3"/>`,
    herald: `<path d="M36 114l8-52q3-18 16-18t16 18l8 52z" fill="#2c4a6e"/><circle cx="60" cy="32" r="15" fill="#7ab8d4"/>${eye(54, 32)}${eye(66, 32)}<path d="M44 22q16-16 32 0l-4 8q-12-8-24 0z" fill="${hue}"/><path d="M30 84q10-8 20 0t20 0 20 0" stroke="#7fd4c1" stroke-width="4" fill="none"/>`,
    djinn: `<path d="M60 16q28 4 26 34-2 24-16 34 8 14-10 28-18-14-10-28-14-10-16-34-2-30 26-34z" fill="${hue}" opacity=".9"/>${eye(50, 46, 4)}${eye(70, 46, 4)}<path d="M44 66q16 12 32 0" stroke="#5e2438" stroke-width="4" fill="none"/><path d="M38 30q-14-8-20 4M82 30q14-8 20 4" stroke="${hue}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    warden: `<path d="M32 114V60q0-24 28-24t28 24v54z" fill="#5e4420"/><circle cx="60" cy="34" r="17" fill="#2e2110"/>${eye(53, 34, 3.6)}${eye(67, 34, 3.6)}<path d="M86 50l22-26M96 44l14 10M108 24l4 14" stroke="#c8ccd4" stroke-width="4" stroke-linecap="round"/><circle cx="44" cy="74" r="6" fill="#ffb03c"/><circle cx="60" cy="86" r="6" fill="#ffb03c"/><circle cx="76" cy="74" r="6" fill="#ffb03c"/>`,
    choir: `<path d="M22 114V66q0-18 14-18t14 18v48zM70 114V66q0-18 14-18t14 18v48zM46 114V54q0-20 14-20t14 20v60z" fill="#33506e"/>${eye(31, 60, 2.6)}${eye(41, 60, 2.6)}${eye(79, 60, 2.6)}${eye(89, 60, 2.6)}${eye(54, 46, 3.2)}${eye(66, 46, 3.2)}<ellipse cx="60" cy="62" rx="6" ry="9" fill="#0e1c2c"/>`,
    bell: `<path d="M60 8q34 4 36 44 1 26 12 38H12q11-12 12-38 2-40 36-44z" fill="${hue}"/><path d="M24 58q36 12 72 0M20 78q40 12 80 0" stroke="#a87f24" stroke-width="4" fill="none"/><circle cx="60" cy="102" r="10" fill="#8a6420"/>${eye(46, 44, 4.4)}${eye(74, 44, 4.4)}<path d="M42 66q18 10 36 0" stroke="#6e5010" stroke-width="4" fill="none"/><path d="M60 8V2M48 4h24" stroke="#8a6420" stroke-width="5" stroke-linecap="round"/>`,
  };
  return `<svg class="creature" viewBox="0 0 120 120" aria-hidden="true">${body[art] || body.moth}</svg>`;
}

/** The Wickkeeper: hooded lantern-bearer, the player's portrait. */
function heroSvg() {
  return `<svg class="creature hero-art" viewBox="0 0 120 120" aria-hidden="true">
    <path d="M34 114l8-52q3-20 18-20t18 20l8 52z" fill="#274b4a"/>
    <path d="M42 62l-8 52h52l-8-52q-18 8-36 0z" fill="#1d3a39"/>
    <circle cx="60" cy="34" r="16" fill="#12262a"/>
    <path d="M44 36q2-22 16-22t16 22q-16-8-32 0z" fill="#35635f"/>
    <circle cx="54" cy="36" r="2.8" fill="#ffe9a8"/><circle cx="66" cy="36" r="2.8" fill="#ffe9a8"/>
    <path d="M78 66l16 6" stroke="#274b4a" stroke-width="9" stroke-linecap="round"/>
    <path d="M94 60v8" stroke="#c9a84c" stroke-width="3"/>
    <rect x="84" y="68" width="20" height="26" rx="3" fill="#3a2c14" stroke="#c9a84c" stroke-width="2.5"/>
    <circle cx="94" cy="81" r="6" fill="#ffb03c"/><circle cx="94" cy="81" r="13" fill="#ff9a3c" opacity=".35"/>
    <path d="M48 114l4-30M72 114l-4-30" stroke="#c9a84c" stroke-width="2" opacity=".6"/>
  </svg>`;
}

function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

/** One playable card face. opts: act, arg, key (hotkey badge), dim, selected, price, sold. */
function cardHtml(inst, opts = {}) {
  const card = effectiveCard(inst);
  const cost = cardCost(inst);
  const cls = ['card', `rarity-${card.rarity}`, `type-${card.type.toLowerCase()}`,
    opts.dim ? 'dim' : '', opts.selected ? 'selected' : '', opts.sold ? 'sold' : ''].join(' ');
  const act = opts.act ? ` data-act="${opts.act}" data-arg="${opts.arg ?? ''}"` : '';
  return `<button class="${cls}"${act} ${opts.sold ? 'disabled' : ''} title="${esc(card.name)} — ${esc(card.text)}">
    <span class="card-cost">${cost}</span>
    ${opts.key ? `<span class="card-key">${opts.key}</span>` : ''}
    <span class="card-name">${esc(card.name)}</span>
    <span class="card-art">${iconSvg(card.icon, 'card-icon')}</span>
    <span class="card-type">${card.type} · ${card.rarity}</span>
    <span class="card-text">${esc(card.text)}</span>
    ${opts.price != null ? `<span class="price-tag">${iconSvg('coin', 'icon sm')} ${opts.price}g</span>` : ''}
    ${opts.sold ? '<span class="sold-tag">SOLD</span>' : ''}
  </button>`;
}

function hpBar(hp, maxHp, cls = '') {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div><span>${Math.max(0, hp)} / ${maxHp}</span></div>`;
}

function statusChips(status, block) {
  const chips = [];
  if (block > 0) chips.push(`<span class="chip block">${iconSvg('shield', 'icon sm')} Block ${block}</span>`);
  if (status.kindling) chips.push(`<span class="chip kindling">${iconSvg('flame', 'icon sm')} Kindling ${status.kindling}</span>`);
  if (status.exposed) chips.push(`<span class="chip exposed">${iconSvg('eye', 'icon sm')} Exposed ${status.exposed}</span>`);
  if (status.dimmed) chips.push(`<span class="chip dimmed">${iconSvg('moon', 'icon sm')} Dimmed ${status.dimmed}</span>`);
  if (status.might) chips.push(`<span class="chip might">${iconSvg('might', 'icon sm')} Might +${status.might}</span>`);
  return chips.length ? `<div class="chips">${chips.join('')}</div>` : '';
}

function floatersHtml(combat, target) {
  return combat.floaters.filter((f) => f.target === target)
    .map((f, i) => `<span class="floater ${f.kind}" style="--i:${i}">${esc(f.text)}</span>`).join('');
}

function topBar(run, muted) {
  const relics = run.relics.map((id) => {
    const r = relicDef(id);
    return `<span class="relic-chip" title="${esc(r.name)}: ${esc(r.text)}">${iconSvg(r.icon, 'icon sm')}</span>`;
  }).join('');
  return `<header class="topbar">
    <span class="logo">${iconSvg('lantern', 'icon')} EMBERVEIL</span>
    <span class="top-hp">${iconSvg('heart', 'icon sm')} ${run.hp}/${run.maxHp}</span>
    <span class="top-gold">${iconSvg('coin', 'icon sm')} ${run.gold} gold</span>
    <span class="top-floor">Floor ${Math.max(1, run.floor + 1)} / 10</span>
    <span class="top-relics">${relics || '<span class="muted-text">no relics yet</span>'}</span>
    <span class="top-spacer"></span>
    <button class="top-btn" data-act="deck">Deck (${run.deck.length})</button>
    <button class="top-btn" data-act="help">How to play</button>
    <button class="top-btn" data-act="mute">${muted ? 'Sound off' : 'Sound on'}</button>
  </header>`;
}

function titleScreen() {
  return `<div class="screen title-screen">
    <div class="title-art">${heroSvg()}<div class="title-bell">${creatureSvg('bell', '#ffd76a')}</div></div>
    <h1>EMBERVEIL</h1>
    <p class="tagline">A roguelike deckbuilder. Climb the drowned bell-tower, draft a deck
    of cinders and chimes, read every enemy intent — and silence The Drowned Bell.</p>
    <div class="title-actions">
      <button class="big-btn primary" data-act="start">Start a run</button>
      <button class="big-btn" data-act="help">How to play</button>
    </div>
    <div class="title-features">
      <span>${iconSvg('sword', 'icon sm')} 30+ cards that combo</span>
      <span>${iconSvg('eye', 'icon sm')} Intents you can plan around</span>
      <span>${iconSvg('bell', 'icon sm')} Elites, shops, events, a boss</span>
      <span>${iconSvg('lantern', 'icon sm')} 12 relics, seeded runs</span>
    </div>
    <p class="keys-hint">Mouse or keys 1–9 to pick a card · E / Space ends the turn · M views the map</p>
  </div>`;
}

function mapScreen(run) {
  const reachable = new Set(reachableRooms(run).map((n) => `${n.col},${n.row}`));
  const visited = new Set(run.visited);
  const x = (col) => 46 + col * 101;
  const y = (row) => 58 + row * 122;
  let edges = '';
  for (const col of run.map.cols) for (const node of col.filter(Boolean)) {
    for (const row of node.edges) {
      const lit = run.pos && node.col === run.pos.col && node.row === run.pos.row;
      edges += `<line x1="${x(node.col)}" y1="${y(node.row)}" x2="${x(node.col + 1)}" y2="${y(row)}" class="map-edge ${lit ? 'lit' : ''}"/>`;
    }
  }
  let nodes = '';
  for (const col of run.map.cols) for (const node of col.filter(Boolean)) {
    const key = `${node.col},${node.row}`;
    const meta = ROOM_TYPES[node.type];
    const state = run.pos && run.pos.col === node.col && run.pos.row === node.row ? 'current'
      : reachable.has(key) ? 'reachable' : visited.has(key) ? 'visited' : 'locked';
    nodes += `<button class="map-node ${node.type} ${state}" style="left:${x(node.col)}px;top:${y(node.row)}px;--c:${meta.color}"
      ${state === 'reachable' ? `data-act="map-node" data-arg="${node.col},${node.row}"` : 'disabled'}
      title="${meta.label} — floor ${node.col + 1}">
      ${iconSvg(meta.icon, 'icon map-icon')}<span class="map-label">${node.type === 'boss' ? 'BOSS' : meta.label}</span>
      ${state === 'visited' ? '<span class="map-check">✓</span>' : ''}
    </button>`;
  }
  const legend = Object.entries(ROOM_TYPES).map(([type, m]) =>
    `<span class="legend-item" style="--c:${m.color}">${iconSvg(m.icon, 'icon sm')} ${m.label}</span>`).join('');
  return `<div class="screen map-screen">
    <div class="map-main">
      <h2>The Tower Chart <span class="muted-text">— seed ${run.seed}</span></h2>
      <div class="map-chart"><svg class="map-edges" viewBox="0 0 1010 360">${edges}</svg>${nodes}</div>
      <p class="map-message">${esc(run.message)}</p>
    </div>
    <aside class="map-side">
      <h3>The road ahead</h3>
      <p>Every column is a floor. Glowing rooms are reachable — pick your route to the Bell.
      Elites guard relics; rests heal or upgrade; the shop sells power.</p>
      <div class="legend">${legend}</div>
      <div class="run-stats">
        <span>Combats won <b>${run.stats.combatsWon}</b></span>
        <span>Elites slain <b>${run.stats.elitesSlain}</b></span>
        <span>Cards in deck <b>${run.deck.length}</b></span>
        <span>Relics <b>${run.relics.length}</b></span>
      </div>
    </aside>
  </div>`;
}

function combatScreen(run) {
  const c = run.combat;
  const targeting = c.selected != null;
  const enemies = c.enemies.map((e, i) => {
    const def = enemyDef(e.defId);
    const view = intentView(e);
    const dead = e.hp <= 0;
    return `<div class="actor enemy ${dead ? 'dead' : ''} ${targeting && !dead ? 'targetable' : ''}"
        ${targeting && !dead ? `data-act="enemy" data-arg="${i}" role="button"` : ''}>
      ${floatersHtml(c, i)}
      <div class="intent ${view.danger >= 18 ? 'danger' : ''}" title="Intent: ${esc(view.label)}">
        ${iconSvg(view.icon, 'icon intent-icon')}<b>${esc(view.text)}</b><span>${esc(view.label)}</span>
      </div>
      <div class="actor-art">${creatureSvg(def.art, def.hue)}</div>
      <div class="actor-name">${esc(e.name)}${def.elite ? ' <em>ELITE</em>' : ''}${def.boss ? ' <em>BOSS</em>' : ''}</div>
      ${hpBar(e.hp, e.maxHp, 'enemy-hp')}
      ${statusChips(e.status, e.block)}
    </div>`;
  }).join('');
  const powers = Object.entries(c.powers).map(([k, v]) =>
    `<span class="chip power">${k === 'waxArmor' ? `Wax Armor ${v}` : k === 'heartOfCoal' ? `Heart of Coal ${v}` : `Veil of Stars +${v}`}</span>`).join('');
  const hand = c.hand.map((inst, i) => {
    const playable = cardCost(inst) <= c.energy && !c.over;
    return `<div class="hand-slot" style="--rot:${(i - (c.hand.length - 1) / 2) * 2.2}deg;--lift:${Math.abs(i - (c.hand.length - 1) / 2) * 3}px">
      ${cardHtml(inst, { act: 'card', arg: i, key: i + 1, dim: !playable, selected: c.selected === i })}
    </div>`;
  }).join('');
  return `<div class="screen combat-screen">
    <div class="arena">
      <div class="actor hero">
        ${floatersHtml(c, 'hero')}
        <div class="hero-badge">${iconSvg('lantern', 'icon sm')} YOU · TURN ${c.turn}</div>
        <div class="actor-art">${heroSvg()}</div>
        <div class="actor-name">The Wickkeeper</div>
        ${hpBar(run.hp, run.maxHp, 'hero-hp')}
        ${statusChips(c.status, c.block)}
        ${powers ? `<div class="chips">${powers}</div>` : ''}
      </div>
      <div class="arena-mid">
        <div class="combat-log">${c.log.slice(-3).map((l) => `<div>${esc(l)}</div>`).join('')}</div>
        ${targeting ? '<div class="target-banner">Choose a target — click an enemy, or Esc to cancel</div>' : ''}
        ${c.over === 'won' ? '<div class="over-banner win">Victory!</div>' : ''}
        ${c.over === 'lost' ? '<div class="over-banner lose">The flame goes out…</div>' : ''}
      </div>
      <div class="enemies">${enemies}</div>
    </div>
    <div class="combat-bottom">
      <div class="energy-orb" title="Energy: spend it to play cards">
        <b>${c.energy}/${c.maxEnergy}</b><span>ENERGY</span>
      </div>
      <div class="pile draw-pile" title="Your draw pile — cards left to draw">
        <div class="pile-card"></div><b>DECK</b><span>${c.drawPile.length}</span>
      </div>
      <div class="hand">${hand || '<div class="empty-hand">No cards in hand — end the turn.</div>'}</div>
      <div class="pile discard-pile" title="Discard pile — reshuffled when the deck runs out">
        <div class="pile-card dim-card"></div><b>DISCARD</b><span>${c.discardPile.length}</span>
        <small>exhaust ${c.exhaustPile.length}</small>
      </div>
      <button class="end-turn" data-act="end-turn" ${c.over ? 'disabled' : ''}>END<br>TURN<span>E</span></button>
    </div>
  </div>`;
}

function rewardScreen(run) {
  const r = run.reward;
  const cards = r.cards.map((id) => cardHtml({ id, up: false, uid: 0, costOverride: null },
    { act: 'reward-card', arg: id })).join('');
  return `<div class="screen reward-screen">
    <h2>${r.kind === 'boss' ? 'The Bell is silent. You win the run!' : r.kind === 'elite' ? 'Elite slain!' : 'Victory!'}</h2>
    <p class="reward-loot">${iconSvg('coin', 'icon sm')} +${r.gold} gold
      ${r.relic ? `· ${iconSvg(relicDef(r.relic).icon, 'icon sm')} Relic: <b>${esc(relicDef(r.relic).name)}</b> — ${esc(relicDef(r.relic).text)}` : ''}</p>
    <p class="muted-text">Choose a card to add to your deck (${run.deck.length} cards), or skip to keep it lean.</p>
    <div class="choice-row">${cards}</div>
    <button class="big-btn" data-act="reward-skip">Skip — take no card</button>
  </div>`;
}

function shopScreen(run) {
  const s = run.shop;
  if (s.removing) {
    const cards = run.deck.map((inst) => cardHtml(inst, { act: 'remove-card', arg: inst.uid })).join('');
    return `<div class="screen shop-screen">
      <h2>Remove a card <span class="muted-text">(${s.removePrice} gold)</span></h2>
      <div class="deck-grid">${cards}</div>
      <button class="big-btn" data-act="shop-back">Back to the shop</button>
    </div>`;
  }
  const cards = s.cards.map((item, i) => cardHtml({ id: item.id, up: false, uid: 0, costOverride: null },
    { act: 'shop-card', arg: i, price: item.price, sold: item.sold, dim: run.gold < item.price })).join('');
  const relics = s.relics.map((item, i) => {
    const r = relicDef(item.id);
    return `<button class="relic-offer ${item.sold ? 'sold' : ''}" data-act="shop-relic" data-arg="${i}" ${item.sold ? 'disabled' : ''}>
      ${iconSvg(r.icon, 'icon relic-icon')}<b>${esc(r.name)}</b><span>${esc(r.text)}</span>
      <span class="price-tag">${iconSvg('coin', 'icon sm')} ${item.price}g</span>
      ${item.sold ? '<span class="sold-tag">SOLD</span>' : ''}
    </button>`;
  }).join('');
  return `<div class="screen shop-screen">
    <h2>${iconSvg('coin', 'icon')} The Wax Merchant <span class="muted-text">— “Everything must glow!” · you have ${run.gold} gold</span></h2>
    <div class="shop-row"><div class="choice-row shop-cards">${cards}</div>
      <div class="shop-side">${relics}
        <button class="relic-offer" data-act="shop-remove" ${s.removed || run.gold < s.removePrice ? 'disabled' : ''}>
          ${iconSvg('broom', 'icon relic-icon')}<b>Card Removal</b>
          <span>${s.removed ? 'Already used this visit.' : 'Remove one card from your deck.'}</span>
          <span class="price-tag">${iconSvg('coin', 'icon sm')} ${s.removePrice}g</span>
        </button>
      </div>
    </div>
    <button class="big-btn primary" data-act="shop-leave">Leave the shop</button>
  </div>`;
}

function restScreen(run) {
  const s = run.rest;
  if (s.upgrading) {
    const cards = run.deck.filter((c) => !c.up)
      .map((inst) => cardHtml(inst, { act: 'upgrade-card', arg: inst.uid })).join('');
    return `<div class="screen rest-screen">
      <h2>Upgrade a card</h2><p class="muted-text">Upgraded cards hit harder, block more, or cost less — forever.</p>
      <div class="deck-grid">${cards || '<p>Every card is already upgraded.</p>'}</div>
      <button class="big-btn" data-act="rest-back">Back</button>
    </div>`;
  }
  const healAmt = Math.round(run.maxHp * 0.3 * (run.relics.includes('quiet-candle') ? 1.5 : 1));
  return `<div class="screen rest-screen">
    <h2>${iconSvg('moon', 'icon')} A Quiet Landing</h2>
    <p class="muted-text">Dry stone, a small fire, the tide far below. Choose one:</p>
    ${s.done ? `<p class="event-result">${esc(s.done)}</p>
      <button class="big-btn primary" data-act="rest-leave">Climb on</button>`
    : `<div class="choice-row">
        <button class="choice-card" data-act="rest-heal">${iconSvg('heart', 'icon big-icon')}
          <b>Rest</b><span>Heal ${healAmt} HP (${run.hp}/${run.maxHp})</span></button>
        <button class="choice-card" data-act="rest-upgrade">${iconSvg('spark', 'icon big-icon')}
          <b>Sharpen</b><span>Upgrade a card in your deck</span></button>
      </div>`}
  </div>`;
}

function eventScreen(run) {
  const e = run.event;
  const choices = e.def.choices.map((ch, i) => {
    const can = !ch.can || ch.can(run);
    return `<button class="choice-card wide" data-act="event-choice" data-arg="${i}" ${can ? '' : 'disabled'}>
      <b>${esc(ch.label)}</b><span>${esc(ch.hint)}${can ? '' : ' — not possible'}</span></button>`;
  }).join('');
  return `<div class="screen event-screen">
    <div class="event-art">${iconSvg(e.def.icon, 'icon event-icon')}</div>
    <h2>${esc(e.def.title)}</h2>
    <p class="event-body">${esc(e.def.body)}</p>
    ${e.result ? `<p class="event-result">${esc(e.result)}</p>
      <button class="big-btn primary" data-act="event-continue">Climb on</button>`
    : `<div class="choice-col">${choices}</div>`}
  </div>`;
}

function endScreen(run) {
  return `<div class="screen end-screen">
    <div class="end-art">${run.won ? creatureSvg('bell', '#ffd76a') : heroSvg()}</div>
    <h1>${run.won ? 'THE BELL IS SILENT' : 'THE FLAME GOES OUT'}</h1>
    <p class="tagline">${run.won
      ? 'Dawn breaks over a quiet sea. The Wickkeeper hangs the lantern and rests.'
      : `The tower keeps your light. You reached floor ${run.floor + 1} of 10.`}</p>
    <div class="end-stats">
      <span>Combats won <b>${run.stats.combatsWon}</b></span>
      <span>Elites slain <b>${run.stats.elitesSlain}</b></span>
      <span>Cards played <b>${run.stats.cardsPlayed}</b></span>
      <span>Damage dealt <b>${run.stats.damageDealt}</b></span>
      <span>Gold earned <b>${run.stats.goldEarned}</b></span>
      <span>Final deck <b>${run.deck.length} cards</b></span>
      <span>Relics <b>${run.relics.length}</b></span>
      <span>Seed <b>${run.seed}</b></span>
    </div>
    <div class="title-actions">
      <button class="big-btn primary" data-act="start">New run</button>
      <button class="big-btn" data-act="title">Title screen</button>
    </div>
  </div>`;
}

function overlayHtml(run) {
  if (!run || !run.overlay) return '';
  if (run.overlay === 'map') {
    return `<div class="overlay"><div class="overlay-box">
      <h2>The Tower Chart</h2>
      ${mapScreen(run)}
      <button class="big-btn primary" data-act="close-overlay">Back to the fight</button>
    </div></div>`;
  }
  if (run.overlay === 'deck') {
    const sorted = [...run.deck].sort((a, b) => effectiveCard(a).name.localeCompare(effectiveCard(b).name));
    return `<div class="overlay"><div class="overlay-box">
      <h2>Your deck (${run.deck.length} cards)</h2>
      <div class="deck-grid">${sorted.map((inst) => cardHtml(inst)).join('')}</div>
      <button class="big-btn primary" data-act="close-overlay">Close</button>
    </div></div>`;
  }
  return `<div class="overlay"><div class="overlay-box help-box">
    <h2>How to play Emberveil</h2>
    <p><b>Goal:</b> climb 10 floors of the drowned bell-tower and defeat The Drowned Bell.
    Each run is a fresh seeded map — routes, cards and relics differ every time.</p>
    <p><b>Combat:</b> you have <b>3 Energy</b> per turn and draw 5 cards. Click a card (or press
    1–9); targeted cards then ask you to click an enemy. The badge above each enemy is its
    <b>intent</b> — exactly what it will do after you end your turn. Block absorbs damage and
    resets each turn.</p>
    <p><b>Statuses:</b> <b>Kindling</b> burns for its stacks before the enemy acts (then drops by 1).
    <b>Exposed</b> takes 50% more damage. <b>Dimmed</b> attacks for 25% less. <b>Might</b> adds
    damage to every hit. Combine them: Mark the Wick, then Glass Dagger; Oil Flask, then Fan the Flame.</p>
    <p><b>The climb:</b> battles earn gold and a choice of 3 cards. Elites guard relics.
    Shops sell cards, relics and card removal. Rests heal or upgrade. Events gamble.
    Death ends the run — the next seed is a new tower.</p>
    <p><b>Keys:</b> 1–9 pick a card · E / Space end turn · M map · Esc cancel / close.</p>
    <button class="big-btn primary" data-act="close-overlay">Close</button>
  </div></div>`;
}

/** Render the whole app for the current global state. */
function renderApp(G) {
  const run = G.run;
  if (!run) return `<div class="stage">${titleScreen()}${overlayHtml({ overlay: G.overlay })}</div>`;
  const screens = {
    map: mapScreen, combat: combatScreen, reward: rewardScreen,
    shop: shopScreen, rest: restScreen, event: eventScreen, end: endScreen,
  };
  return `<div class="stage">${topBar(run, G.muted)}${(screens[run.screen] || mapScreen)(run)}${overlayHtml(run)}</div>`;
}
