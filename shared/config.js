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
// Guns hold a magazine and reload when it is empty (or on X). Your own weapon has endless spare rounds.
// Found weapons come with spare magazines; when those run out, one reload costs one carried refill resource.
export const WEAPONS = {
  hammer:   { name: 'Sledgehammer', sig: true, type: 'melee', range: 3.9, arc: 1.9, rate: 1.1, mul: 1, wear: 0.35 },
  smg:      { name: 'Twin SMG', sig: true, type: 'shot', range: 11.5, rate: 2.4, mul: 1, speed: 42, wear: 0.2, mag: 24, reload: 1.5 },
  arcwand:  { name: 'Arc Pointer', sig: true, type: 'shot', range: 12, rate: 0.85, mul: 1, speed: 26, aoe: 2.6, wear: 0.5, mag: 8, reload: 1.6 },
  syringe:  { name: 'Dart Gun', sig: true, type: 'shot', range: 10.5, rate: 1.25, mul: 1, speed: 34, leech: 0.55, wear: 0.35, mag: 10, reload: 1.5 },
  nailgun:  { name: 'Nail Gun', sig: true, type: 'shot', range: 9.5, rate: 1.4, mul: 1, speed: 36, wear: 0.3, mag: 14, reload: 1.4 },
  blade:    { name: 'Rebar Sword', type: 'melee', range: 4.1, arc: 2.2, rate: 1.6, mul: 1.45, wear: 1.1 },
  rocket:   { name: 'Rocket Launcher', type: 'shot', range: 13.5, rate: 0.7, mul: 1.2, speed: 24, aoe: 3.4, siege: 1.7, wear: 2, mag: 3, reload: 2.2, spare: 9, refill: 'ammo' },
  laser:    { name: 'Laser Rifle', type: 'beam', range: 14, rate: 3, mul: 1.3, wear: 0.5, mag: 30, reload: 2, spare: 60, refill: 'energy' },
  scrapgun: { name: 'Scrap Cannon', type: 'cone', range: 7.5, arc: 0.8, rate: 1.0, mul: 1.5, wear: 1.4, mag: 5, reload: 1.8, spare: 15, refill: 'ammo' },
};
export const FOUND_WEAPONS = ['blade', 'rocket', 'laser', 'scrapgun'];

// Tap once to assemble (two of each), tap again to throw or place.
export const GADGETS = {
  smoke:  { name: 'Smoke Bomb', desc: 'A thick cloud. Everyone inside is hidden from enemies outside it.', cost: { scrap: 1, wires: 1 }, throw: 14 },
  fire:   { name: 'Firebomb', desc: 'Sets the ground alight for 6 s. Burns units, and buildings twice as hard.', cost: { ammo: 1, energy: 1 }, throw: 14 },
  flash:  { name: 'Flashbang', desc: 'Blinds everyone who sees it. Stuns enemies near it and blinds towers.', cost: { energy: 1, wires: 1 }, throw: 14 },
  spikes: { name: 'Bear Trap', desc: 'Placed at your feet. Snaps shut on the first enemy: holds them 1.8 s and hurts.', cost: { metal: 2 }, throw: 3 },
  snare:  { name: 'Shock Grenade', desc: 'Blasts nearby enemies apart, then stuns them for 1.2 s where they land.', cost: { wires: 2, energy: 1 }, throw: 14 },
  mine:   { name: 'Scrap Mine', desc: 'Placed at your feet. Explodes and flings enemies somewhere nearby.', cost: { ammo: 2, metal: 1 }, throw: 3 },
};
export const GADGET_IDS = Object.keys(GADGETS);
export const GADGET_MAX = 3;

