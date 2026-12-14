// Turn engine: movement ranges, combat forecast, enemy AI, rising tide.
// v4 evolution: event banner state, richer forecast (lethal / HP-after /
// guarded), and a status-chip helper the renderer shows on the panel.
import { BATTLES, CLASSES, COLS, ROWS, TERRAIN, HERO_NAMES, FOE_NAMES } from './data.js';

let uid = 1;
export function makeUnit(cls, side, x, y, name) {
  const c = CLASSES[cls];
  return { id: uid++, cls, side, x, y, name, hp: c.hp, maxHp: c.hp, moved: false, acted: false, flash: 0, hurt: 0 };
}

export function newBattle(index) {
  const b = BATTLES[index];
  uid = 1;
  const units = [];
  b.heroes.forEach(([cls, x, y], i) => units.push(makeUnit(cls, 'hero', x, y, HERO_NAMES[i])));
  b.foes.forEach(([cls, x, y], i) => units.push(makeUnit(cls, 'foe', x, y, FOE_NAMES[i])));
  return {
    battle: index, round: 1, tideIn: 3, waterLevel: 0, units,
    selected: null, hover: null, phase: 'player', over: null,
    log: [`${b.name} begins.`, b.brief, 'Click a hero, then a lit tile to move.'],
    floats: [], arrows: [], kills: 0, losses: 0, damageDealt: 0,
    banner: null,
  };
}

export const tileAt = (state, x, y) => TERRAIN[BATTLES[state.battle].map[y][x]];
export const unitAt = (state, x, y) => state.units.find(u => u.hp > 0 && u.x === x && u.y === y);
export const alive = (state, side) => state.units.filter(u => u.hp > 0 && u.side === side);
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// Big mid-action event banner across the board (tide, kills, round turns).
export function setBanner(state, title, sub, tone) {
  state.banner = { title, sub: sub || '', tone: tone || 'gold', t: 1 };
}

export function moveRange(state, unit) {
  const c = CLASSES[unit.cls];
  const best = new Map([[unit.x + ',' + unit.y, 0]]);
  const queue = [[unit.x, unit.y, 0]];
  while (queue.length) {
    const [x, y, cost] = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const t = tileAt(state, nx, ny);
      let step = t.move;
      if (unit.cls === 'raider' && BATTLES[state.battle].map[ny][nx] === '~') step = 1;
      if (step > 20) continue;
      const occ = unitAt(state, nx, ny);
      if (occ && occ.side !== unit.side) continue;
      const total = cost + step;
      const key = nx + ',' + ny;
      if (total <= c.move && (best.get(key) === undefined || total < best.get(key))) {
        best.set(key, total);
        queue.push([nx, ny, total]);
      }
    }
  }
  best.delete(unit.x + ',' + unit.y);
  for (const key of [...best.keys()]) {
    const [x, y] = key.split(',').map(Number);
    if (unitAt(state, x, y)) best.delete(key);
  }
  return best;
}

export function attackTargets(state, unit) {
  const c = CLASSES[unit.cls];
  const want = unit.cls === 'mender' ? unit.side : (unit.side === 'hero' ? 'foe' : 'hero');
  return alive(state, want).filter(u => u !== unit && dist(unit, u) <= c.range && dist(unit, u) >= 1);
}

export function forecast(state, attacker, defender) {
  const c = CLASSES[attacker.cls];
  const atkH = tileAt(state, attacker.x, attacker.y).height;
  const defTile = tileAt(state, defender.x, defender.y);
  let hit = c.hit - defTile.cover + (atkH > defTile.height ? 10 : 0);
  if (attacker.cls === 'archer' && atkH >= 2) hit += 20;
  hit = Math.max(35, Math.min(98, hit));
  let dmg = c.dmg + Math.max(0, atkH - defTile.height) * 2;
  if (attacker.cls === 'brute' && atkH >= 2) dmg += 4;
  const guarded = state.units.some(u => u.hp > 0 && u.cls === 'warden' && u.side === defender.side && u !== defender && dist(u, defender) === 1);
  if (guarded) dmg = Math.max(1, dmg - 3);
  const hpAfter = Math.max(0, defender.hp - dmg);
  return {
    hit, dmg, cover: defTile.cover, guarded,
    heightBonus: Math.max(0, atkH - defTile.height) * 2,
    hpAfter, lethal: hpAfter === 0,
  };
}

