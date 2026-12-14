// Dense full-screen renderer: board, panels, forecast, log, tide gauge.
// v4 evolution for screenshot legibility: name pills + outlined HP on
// every unit, damage pills on attackable foes, tide-zone markers on
// tiles about to take water, a mid-action event banner, status chips,
// and a forecast box with HP-before/after and a LETHAL tag.
import { BATTLES, CLASSES, COLS, ROWS } from './data.js';
import { tileAt, unitAt, alive, moveRange, attackTargets, forecast, turnOrder, unitStatuses } from './engine.js';

export const W = 1280, H = 720;
export const BOARD = { x: 202, y: 60, tile: 62 };
export const END_BTN = { x: 982, y: 566, w: 272, h: 44 };

function hash(x, y, s) { let n = (x * 374761393 + y * 668265263 + s * 974634) >>> 0; n = (n ^ (n >> 13)) * 1274126177 >>> 0; return ((n ^ (n >> 16)) >>> 0) / 4294967295; }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function text(ctx, s, x, y, size, color, align = 'left', weight = '700') {
  ctx.font = `${weight} ${size}px Verdana, sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
// White text with a dark outline: readable over bright sand and water.
function otext(ctx, s, x, y, size, color, align = 'center') {
  ctx.font = `900 ${size}px Verdana, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 4); ctx.strokeStyle = 'rgba(4,24,38,0.92)';
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function pill(ctx, cx, cy, s, size, bg, fg) {
  ctx.font = `900 ${size}px Verdana, sans-serif`;
  const w = ctx.measureText(s).width + 14;
  ctx.fillStyle = bg; rr(ctx, cx - w / 2, cy - size * 0.78, w, size * 1.56, size * 0.7); ctx.fill();
  text(ctx, s, cx, cy + 0.5, size, fg, 'center', '900');
  return w;
}