// Items, bought from the workbench at your Main Base with the parts you carry. Six slots, one of each.
export const ITEMS = {
  boots:   { name: 'Swift Boots', desc: '+12% move speed', cost: { scrap: 3, wires: 2 }, speed: 0.12 },
  trigger: { name: 'Hair Trigger', desc: '+20% attack speed', cost: { metal: 2, wires: 2, ammo: 2 }, rate: 0.2 },
  blade:   { name: 'Sharpened Edge', desc: '+15% damage', cost: { metal: 4, scrap: 2 }, dmg: 0.15 },
  vest:    { name: 'Car Door Vest', desc: '+10% damage blocked', cost: { metal: 3, scrap: 3 }, armor: 0.10 },
  rations: { name: 'Canned Rations', desc: '+15% health', cost: { energy: 2, scrap: 4 }, hp: 0.15 },
  battery: { name: 'Spare Battery', desc: 'Skills recharge 15% faster', cost: { energy: 4, wires: 2 }, cd: 0.15 },
  fangs:   { name: 'Leech Fangs', desc: 'Heal 8% of the damage you deal', cost: { energy: 3, ammo: 2, metal: 1 }, leech: 0.08 },
  drill:   { name: 'Siege Drill', desc: '+40% damage to buildings', cost: { metal: 3, ammo: 3 }, siege: 0.4 },
};
export const ITEM_IDS = Object.keys(ITEMS);
export const ITEM_SLOTS = 6;
// Weapon tiers, also at the workbench: each adds 12% damage and fully repairs.
export const TIER_COST = [{ metal: 3, scrap: 2, wires: 1 }, { metal: 5, scrap: 3, wires: 2, energy: 2 }];
export const TIER_DMG = 0.12;
// The Main Base, where you respawn, is the only place that heals: its own side, within r. The rate grows with the supplies its trucks brought lately.
export const BASE_HEAL = { r: 16, min: 0.025, per: 0.0011, max: 0.12, halfLife: 90, start: 80 };
// What carrying each part is for (shown in the HUD).
export const RES_INFO = {
  energy: 'Charges the Laser Rifle. Used for Firebombs, Flashbangs, Shock Grenades and battery items.',
  scrap: 'Common junk. Used for Smoke Bombs, boots, vests and rations. Repairs anything.',
  metal: 'Plates and pipes. Used for Bear Traps, mines, blades and weapon tiers. Repairs weapons best.',
  wires: 'Used for Smoke Bombs, Flashbangs, Shock Grenades and most gadgets and items.',
  ammo: 'Reloads the Rocket Launcher and Scrap Cannon. Used for Firebombs, mines and the Hair Trigger.',
};
// Towers aim with a turret head; level raises damage 15% and health 22% per level.
export const STRUCT = {
  main:    { name: 'Main Base', hp: 20000, r: 7.5, dmg: 300, rate: 0.9, range: 18, speed: 30 },
  // The main building of each outer base is its big tower, each with its own kind of shot.
  oil:     { name: 'Oil Base', hp: 8200, r: 4, dmg: 200, rate: 0.7, range: 15, speed: 22, aoe: 2.6, shot: 'Fireballs that burst on landing.' },
  farm:    { name: 'Farm', hp: 7800, r: 4, dmg: 200, rate: 0.65, range: 15, speed: 20, aoe: 3, slow: 0.3, shot: 'Spore pods that burst and slow.' },
  weapons: { name: 'Weapons Base', hp: 8200, r: 4, dmg: 125, rate: 1.35, range: 15, speed: 36, shot: 'A fast cannon.' },
  power:   { name: 'Energy Base', hp: 8000, r: 4, dmg: 215, rate: 0.8, range: 15, speed: 40, shot: 'Heavy bolts that rarely miss.' },
  small:   { name: 'Watchtower', hp: 2500, r: 1.5, dmg: 80, rate: 1.0, range: 12.5, speed: 34 }, // two beside every outer base
  mid:     { name: 'Mid Tower', hp: 8600, r: 2.1, dmg: 225, rate: 0.8, range: 14, speed: 34, second: 62 }, // cannon plus a second gun
  sentry:  { name: 'Sentry', hp: 900, r: 0.8, dmg: 70, rate: 2, range: 11, speed: 40 },
};

// What a living base gives its whole faction (per base level, level 1 to 3).
export const BASE_BONUS = {
  oil:     { text: 'move speed', per: 0.03 },
  farm:    { text: 'home healing', per: 0.015 },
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
  goblin: { name: 'Swarm Grinner', hp: 430, dmg: 30, rate: 1, range: 2.1, speed: 7.6, r: 0.6, xp: 28, aggro: 9 },
  brute:  { name: 'Swarm Lug', hp: 1500, dmg: 85, rate: 0.7, range: 2.8, speed: 6.4, r: 1.1, xp: 80, aggro: 9 },
  crab:   { name: 'Maw Crab', hp: 2000, dmg: 85, rate: 0.8, range: 2.8, speed: 6.5, r: 1.2, xp: 110, aggro: 6, buff: 'shell' },
  hound:  { name: 'Gnasher', hp: 1900, dmg: 110, rate: 1, range: 2.6, speed: 8, r: 1.1, xp: 120, aggro: 6, buff: 'fury' },
  golem:  { name: 'Thatch Walker', hp: 2900, dmg: 130, rate: 0.6, range: 3.2, speed: 5.6, r: 1.6, xp: 150, aggro: 6, buff: 'moss' },
  wisp:   { name: 'Knot Wisp', hp: 1700, dmg: 95, rate: 0.9, range: 8, speed: 6.8, r: 1, xp: 110, aggro: 6, buff: 'wire', shot: true },
  dragon: { name: 'Mystic Dragon', hp: 11500, dmg: 250, rate: 0.6, range: 11, speed: 0, r: 4, xp: 420, aggro: 12, shot: true, aoe: 3.2, first: 180, again: 210 },
  titan:  { name: 'Scrap Titan', hp: 9000, dmg: 280, rate: 0.5, range: 9, speed: 0, r: 3.6, xp: 320, aggro: 11, aoe: 4, first: 120, again: 180 },
};
export const BUFFS = {
  shell:  { name: 'Shell', desc: '18% less damage taken' },
  fury:   { name: 'Fury', desc: '18% more damage' },
  moss:   { name: 'Moss', desc: 'A shield worth 12% of your health grows back every 10 s' },
  wire:   { name: 'Live Wire', desc: 'Skills recharge 25% faster' },
  mystic: { name: 'Mystic Power', desc: '+0.8x base attack on every hit' },
  siege:  { name: 'Wrecking Crew', desc: '60% more damage to buildings' },
};

export const xpNeed = (lv) => 130 + lv * 62;
export const heroAtk = (role, lv) => ROLES[role].atk + ROLES[role].atkLv * (lv - 1);
