// The Ninth Tide — campaign, terrain and unit-class data.
// Three battles on one reef chain: the sea rises over the low ground
// at the end of every third round, so height is a weapon.
// v4 evolution: saturated palette + a short role tag per class so the
// board and panels read at a glance in a single screenshot.

export const COLS = 12;
export const ROWS = 9;

export const TERRAIN = {
  '.': { name: 'Reef flat', height: 1, move: 1, cover: 0, color: '#f4c95d', dark: '#dfa93a' },
  ',': { name: 'Wet sand', height: 0, move: 1, cover: 0, color: '#d99a4e', dark: '#bd7f36' },
  '~': { name: 'Shallows', height: 0, move: 2, cover: 0, color: '#12a5c9', dark: '#0b84a8' },
  'c': { name: 'Coral wall', height: 2, move: 99, cover: 30, color: '#f2603e', dark: '#d1462a' },
  'p': { name: 'Palm grove', height: 1, move: 2, cover: 25, color: '#2fae4e', dark: '#1f8a3a' },
  'r': { name: 'Rock spire', height: 3, move: 99, cover: 40, color: '#9a8f7d', dark: '#7c7261' },
  'h': { name: 'High reef', height: 2, move: 2, cover: 15, color: '#ffe08a', dark: '#f0c35c' },
  'w': { name: 'Watch platform', height: 3, move: 2, cover: 20, color: '#c97e42', dark: '#a8622c' },
};

export const CLASSES = {
  lancer:  { label: 'Tide Lancer', role: 'PIERCE', glyph: 'L', hp: 26, move: 4, range: 1, dmg: 9,  hit: 90, speed: 7, ability: 'Pierce: hits the foe behind the target too', color: '#ffb703' },
  archer:  { label: 'Shell Archer', role: 'SNIPER', glyph: 'A', hp: 18, move: 3, range: 3, dmg: 7,  hit: 85, speed: 6, ability: 'High shot: +20 hit from height 2+', color: '#4cc9f0' },
  warden:  { label: 'Reef Warden', role: 'GUARD', glyph: 'W', hp: 34, move: 3, range: 1, dmg: 7,  hit: 85, speed: 4, ability: 'Bulwark: adjacent allies take -3 damage', color: '#52e08a' },
  mender:  { label: 'Foam Mender', role: 'HEALER', glyph: 'M', hp: 18, move: 4, range: 2, dmg: 4,  hit: 95, speed: 5, ability: 'Mend: heal an ally for 10 instead of attacking', color: '#ff8fab' },
  bomber:  { label: 'Urchin Bomber', role: 'SPLASH', glyph: 'B', hp: 20, move: 3, range: 2, dmg: 8,  hit: 80, speed: 3, ability: 'Splash: 4 damage to every foe beside the target', color: '#ff7096' },
  raider:  { label: 'Crab Raider', role: 'SKITTER', glyph: 'R', hp: 24, move: 5, range: 1, dmg: 8,  hit: 88, speed: 8, ability: 'Skitter: ignores shallows movement cost', color: '#ff6b35' },
  harpoon: { label: 'Harpooner', role: 'DRAG', glyph: 'H', hp: 22, move: 3, range: 2, dmg: 10, hit: 82, speed: 5, ability: 'Drag: pulls the target one tile closer', color: '#c77dff' },
  brute:   { label: 'Barnacle Brute', role: 'CRUSH', glyph: 'K', hp: 40, move: 2, range: 1, dmg: 12, hit: 78, speed: 2, ability: 'Crush: +4 damage on high ground', color: '#ef233c' },
};

export const BATTLES = [
  {
    name: 'Battle I — The Drowned Causeway',
    brief: 'Hold the causeway. The ninth tide takes the wet sand first.',
    objective: 'Defeat every raider',
    map: [
      '~~,,....pp~~',
      '~,,,..cc..p~',
      ',,..hh....,,',
      ',.p.hwwh.c.,',
      '....hwwh....',
      ',.c.hhhh.p.,',
      ',,..cc....,,',
      '~,,,....pp,~',
      '~~,,....,,~~',
    ],
    heroes: [['warden', 2, 4], ['lancer', 3, 3], ['archer', 2, 2], ['mender', 1, 4], ['bomber', 3, 5], ['raider', 4, 4]],
    foes: [['raider', 9, 4], ['harpoon', 8, 3], ['archer', 10, 2], ['brute', 9, 5], ['raider', 8, 6], ['bomber', 10, 6], ['lancer', 9, 3]],
  },
  {
    name: 'Battle II — Coral Bastion',
    brief: 'Their bastion sits high. Drag them down before the water does.',
    objective: 'Defeat every defender',
    map: [
      '~~..ccrrcc..',
      '~...c....c.p',
      ',.pp.hh...,,',
      ',....hhwwc.,',
      '....,hwwh...',
      ',.c..hhhh.p,',
      ',,...cc...,,',
      '~..pp....,,~',
      '~~,,....,,~~',
    ],
    heroes: [['warden', 1, 4], ['lancer', 2, 3], ['archer', 1, 2], ['mender', 0, 4], ['harpoon', 2, 5], ['raider', 3, 4]],
    foes: [['brute', 9, 4], ['archer', 8, 2], ['archer', 10, 6], ['warden', 8, 4], ['bomber', 9, 3], ['harpoon', 10, 5], ['raider', 8, 6], ['lancer', 9, 5]],
  },
  {
    name: 'Battle III — The Ninth Tide',
    brief: 'The last reef. When the gauge fills, only the high ground lives.',
    objective: 'Defeat the Barnacle King and his guard',
    map: [
      '~~~~~~~~~~~~',
      '~,,..hh..,,~',
      ',,..hwwh..,,' ,
      ',.p.hwwh.c.,',
      '....hhhh....',
      ',.c.hhhh.p.,',
      ',,..cc.cc.,,',
      '~,,......,,~',
      '~~~~~~~~~~~~',
    ],
    heroes: [['warden', 2, 4], ['lancer', 3, 3], ['archer', 2, 2], ['mender', 1, 4], ['bomber', 3, 5], ['harpoon', 4, 4]],
    foes: [['brute', 9, 4], ['warden', 8, 4], ['archer', 10, 2], ['archer', 10, 6], ['raider', 8, 3], ['raider', 8, 5], ['bomber', 9, 6], ['harpoon', 9, 2]],
  },
];

export const HERO_NAMES = ['Mara', 'Tobin', 'Sela', 'Ivo', 'Petra', 'Jun'];
export const FOE_NAMES = ['Ghar', 'Vex', 'Morra', 'Skarn', 'Ulla', 'Drex', 'Nyx', 'Orro'];