function drawTerrain(ctx, state, x, y, time) {
  const ch = BATTLES[state.battle].map[y][x];
  const t = tileAt(state, x, y);
  const px = BOARD.x + x * BOARD.tile, py = BOARD.y + y * BOARD.tile, s = BOARD.tile;
  const submerged = t.height <= state.waterLevel && state.waterLevel > 0;
  ctx.fillStyle = submerged ? '#0e8fc0' : t.color;
  ctx.fillRect(px, py, s, s);
  ctx.fillStyle = submerged ? 'rgba(255,255,255,0.22)' : t.dark;
  ctx.fillRect(px, py + s - 7, s, 7);
  for (let i = 0; i < 7; i++) {
    const hx = px + 5 + hash(x, y, i) * (s - 10), hy = py + 5 + hash(y, x, i + 9) * (s - 14);
    ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.arc(hx, hy, 2 + hash(x, y, i + 3) * 3, 0, 7); ctx.fill();
  }
  if (ch === '~' || submerged) {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 14 + i * 18;
      ctx.beginPath();
      for (let k = 0; k <= 4; k++) ctx.lineTo(px + 6 + k * 13, wy + Math.sin(k * 1.7 + x + i) * 3);
      ctx.stroke();
    }
  }
  if (ch === 'c') {
    ctx.strokeStyle = '#a63d2a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const bx = px + 12 + i * 13;
      ctx.beginPath(); ctx.moveTo(bx, py + s - 6);
      ctx.lineTo(bx + (hash(x, y, i) - 0.5) * 14, py + 16 + hash(y, x, i) * 12); ctx.stroke();
      ctx.fillStyle = '#ffd9cf'; ctx.beginPath(); ctx.arc(bx, py + 14 + hash(y, x, i) * 12, 4, 0, 7); ctx.fill();
    }
  }
  if (ch === 'p') {
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(px + 30, py + 54); ctx.quadraticCurveTo(px + 34, py + 30, px + 40, py + 18); ctx.stroke();
    ctx.strokeStyle = '#176b2c'; ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const a = -0.4 - i * 0.5;
      ctx.beginPath(); ctx.moveTo(px + 40, py + 18);
      ctx.quadraticCurveTo(px + 40 + Math.cos(a) * 20, py + 18 + Math.sin(a) * 14 - 6, px + 40 + Math.cos(a) * 27, py + 18 + Math.sin(a) * 20 + 6);
      ctx.stroke();
    }
  }
  if (ch === 'r') {
    ctx.fillStyle = '#6f675a';
    ctx.beginPath(); ctx.moveTo(px + 10, py + 56); ctx.lineTo(px + 26, py + 10); ctx.lineTo(px + 40, py + 30); ctx.lineTo(px + 52, py + 56); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b3a893';
    ctx.beginPath(); ctx.moveTo(px + 26, py + 10); ctx.lineTo(px + 40, py + 30); ctx.lineTo(px + 30, py + 56); ctx.lineTo(px + 18, py + 56); ctx.closePath(); ctx.fill();
  }
  if (ch === 'w') {
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(px + 8, py + 14, 46, 34);
    ctx.fillStyle = '#e0a05e'; for (let i = 0; i < 4; i++) ctx.fillRect(px + 10, py + 17 + i * 8, 42, 4);
    ctx.fillStyle = '#6e4525'; ctx.fillRect(px + 12, py + 48, 6, 12); ctx.fillRect(px + 44, py + 48, 6, 12);
  }
  if (t.height >= 2) otext(ctx, '▲'.repeat(t.height - 1), px + s - 5, py + 10, 11, '#fff3c4', 'right');
  // Tide-zone warning: this tile takes water at the next rise.
  const danger = !submerged && state.tideIn === 1 && t.height <= state.waterLevel + 1;
  if (danger) {
    const pulse = 0.30 + 0.16 * Math.sin(time / 220 + x + y);
    ctx.fillStyle = `rgba(10,140,220,${pulse})`;
    ctx.fillRect(px + 2, py + 2, s - 4, s - 4);
    otext(ctx, '≈', px + 11, py + 12, 17, '#bdf0ff');
  } else if (t.height === 0 && !submerged && ch !== '~') {
    otext(ctx, '≈', px + 10, py + 11, 13, 'rgba(210,245,255,0.95)');
  }
  ctx.strokeStyle = 'rgba(30,50,60,0.40)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);
}