// Visible status chips for the focus panel: why this unit is strong or
// in danger right now, readable without knowing the rules.
export function unitStatuses(state, u) {
  const out = [];
  const t = tileAt(state, u.x, u.y);
  if (t.height >= 2) out.push(['HIGH GROUND +' + (t.height - 1) * 2 + ' DMG', '#ffe45e']);
  if (t.cover > 0) out.push(['COVER ' + t.cover + '%', '#7bf1a8']);
  const guarded = state.units.some(o => o.hp > 0 && o.cls === 'warden' && o.side === u.side && o !== u && dist(o, u) === 1);
  if (guarded) out.push(['GUARDED -3', '#52e08a']);
  if (t.height <= state.waterLevel + 1 && state.tideIn === 1) out.push(['TIDE ZONE -6 SOON', '#ff8fa3']);
  else if (t.height === 0) out.push(['LOW GROUND', '#7ae0ff']);
  if (u.side === 'hero' && u.acted && state.phase === 'player') out.push(['SPENT', '#9fb3c8']);
  if (u.hp <= u.maxHp * 0.3) out.push(['CRITICAL HP', '#ff5252']);
  return out.slice(0, 3);
}

function pushLog(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

export function doMove(state, unit, x, y) {
  pushLog(state, `${unit.name} moves to ${String.fromCharCode(65 + x)}${y + 1}.`);
  unit.x = x; unit.y = y; unit.moved = true;
}

export function doAttack(state, attacker, defender, rng) {
  attacker.acted = true;
  state.arrows.push({ x1: attacker.x, y1: attacker.y, x2: defender.x, y2: defender.y, t: 1, side: attacker.side });
  if (attacker.cls === 'mender') {
    const healed = Math.min(10, defender.maxHp - defender.hp);
    defender.hp += healed;
    state.floats.push({ x: defender.x, y: defender.y, text: '+' + healed, color: '#7bf1a8', t: 1 });
    pushLog(state, `${attacker.name} mends ${defender.name} for ${healed}.`);
    return;
  }
  const f = forecast(state, attacker, defender);
  if (rng() * 100 < f.hit) {
    defender.hp -= f.dmg;
    defender.hurt = 1;
    if (attacker.side === 'hero') state.damageDealt += f.dmg;
    state.floats.push({ x: defender.x, y: defender.y, text: '-' + f.dmg, color: '#ffe45e', t: 1 });
    pushLog(state, `${attacker.name} hits ${defender.name} for ${f.dmg} (${f.hit}% shot).`);
    if (attacker.cls === 'bomber') {
      for (const u of alive(state, defender.side)) {
        if (u !== defender && dist(u, defender) === 1) {
          u.hp -= 4; u.hurt = 1;
          state.floats.push({ x: u.x, y: u.y, text: '-4 splash', color: '#ffb3c1', t: 1 });
          pushLog(state, `Urchin splash catches ${u.name} for 4.`);
        }
      }
    }
    if (attacker.cls === 'lancer') {
      const dx = Math.sign(defender.x - attacker.x), dy = Math.sign(defender.y - attacker.y);
      const behind = unitAt(state, defender.x + dx, defender.y + dy);
      if (behind && behind.side === defender.side) {
        behind.hp -= 5; behind.hurt = 1;
        state.floats.push({ x: behind.x, y: behind.y, text: '-5 pierce', color: '#ffd166', t: 1 });
        pushLog(state, `Pierce spears ${behind.name} behind for 5.`);
      }
    }
    if (attacker.cls === 'harpoon' && defender.hp > 0) {
      const nx = defender.x - Math.sign(defender.x - attacker.x);
      const ny = defender.y - Math.sign(defender.y - attacker.y);
      if (!unitAt(state, nx, ny) && tileAt(state, nx, ny).move < 20) {
        defender.x = nx; defender.y = ny;
        pushLog(state, `${attacker.name} drags ${defender.name} into the shallows.`);
      }
    }
  } else {
    state.floats.push({ x: defender.x, y: defender.y, text: 'MISS', color: '#ffffff', t: 1 });
    pushLog(state, `${attacker.name} misses ${defender.name} — ${f.cover}% cover saved them.`);
  }
  checkEnd(state);
}

export function checkEnd(state) {
  for (const u of state.units) {
    if (u.hp <= 0 && !u.counted) {
      u.counted = true;
      if (u.side === 'foe') state.kills++; else state.losses++;
      pushLog(state, `${u.name} is swept off the reef.`);
      setBanner(state, u.side === 'foe' ? u.name.toUpperCase() + ' SWEPT AWAY!' : u.name.toUpperCase() + ' IS LOST',
        u.side === 'foe' ? 'One fewer foe on the reef' : 'The tide takes another hero',
        u.side === 'foe' ? 'gold' : 'red');
    }
  }
  if (alive(state, 'foe').length === 0) state.over = 'win';
  if (alive(state, 'hero').length === 0) state.over = 'lose';
}

export function endPlayerTurn(state, rng) {
  if (state.over) return;
  state.phase = 'enemy';
  state.selected = null;
  for (const foe of alive(state, 'foe')) {
    if (state.over) break;
    const heroes = alive(state, 'hero');
    if (!heroes.length) break;
    let targets = attackTargets(state, foe);
    if (!targets.length) {
      const range = moveRange(state, foe);
      let bestTile = null, bestScore = 1e9;
      for (const key of range.keys()) {
        const [x, y] = key.split(',').map(Number);
        const near = Math.min(...heroes.map(h => Math.abs(h.x - x) + Math.abs(h.y - y)));
        const height = tileAt(state, x, y).height;
        const score = near * 10 - height * 3 + (tileAt(state, x, y).height <= state.waterLevel ? 25 : 0);
        if (score < bestScore) { bestScore = score; bestTile = [x, y]; }
      }
      if (bestTile) doMove(state, foe, bestTile[0], bestTile[1]);
      targets = attackTargets(state, foe);
    }
    if (targets.length) {
      targets.sort((a, b) => a.hp - b.hp);
      doAttack(state, foe, targets[0], rng);
    }
  }
  if (state.over) return;
  state.tideIn--;
  if (state.tideIn === 0) {
    state.waterLevel = Math.min(1, state.waterLevel + 1);
    state.tideIn = 3;
    pushLog(state, 'THE TIDE RISES — low ground is underwater!');
    setBanner(state, 'TIDE RISES — LOW GROUND TAKES WATER', 'Anyone standing low takes -6 HP', 'sea');
    for (const u of state.units) {
      if (u.hp > 0 && tileAt(state, u.x, u.y).height <= state.waterLevel) {
        u.hp -= 6; u.hurt = 1;
        state.floats.push({ x: u.x, y: u.y, text: '-6 tide', color: '#7ae0ff', t: 1 });
        pushLog(state, `${u.name} is caught by the rising water (-6).`);
      }
    }
    checkEnd(state);
    if (state.over) return;
  }
  state.round++;
  state.phase = 'player';
  for (const u of state.units) { u.moved = false; u.acted = false; }
  pushLog(state, `Round ${state.round} — your move. Tide in ${state.tideIn}.`);
  if (!state.banner) setBanner(state, 'ROUND ' + state.round + ' — YOUR MOVE',
    state.tideIn === 1 ? 'Water rises at the end of this round — climb!' : 'Tide rises in ' + state.tideIn + ' rounds', 'gold');
}

export function turnOrder(state) {
  return state.units.filter(u => u.hp > 0)
    .sort((a, b) => CLASSES[b.cls].speed - CLASSES[a.cls].speed || a.id - b.id);
}
