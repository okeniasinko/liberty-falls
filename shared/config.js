// Every balance number in the game lives here. Distances are metres, times are seconds.

export const TICK = 1 / 30;
export const MAX_LEVEL = 15;
export const TEAM_SIZE = 5;

export const TEAMS = [
  { id: 0, name: 'Rustborn', color: '#f2812e', dark: '#a3481a' }, // faction 1, top right of the sketch
  { id: 1, name: 'Tidewatch', color: '#2f86e8', dark: '#1a4f9c' }, // faction 2, bottom left
];

export const RES = ['energy', 'scrap', 'metal', 'wires', 'ammo'];

export const ROLES = {
  tank: {
    name: 'Brick', title: 'Tank', blurb: 'Walks in first. Soaks tower fire and starts fights.',
    hp: 3100, hpLv: 230, atk: 98, atkLv: 9, armor: 0.30, speed: 8.3, weapon: 'hammer', carry: 30,
    dodge: { name: 'Shoulder Charge', desc: 'Rush forward and knock enemies back.', cd: 9, dist: 8 },
    ult: { name: 'Ground Breaker', desc: 'Slam the ground: stun everyone near you and gain a shield.', cd: 42, range: 0 },
  },
  attacker: {
    name: 'Slick', title: 'Attacker', blurb: 'The highest steady damage. Fragile, so keep moving.',
    hp: 2150, hpLv: 150, atk: 66, atkLv: 8, armor: 0.14, speed: 9.0, weapon: 'smg', carry: 30,
    dodge: { name: 'Combat Roll', desc: 'Roll clear. Your next 3 shots hit 50% harder.', cd: 7, dist: 7.5 },
    ult: { name: 'Bullet Storm', desc: 'Empty everything you have into a wide cone for 2.5 seconds.', cd: 40, range: 13 },
  },
  power: {
    name: 'Prof. Volt', title: 'Power', blurb: 'Big area damage from range. Punishes groups.',
    hp: 1950, hpLv: 135, atk: 138, atkLv: 14, armor: 0.10, speed: 8.6, weapon: 'arcwand', carry: 30,
    dodge: { name: 'Blink', desc: 'Teleport a short way, straight through walls.', cd: 10, dist: 9 },
    ult: { name: 'Overload', desc: 'Call a lightning storm on the target area.', cd: 46, range: 15 },
  },
  medic: {
    name: 'Dot', title: 'Medic', blurb: 'Every dart that lands heals the most hurt ally nearby.',
    hp: 2250, hpLv: 160, atk: 72, atkLv: 6, armor: 0.14, speed: 8.9, weapon: 'syringe', carry: 30,
    dodge: { name: 'Slipstream', desc: 'Dash and leave a burst of healing behind.', cd: 8, dist: 7 },
    ult: { name: 'Field Hospital', desc: 'Set up a zone that heals allies quickly for 6 seconds.', cd: 48, range: 10 },
  },
  support: {
    name: 'Patch', title: 'Support', blurb: 'Repairs twice as fast, carries more, deploys a sentry gun.',
    hp: 2450, hpLv: 175, atk: 78, atkLv: 7, armor: 0.20, speed: 8.8, weapon: 'nailgun', carry: 45,
    dodge: { name: 'Jump Start', desc: 'Dash and give nearby allies a speed boost.', cd: 8, dist: 7 },
    ult: { name: 'Pop-up Fortress', desc: 'Deploy a sentry gun and shield everyone around it.', cd: 44, range: 6 },
  },
};
export const ROLE_IDS = Object.keys(ROLES);

