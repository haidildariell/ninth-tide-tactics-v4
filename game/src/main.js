// Input, game loop and screenshot staging for The Ninth Tide.
// v4 evolution: staged shots carry the event banner, tiny WebAudio
// blips on move/attack/end-turn (no audio files, no network).
import { BOARD, END_BTN, W, H, draw } from './render.js';
import { newBattle, unitAt, moveRange, attackTargets, doMove, doAttack, endPlayerTurn, alive, setBanner } from './engine.js';

const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');
let seed = 1234567;
const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

let state = newBattle(0);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

// Small synthesized sounds, created on first user gesture only.
let audio = null;
function blip(freq, dur, type) {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.08, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + dur);
  } catch (e) { /* sound is decoration; never break the game for it */ }
}

function stagePlay() {
  state = newBattle(0);
  state.round = 2; state.tideIn = 1;
  const byName = n => state.units.find(u => u.name === n);
  Object.assign(byName('Mara'), { x: 5, y: 4, hp: 22 });
  Object.assign(byName('Tobin'), { x: 6, y: 3, hp: 19 });
  Object.assign(byName('Sela'), { x: 5, y: 2, hp: 18 });
  Object.assign(byName('Ivo'), { x: 4, y: 5, hp: 15 });
  Object.assign(byName('Petra'), { x: 6, y: 5, hp: 20 });
  Object.assign(byName('Jun'), { x: 7, y: 4, hp: 17 });
  Object.assign(byName('Ghar'), { x: 8, y: 4, hp: 13 });
  Object.assign(byName('Vex'), { x: 7, y: 3, hp: 8 });
  Object.assign(byName('Morra'), { x: 9, y: 2, hp: 11 });
  Object.assign(byName('Skarn'), { x: 8, y: 5, hp: 29 });
  state.kills = 1; state.damageDealt = 47;
  state.selected = byName('Tobin');
  state.hover = byName('Vex');
  state.arrows.push({ x1: 5, y1: 2, x2: 9, y2: 2, t: 1, side: 'hero' });
  state.floats.push({ x: 9, y: 2, text: '-7', color: '#ffe45e', t: 0.85 });
  state.floats.push({ x: 8, y: 5, text: '-4 splash', color: '#ffb3c1', t: 0.7 });
  setBanner(state, 'ROUND 2 — YOUR MOVE', 'Water rises next round: blue tiles take -6 HP', 'gold');
  state.log = [
    'Round 2 — your move. Tide in 1.',
    'Sela shoots Morra for 7 (85% shot).',
    'Petra lobs an urchin: splash catches Skarn.',
    'Jun skitters through the shallows.',
    'Vex drags Tobin toward the wet sand!',
    'Mara holds the platform: allies guarded.',
    'Tobin can pierce Vex — forecast ready.',
  ];
}

function stageTide() {
  stagePlay();
  state.round = 4; state.tideIn = 3; state.waterLevel = 1;
  state.selected = state.units.find(u => u.name === 'Sela');
  state.hover = state.units.find(u => u.name === 'Morra');
  state.floats = [
    { x: 8, y: 4, text: '-6 tide', color: '#7ae0ff', t: 0.55 },
    { x: 7, y: 3, text: '-6 tide', color: '#7ae0ff', t: 0.35 },
    { x: 9, y: 2, text: '-7', color: '#ffe45e', t: 0.7 },
  ];
  setBanner(state, 'TIDE RISES — LOW GROUND TAKES WATER', 'Ghar and Vex caught low: -6 HP each', 'sea');
  state.log = [
    'THE TIDE RISES — low ground is underwater!',
    'Ghar is caught by the rising water (-6).',
    'Vex is caught by the rising water (-6).',
    'Heroes on high reef stay dry.',
    'Round 4 — your move. Tide in 3.',
    'Sela has the high shot on Morra.',
    'Height is a weapon. Climb or drown.',
  ];
}