function drawUnit(ctx, state, u, time) {
  const c = CLASSES[u.cls];
  const px = BOARD.x + u.x * BOARD.tile + BOARD.tile / 2;
  const py = BOARD.y + u.y * BOARD.tile + BOARD.tile / 2 + Math.sin(time / 350 + u.id * 1.7) * 1.6;
  const spent = u.side === 'hero' && u.acted && state.phase === 'player';
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(px, py + 22, 21, 6, 0, 0, 7); ctx.fill();
  // side ring under the token: blue = hero, red = foe, readable far away
  ctx.strokeStyle = u.side === 'hero' ? '#19c2ff' : '#ff3355';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(px, py + 21, 23, 8, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = spent ? '#8b93a1' : c.color;
  ctx.strokeStyle = u.side === 'hero' ? '#06334f' : '#4d0a14';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(px, py, 22, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = u.side === 'hero' ? '#06334f' : '#4d0a14';
  ctx.beginPath(); ctx.moveTo(px - 22, py + 13); ctx.lineTo(px + 22, py + 13); ctx.lineTo(px, py + 28); ctx.closePath(); ctx.fill();
  otext(ctx, c.glyph, px, py - 2, 24, '#ffffff');
  // name pill above the token — never white-on-sand again
  pill(ctx, px, py - 30, u.name, 12, u.side === 'hero' ? 'rgba(4,52,84,0.92)' : 'rgba(84,8,24,0.92)', '#ffffff');
  // HP bar with white frame + outlined number
  ctx.fillStyle = 'rgba(0,0,0,0.65)'; rr(ctx, px - 24, py + 24, 48, 11, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.2; rr(ctx, px - 24, py + 24, 48, 11, 5); ctx.stroke();
  const frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#3ee06f' : frac > 0.25 ? '#ffc93c' : '#ff5252';
  if (frac > 0) { rr(ctx, px - 23, py + 25, 46 * frac, 9, 4); ctx.fill(); }
  otext(ctx, `${Math.max(0, u.hp)}/${u.maxHp}`, px, py + 30, 10, '#ffffff');
  if (u.hurt > 0) { ctx.strokeStyle = `rgba(255,60,60,${u.hurt})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(px, py, 27, 0, 7); ctx.stroke(); }
}

function drawBanner(ctx, state) {
  const b = state.banner;
  if (!b || b.t <= 0) return;
  const cx = BOARD.x + COLS * BOARD.tile / 2;
  const tones = { gold: ['rgba(58,38,2,0.88)', '#ffe45e'], sea: ['rgba(2,52,84,0.90)', '#7ae0ff'], red: ['rgba(72,6,20,0.90)', '#ff8fa3'] };
  const [bg, fg] = tones[b.tone] || tones.gold;
  ctx.globalAlpha = Math.min(1, b.t * 1.6);
  ctx.font = '900 27px Verdana, sans-serif';
  const w = Math.max(ctx.measureText(b.title).width, 340) + 56;
  ctx.fillStyle = bg; rr(ctx, cx - w / 2, BOARD.y + 14, w, b.sub ? 66 : 48, 12); ctx.fill();
  ctx.strokeStyle = fg; ctx.lineWidth = 2.5; rr(ctx, cx - w / 2, BOARD.y + 14, w, b.sub ? 66 : 48, 12); ctx.stroke();
  text(ctx, b.title, cx, BOARD.y + 38, 27, fg, 'center', '900');
  if (b.sub) text(ctx, b.sub, cx, BOARD.y + 64, 14, '#ffffff', 'center', '700');
  ctx.globalAlpha = 1;
}

export function draw(ctx, state, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#063a5c'); grad.addColorStop(1, '#0a5a74');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.05 + hash(i, 3, 1) * 0.12})`;
    ctx.beginPath(); ctx.arc(hash(i, 1, 2) * W, hash(i, 2, 3) * H, 1.5 + hash(i, 4, 5) * 3, 0, 7); ctx.fill();
  }
  // top bar
  ctx.fillStyle = 'rgba(3,25,40,0.94)'; ctx.fillRect(0, 0, W, 52);
  text(ctx, 'THE NINTH TIDE', 16, 20, 25, '#ffe45e', 'left', '900');
  text(ctx, 'reef tactics — the sea rises every 3rd round', 16, 41, 12, '#bfe9ff');
  const b = BATTLES[state.battle];
  text(ctx, b.name, 640, 17, 18, '#ffffff', 'center', '900');
  text(ctx, `Objective: ${b.objective}   •   Heroes ${alive(state, 'hero').length} vs Foes ${alive(state, 'foe').length}`, 640, 38, 13, '#bfe9ff', 'center');
  text(ctx, `ROUND ${state.round}`, 1264, 17, 19, '#ffe45e', 'right', '900');
  text(ctx, state.phase === 'player' ? 'YOUR TURN' : 'ENEMY TURN', 1264, 38, 13, state.phase === 'player' ? '#7bf1a8' : '#ff8fa3', 'right', '900');

  // left campaign panel
  ctx.fillStyle = 'rgba(4,34,54,0.96)'; rr(ctx, 8, 60, 186, 558, 10); ctx.fill();
  ctx.strokeStyle = '#2b9ec6'; ctx.lineWidth = 2; rr(ctx, 8, 60, 186, 558, 10); ctx.stroke();
  text(ctx, 'CAMPAIGN', 101, 80, 15, '#ffe45e', 'center', '900');
  BATTLES.forEach((bt, i) => {
    const y = 98 + i * 92;
    ctx.fillStyle = i === state.battle ? '#17779e' : i < state.battle ? '#0f6b40' : '#0a2c42';
    rr(ctx, 16, y, 170, 84, 8); ctx.fill();
    ctx.strokeStyle = i === state.battle ? '#ffe45e' : '#2b9ec6'; rr(ctx, 16, y, 170, 84, 8); ctx.stroke();
    text(ctx, ['I', 'II', 'III'][i] + (i < state.battle ? '  ✓ cleared' : i === state.battle ? '  ▶ now' : '  locked'), 24, y + 15, 12, '#bfe9ff');
    const words = bt.name.split('—')[1].trim().split(' ');
    text(ctx, words.slice(0, 2).join(' '), 24, y + 36, 15, '#ffffff', 'left', '900');
    text(ctx, words.slice(2).join(' ') || bt.objective, 24, y + 56, 12, '#d9f3ff');
    text(ctx, `${bt.foes.length} foes • tide x3`, 24, y + 72, 11, '#8fd3f4');
  });
  text(ctx, 'TIDE GAUGE', 101, 392, 15, '#7ae0ff', 'center', '900');
  for (let i = 0; i < 3; i++) {
    const filled = i < 3 - state.tideIn;
    ctx.fillStyle = filled ? '#19b6e8' : '#0a2c42';
    rr(ctx, 24 + i * 54, 408, 46, 34, 7); ctx.fill();
    ctx.strokeStyle = '#7ae0ff'; rr(ctx, 24 + i * 54, 408, 46, 34, 7); ctx.stroke();
    text(ctx, '≈', 47 + i * 54, 426, 24, filled ? '#ffffff' : '#2b7ea6', 'center', '900');
  }
  text(ctx, state.tideIn === 1 ? 'WATER RISES NEXT ROUND!' : `water rises in ${state.tideIn} rounds`, 101, 460, 12, state.tideIn === 1 ? '#ff8fa3' : '#bfe9ff', 'center', '900');
  text(ctx, 'low ground: -6 HP', 101, 478, 12, '#bfe9ff', 'center');
  text(ctx, 'LEGEND', 101, 500, 14, '#ffe45e', 'center', '900');
  const legend = [['#12a5c9', 'shallows = slow'], ['#2fae4e', 'palms = 25% cover'], ['#f2603e', 'coral = wall'], ['#ffe08a', 'high reef = +dmg'], ['#19c2ff', 'lit tile = can move'], ['#ff3355', 'red ring = can hit']];
  legend.forEach(([col, s], i) => {
    ctx.fillStyle = col; rr(ctx, 22, 514 + i * 15, 14, 11, 3); ctx.fill();
    text(ctx, s, 42, 520 + i * 15, 11.5, '#d9f3ff');
  });
  text(ctx, '≈ pulsing blue = tide zone', 22, 608, 11.5, '#7ae0ff');

  // board
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrain(ctx, state, x, y, time);
  const sel = state.selected;
  if (sel && sel.hp > 0 && state.phase === 'player' && !state.over) {
    if (!sel.moved) for (const key of moveRange(state, sel).keys()) {
      const [x, y] = key.split(',').map(Number);
      const px = BOARD.x + x * BOARD.tile, py = BOARD.y + y * BOARD.tile;
      ctx.fillStyle = 'rgba(0,190,255,0.42)';
      ctx.fillRect(px + 3, py + 3, BOARD.tile - 6, BOARD.tile - 6);
      ctx.strokeStyle = '#e8fbff'; ctx.lineWidth = 2.5;
      ctx.strokeRect(px + 3, py + 3, BOARD.tile - 6, BOARD.tile - 6);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(px + 31, py + 31, 4, 0, 7); ctx.fill();
    }
    if (!sel.acted) for (const t of attackTargets(state, sel)) {
      const px = BOARD.x + t.x * BOARD.tile + 31, py = BOARD.y + t.y * BOARD.tile + 31;
      ctx.strokeStyle = sel.cls === 'mender' ? '#3ee06f' : '#ff2e4d'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(px, py, 28 + Math.sin(time / 160) * 2, 0, 7); ctx.stroke();
      const f = forecast(state, sel, t);
      const label = sel.cls === 'mender' ? 'MEND +10' : (f.lethal ? `LETHAL ${f.dmg} • ${f.hit}%` : `${f.dmg} DMG • ${f.hit}%`);
      pill(ctx, px, py - 44, label, 12, f.lethal && sel.cls !== 'mender' ? 'rgba(160,10,30,0.95)' : 'rgba(4,24,38,0.92)', f.lethal && sel.cls !== 'mender' ? '#ffe45e' : '#ffffff');
    }
    // selected: thick gold frame + corner brackets
    const sx = BOARD.x + sel.x * BOARD.tile, sy = BOARD.y + sel.y * BOARD.tile;
    ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 4;
    ctx.strokeRect(sx + 2, sy + 2, BOARD.tile - 4, BOARD.tile - 4);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    for (const [cx, cy, dx, dy] of [[sx + 2, sy + 2, 1, 1], [sx + BOARD.tile - 2, sy + 2, -1, 1], [sx + 2, sy + BOARD.tile - 2, 1, -1], [sx + BOARD.tile - 2, sy + BOARD.tile - 2, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(cx + dx * 14, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * 14); ctx.stroke();
    }
  }
  for (const a of state.arrows) {
    const x1 = BOARD.x + a.x1 * BOARD.tile + 31, y1 = BOARD.y + a.y1 * BOARD.tile + 31;
    const x2 = BOARD.x + a.x2 * BOARD.tile + 31, y2 = BOARD.y + a.y2 * BOARD.tile + 31;
    ctx.strokeStyle = a.side === 'hero' ? '#ffe45e' : '#ff8fa3'; ctx.lineWidth = 4.5; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - 46, x2, y2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x2, y2, 6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#06334f'; ctx.lineWidth = 2; ctx.stroke();
  }
  [...state.units].filter(u => u.hp > 0).sort((a, b) => a.y - b.y).forEach(u => drawUnit(ctx, state, u, time));
  for (const f of state.floats) {
    otext(ctx, f.text, BOARD.x + f.x * BOARD.tile + 31, BOARD.y + f.y * BOARD.tile + 2 - (1 - f.t) * 26, 19, f.color);
  }
  ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 3;
  ctx.strokeRect(BOARD.x, BOARD.y, COLS * BOARD.tile, ROWS * BOARD.tile);
  drawBanner(ctx, state);

  // right panel
  ctx.fillStyle = 'rgba(4,34,54,0.96)'; rr(ctx, 954, 60, 318, 558, 10); ctx.fill();
  ctx.strokeStyle = '#2b9ec6'; ctx.lineWidth = 2; rr(ctx, 954, 60, 318, 558, 10); ctx.stroke();
  const focus = sel || state.hover || alive(state, 'hero')[0];
  if (focus) {
    const c = CLASSES[focus.cls];
    ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(992, 98, 24, 0, 7); ctx.fill();
    ctx.strokeStyle = focus.side === 'hero' ? '#19c2ff' : '#ff3355'; ctx.lineWidth = 3.5; ctx.stroke();
    otext(ctx, c.glyph, 992, 99, 24, '#ffffff');
    text(ctx, `${focus.name} — ${c.label}`, 1026, 86, 17, '#ffffff', 'left', '900');
    text(ctx, (focus.side === 'hero' ? 'YOUR HERO' : 'ENEMY') + '  •  ' + c.role, 1026, 108, 12, focus.side === 'hero' ? '#7bf1a8' : '#ff8fa3', 'left', '900');
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; rr(ctx, 970, 126, 286, 18, 9); ctx.fill();
    const ffrac = Math.max(0, focus.hp / focus.maxHp);
    ctx.fillStyle = ffrac > 0.5 ? '#3ee06f' : ffrac > 0.25 ? '#ffc93c' : '#ff5252';
    if (ffrac > 0) { rr(ctx, 971, 127, 284 * ffrac, 16, 8); ctx.fill(); }
    otext(ctx, `HP ${Math.max(0, focus.hp)} / ${focus.maxHp}`, 1113, 135, 13, '#ffffff');
    const stats = [['MOVE', c.move], ['RANGE', c.range], ['DAMAGE', c.dmg], ['HIT', c.hit + '%'], ['SPEED', c.speed], ['HEIGHT', tileAt(state, focus.x, focus.y).height]];
    stats.forEach(([k, v], i) => {
      const x = 970 + (i % 3) * 97, y = 152 + Math.floor(i / 3) * 50;
      ctx.fillStyle = '#0a2c42'; rr(ctx, x, y, 90, 44, 8); ctx.fill();
      ctx.strokeStyle = '#1d5a78'; ctx.lineWidth = 1.2; rr(ctx, x, y, 90, 44, 8); ctx.stroke();
      text(ctx, k, x + 45, y + 12, 11, '#8fd3f4', 'center', '900');
      text(ctx, String(v), x + 45, y + 31, 19, '#ffffff', 'center', '900');
    });
    // status chips: high ground / cover / guarded / tide danger
    let chipX = 970;
    for (const [label, col] of unitStatuses(state, focus)) {
      ctx.font = '900 11px Verdana, sans-serif';
      const w = ctx.measureText(label).width + 16;
      if (chipX + w > 1256) break;
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, chipX, 254, w, 20, 10); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 1.6; rr(ctx, chipX, 254, w, 20, 10); ctx.stroke();
      text(ctx, label, chipX + w / 2, 264, 11, col, 'center', '900');
      chipX += w + 7;
    }
    ctx.fillStyle = '#123f2a'; rr(ctx, 970, 282, 286, 42, 8); ctx.fill();
    text(ctx, 'ABILITY', 982, 294, 11, '#7bf1a8', 'left', '900');
    const ab = c.ability;
    text(ctx, ab.length > 44 ? ab.slice(0, 44) : ab, 982, 312, 12.5, '#eafff1');
    if (ab.length > 44) text(ctx, ab.slice(44), 982, 326, 12.5, '#eafff1');
  }
  // forecast box with HP-before/after
  const target = sel && state.hover && state.hover.side !== sel.side ? state.hover : (sel ? attackTargets(state, sel)[0] : null);
  ctx.fillStyle = '#3a1020'; rr(ctx, 970, 334, 286, 84, 8); ctx.fill();
  ctx.strokeStyle = '#ff8fa3'; ctx.lineWidth = 1.8; rr(ctx, 970, 334, 286, 84, 8); ctx.stroke();
  text(ctx, 'COMBAT FORECAST', 982, 349, 12, '#ff8fa3', 'left', '900');
  if (sel && target) {
    const f = forecast(state, sel, target);
    text(ctx, `${sel.name} → ${target.name}`, 982, 369, 16, '#ffffff', 'left', '900');
    if (f.lethal && sel.cls !== 'mender') pill(ctx, 1206, 349, 'LETHAL', 12, '#a00a1e', '#ffe45e');
    if (sel.cls === 'mender') {
      text(ctx, `Mend +10 HP  •  ${target.hp} → ${Math.min(target.maxHp, target.hp + 10)} HP`, 982, 392, 14, '#7bf1a8', 'left', '900');
    } else {
      text(ctx, `${f.dmg} damage • ${f.hit}% hit • cover ${f.cover}%${f.guarded ? ' • guarded -3' : ''}`, 982, 390, 13.5, '#ffe45e');
      // target HP bar: solid = stays, striped tail = damage taken
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; rr(ctx, 982, 402, 262, 10, 5); ctx.fill();
      ctx.fillStyle = '#ff5252'; rr(ctx, 982, 402, 262 * Math.max(0, target.hp / target.maxHp), 10, 5); ctx.fill();
      ctx.fillStyle = '#3ee06f'; rr(ctx, 982, 402, 262 * (f.hpAfter / target.maxHp), 10, 5); ctx.fill();
      text(ctx, `${target.hp} → ${f.hpAfter} HP`, 1244, 407, 11, '#ffffff', 'right', '900');
    }
  } else {
    text(ctx, 'Select a hero, hover a foe', 982, 372, 14, '#d9f3ff');
    text(ctx, 'to preview damage and hit chance.', 982, 394, 13, '#8fd3f4');
  }
  text(ctx, 'BATTLE LOG', 970, 434, 13, '#ffe45e', 'left', '900');
  const lines = state.log.slice(-5);
  lines.forEach((line, i) => {
    const y = 454 + i * 20;
    if (i === lines.length - 1) {
      ctx.fillStyle = 'rgba(255,228,94,0.16)'; rr(ctx, 966, y - 10, 294, 20, 6); ctx.fill();
    }
    text(ctx, line.length > 44 ? line.slice(0, 44) + '…' : line, 970, y, 12.5, i === lines.length - 1 ? '#ffffff' : '#bfe9ff');
  });
  ctx.fillStyle = state.phase === 'player' && !state.over ? '#ffb703' : '#5b6b7a';
  rr(ctx, END_BTN.x, END_BTN.y, END_BTN.w, END_BTN.h, 10); ctx.fill();
  ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 2; rr(ctx, END_BTN.x, END_BTN.y, END_BTN.w, END_BTN.h, 10); ctx.stroke();
  text(ctx, 'END TURN  (Space)', END_BTN.x + END_BTN.w / 2, END_BTN.y + 22, 18, '#231300', 'center', '900');

  // bottom turn order
  ctx.fillStyle = 'rgba(3,25,40,0.96)'; ctx.fillRect(0, 626, W, 94);
  text(ctx, 'TURN ORDER', 16, 646, 13, '#ffe45e', 'left', '900');
  text(ctx, 'click hero → lit tile = move → red ring = attack', 16, 668, 12.5, '#bfe9ff');
  text(ctx, `kills ${state.kills} • losses ${state.losses} • damage ${state.damageDealt} • R restart`, 16, 690, 12.5, '#8fd3f4');
  turnOrder(state).slice(0, 14).forEach((u, i) => {
    const x = 330 + i * 66, y = 638;
    const c = CLASSES[u.cls];
    ctx.fillStyle = u.side === 'hero' ? '#0d5a7e' : '#6e1626';
    rr(ctx, x, y, 60, 68, 9); ctx.fill();
    ctx.strokeStyle = sel === u ? '#ffe45e' : c.color; ctx.lineWidth = sel === u ? 3.5 : 2;
    rr(ctx, x, y, 60, 68, 9); ctx.stroke();
    ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(x + 30, y + 20, 15, 0, 7); ctx.fill();
    otext(ctx, c.glyph, x + 30, y + 21, 16, '#ffffff');
    text(ctx, u.name, x + 30, y + 43, 11, '#ffffff', 'center', '900');
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; rr(ctx, x + 7, y + 52, 46, 8, 4); ctx.fill();
    const ufrac = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = ufrac > 0.5 ? '#3ee06f' : ufrac > 0.25 ? '#ffc93c' : '#ff5252';
    if (ufrac > 0) { rr(ctx, x + 8, y + 53, 44 * ufrac, 6, 3); ctx.fill(); }
    otext(ctx, `${Math.max(0, u.hp)}`, x + 30, y + 56, 9, '#ffffff');
  });

  if (state.over) {
    ctx.fillStyle = 'rgba(2,18,30,0.72)'; ctx.fillRect(BOARD.x, BOARD.y, COLS * BOARD.tile, ROWS * BOARD.tile);
    const win = state.over === 'win';
    otext(ctx, win ? 'REEF HELD!' : 'THE TIDE WINS', 574, 300, 56, win ? '#ffe45e' : '#ff8fa3');
    text(ctx, win ? `${b.name} cleared in ${state.round} rounds` : 'Your heroes were swept away', 574, 348, 20, '#ffffff', 'center', '900');
    text(ctx, `kills ${state.kills} • losses ${state.losses} • damage ${state.damageDealt}`, 574, 382, 17, '#bfe9ff', 'center');
    text(ctx, win && state.battle < 2 ? 'Press N for the next battle' : 'Press R to play again', 574, 420, 18, '#7bf1a8', 'center', '900');
  }
}