// mul scales the role's own damage per second, so a found weapon is an upgrade for any role.
export const WEAPONS = {
  hammer:   { name: 'Sledgehammer', sig: true, type: 'melee', range: 3.9, arc: 1.9, rate: 1.1, mul: 1, wear: 0.35 },
  smg:      { name: 'Twin SMG', sig: true, type: 'shot', range: 11.5, rate: 2.4, mul: 1, speed: 42, wear: 0.2 },
  arcwand:  { name: 'Arc Pointer', sig: true, type: 'shot', range: 12, rate: 0.85, mul: 1, speed: 26, aoe: 2.6, wear: 0.5 },
  syringe:  { name: 'Dart Gun', sig: true, type: 'shot', range: 10.5, rate: 1.25, mul: 1, speed: 34, leech: 0.55, wear: 0.35 },
  nailgun:  { name: 'Nail Gun', sig: true, type: 'shot', range: 9.5, rate: 1.4, mul: 1, speed: 36, wear: 0.3 },
  blade:    { name: 'Rebar Sword', type: 'melee', range: 4.1, arc: 2.2, rate: 1.6, mul: 1.45, wear: 1.1 },
  rocket:   { name: 'Rocket Launcher', type: 'shot', range: 13.5, rate: 0.7, mul: 1.2, speed: 24, aoe: 3.4, siege: 1.7, cost: ['ammo', 0.5], wear: 3 },
  laser:    { name: 'Laser Rifle', type: 'beam', range: 14, rate: 3, mul: 1.3, cost: ['energy', 0.12], wear: 0.6 },
  scrapgun: { name: 'Scrap Cannon', type: 'cone', range: 7.5, arc: 0.8, rate: 1.0, mul: 1.5, cost: ['ammo', 0.3], wear: 1.8 },
};
export const FOUND_WEAPONS = ['blade', 'rocket', 'laser', 'scrapgun'];

// Tap once to assemble, tap again to use.
export const GADGETS = {
  smoke:  { name: 'Smoke Bomb', desc: 'Hides everyone inside', cost: { scrap: 1, wires: 1 }, throw: 14 },
  fire:   { name: 'Firebomb', desc: 'Burns units and buildings', cost: { ammo: 1, energy: 1 }, throw: 14 },
  flash:  { name: 'Flashbang', desc: 'Stuns, blinds towers', cost: { energy: 1, wires: 1 }, throw: 14 },
  spikes: { name: 'Spike Trap', desc: 'Damages and slows', cost: { metal: 2 }, throw: 3 },
  snare:  { name: 'Shock Snare', desc: 'Roots the first enemy', cost: { wires: 2, energy: 1 }, throw: 3 },
  mine:   { name: 'Scrap Mine', desc: 'Large explosion', cost: { ammo: 2, metal: 1 }, throw: 3 },
};
export const GADGET_IDS = Object.keys(GADGETS);
export const GADGET_MAX = 3;

// Bought with tokens, up to 4 ranks each. Price is base + rank * step.
export const UPGRADES = {
  damage: { name: 'Sharpened Parts', desc: '+9% damage', per: 0.09 },
  armor:  { name: 'Car Door Plating', desc: '+5% damage blocked', per: 0.05 },
  health: { name: 'Canned Rations', desc: '+9% health', per: 0.09 },
  speed:  { name: 'Good Boots', desc: '+4% move speed', per: 0.04 },
};
export const UPGRADE_IDS = Object.keys(UPGRADES);
export const upgradePrice = (rank) => 3 + rank * 3;

export const STRUCT = {
  main:    { name: 'Main Base', hp: 20000, r: 7.5, dmg: 300, rate: 0.9, range: 18, speed: 30 },
  oil:     { name: 'Oil Base', hp: 7000, r: 4 },
  farm:    { name: 'Farm', hp: 6600, r: 4 },
  weapons: { name: 'Weapons Base', hp: 7000, r: 4 },
  power:   { name: 'Energy Base', hp: 6800, r: 4 },
  mini:    { name: 'Mini Tower', hp: 1900, r: 1.3, dmg: 62, rate: 1.0, range: 12, speed: 34 }, // oil: weak, but five of them
  small:   { name: 'Gun Tower', hp: 2300, r: 1.4, dmg: 62, rate: 1.0, range: 12, speed: 34 },  // weapons: same damage, four of them
  mage:    { name: 'Mage Tower', hp: 6200, r: 1.9, dmg: 235, rate: 0.65, range: 14, speed: 20, aoe: 3, slow: 0.3 },
  volt:    { name: 'Volt Tower', hp: 6800, r: 1.9, dmg: 225, rate: 0.8, range: 14, speed: 40 },
  mid:     { name: 'Mid Tower', hp: 8600, r: 2.1, dmg: 225, rate: 0.8, range: 14, speed: 34, second: 62 }, // volt cannon + oil gun
  sentry:  { name: 'Sentry', hp: 900, r: 0.8, dmg: 70, rate: 2, range: 11, speed: 40 },
};