function stageCampaign() {
  state = newBattle(1);
  state.selected = state.units.find(u => u.name === 'Mara');
  setBanner(state, 'BATTLE II — CORAL BASTION', 'Drag them down before the water does', 'gold');
  state.log = [
    'Battle II — Coral Bastion begins.',
    'Their bastion sits high. Drag them down.',
    'Harpooners pull foes off platforms.',
    'Archers gain +20 hit from height 2+.',
    'Click a hero, then a lit tile to move.',
  ];
}

function stageVictory() {
  stagePlay();
  state.battle = 2; state.round = 6; state.over = 'win'; state.tideIn = 3;
  state.kills = 8; state.losses = 1; state.damageDealt = 132;
  for (const u of state.units) if (u.side === 'foe') u.hp = 0;
  state.selected = state.units.find(u => u.name === 'Mara');
  state.hover = null;
  state.floats = [];
  state.arrows = [];
  state.banner = null;
  state.log = [
    'The Barnacle King falls!',
    'Battle III cleared in 6 rounds.',
    'The ninth tide breaks on the reef.',
    'Campaign complete — reef held.',
  ];
}

if (shot === 'play') stagePlay();
else if (shot === 'tide') stageTide();
else if (shot === 'campaign') stageCampaign();
else if (shot === 'victory') stageVictory();

function tileFromEvent(ev) {
  const rect = canvas.getBoundingClientRect();
  const mx = (ev.clientX - rect.left) * W / rect.width;
  const my = (ev.clientY - rect.top) * H / rect.height;
  return { mx, my, x: Math.floor((mx - BOARD.x) / BOARD.tile), y: Math.floor((my - BOARD.y) / BOARD.tile) };
}

canvas.addEventListener('mousemove', ev => {
  const { x, y } = tileFromEvent(ev);
  state.hover = (x >= 0 && x < 12 && y >= 0 && y < 9) ? unitAt(state, x, y) : null;
});

canvas.addEventListener('click', ev => {
  const { mx, my, x, y } = tileFromEvent(ev);
  if (mx >= END_BTN.x && mx <= END_BTN.x + END_BTN.w && my >= END_BTN.y && my <= END_BTN.y + END_BTN.h) {
    blip(330, 0.15, 'triangle');
    endPlayerTurn(state, rng);
    return;
  }
  if (state.over || state.phase !== 'player' || x < 0 || x >= 12 || y < 0 || y >= 9) return;
  const clicked = unitAt(state, x, y);
  const sel = state.selected;
  if (sel && !sel.acted && clicked && attackTargets(state, sel).includes(clicked)) {
    blip(sel.cls === 'mender' ? 880 : 180, 0.18, sel.cls === 'mender' ? 'sine' : 'square');
    doAttack(state, sel, clicked, rng);
    if (!state.over && alive(state, 'hero').every(u => u.acted)) endPlayerTurn(state, rng);
    return;
  }
  if (clicked && clicked.side === 'hero') { state.selected = clicked; blip(660, 0.07); return; }
  if (sel && !sel.moved && moveRange(state, sel).has(x + ',' + y)) { doMove(state, sel, x, y); blip(520, 0.09); }
});

addEventListener('keydown', ev => {
  if (ev.code === 'Space') { ev.preventDefault(); blip(330, 0.15, 'triangle'); endPlayerTurn(state, rng); }
  if (ev.key === 'r' || ev.key === 'R') state = newBattle(state.battle);
  if ((ev.key === 'n' || ev.key === 'N') && state.over === 'win' && state.battle < 2) state = newBattle(state.battle + 1);
  if (ev.key === 'Escape') state.selected = null;
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last); last = now;
  for (const f of state.floats) f.t -= dt / 1600;
  state.floats = state.floats.filter(f => f.t > 0);
  for (const u of state.units) if (u.hurt > 0) u.hurt = Math.max(0, u.hurt - dt / 700);
  if (!shot) {
    state.arrows = state.arrows.filter(a => (a.t -= dt / 1400) > 0);
    if (state.banner) { state.banner.t -= dt / 3400; if (state.banner.t <= 0) state.banner = null; }
  }
  draw(ctx, state, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