// What a living base gives its whole faction (per base level, level 1 to 3).
export const BASE_BONUS = {
  oil:     { text: 'move speed', per: 0.03 },
  farm:    { text: 'health regen', per: 0.004 },
  weapons: { text: 'damage', per: 0.05 },
  power:   { text: 'cooldowns', per: 0.05 },
};
export const BASE_UP_COST = [0, 24, 40]; // resources to reach level 2, then 3

export const RULES = {
  respawnBase: 5, respawnPerLevel: 1.1, respawnPerMinute: 0.5, respawnMax: 55,
  respawnPerLostBase: 3,      // each fallen base adds 3 s to its owner's respawn
  buybackCost: 45,            // supplies delivered to the main tower to undo one 3 s penalty
  cityCost: [80, 190, 340],   // supplies for city level 2, 3, 4
  cooldownPerLevel: 0.028,    // each level shortens cooldowns
  mainShieldPer: 0.15,        // the main base blocks 15% more damage for every position still standing
  dragonBonus: 0.8,           // mystic power: +0.8x your base attack on every hit
  dragonTime: 80, titanTime: 70, campBuffTime: 75,
  collapseAt: 14 * 60,        // after this, buildings grow steadily weaker so matches finish
  vision: 25, towerVision: 19, assistTime: 8,
  maxThralls: 5,
};

export const MOBS = {
  goblin: { name: 'Swarm Goblin', hp: 430, dmg: 30, rate: 1, range: 2.1, speed: 7.6, r: 0.6, xp: 28, aggro: 9 },
  brute:  { name: 'Swarm Brute', hp: 1500, dmg: 85, rate: 0.7, range: 2.8, speed: 6.4, r: 1.1, xp: 80, aggro: 9 },
  crab:   { name: 'Bin Crab', hp: 2000, dmg: 85, rate: 0.8, range: 2.8, speed: 6.5, r: 1.2, xp: 110, aggro: 6, buff: 'shell' },
  hound:  { name: 'Rust Hound', hp: 1900, dmg: 110, rate: 1, range: 2.6, speed: 8, r: 1.1, xp: 120, aggro: 6, buff: 'fury' },
  golem:  { name: 'Tyre Golem', hp: 2900, dmg: 130, rate: 0.6, range: 3.2, speed: 5.6, r: 1.6, xp: 150, aggro: 6, buff: 'moss' },
  wisp:   { name: 'Wire Wisp', hp: 1700, dmg: 95, rate: 0.9, range: 8, speed: 6.8, r: 1, xp: 110, aggro: 6, buff: 'wire', shot: true },
  dragon: { name: 'Mystic Dragon', hp: 11500, dmg: 250, rate: 0.6, range: 11, speed: 0, r: 4, xp: 420, aggro: 12, shot: true, aoe: 3.2, first: 180, again: 210 },
  titan:  { name: 'Scrap Titan', hp: 9000, dmg: 280, rate: 0.5, range: 9, speed: 0, r: 3.6, xp: 320, aggro: 11, aoe: 4, first: 120, again: 180 },
};
export const BUFFS = {
  shell:  { name: 'Shell', desc: '18% less damage taken' },
  fury:   { name: 'Fury', desc: '18% more damage' },
  moss:   { name: 'Moss', desc: 'Steady healing' },
  wire:   { name: 'Live Wire', desc: 'Skills recharge 25% faster' },
  mystic: { name: 'Mystic Power', desc: '+0.8x base attack on every hit' },
  siege:  { name: 'Wrecking Crew', desc: '60% more damage to buildings' },
};

export const xpNeed = (lv) => 130 + lv * 62;
export const heroAtk = (role, lv) => ROLES[role].atk + ROLES[role].atkLv * (lv - 1);
