import {
  SAVE_KEY, LEGACY_SAVE_KEY, MAX_LEVEL, XP_TABLE, ACTIVE_SLOT_LEVELS, PASSIVE_SOCKET_LEVELS,
  getUnlockedActiveSlots, getUnlockedPassiveSockets, getBaseCap, getMaxModuleMk, masteryXpNeeded,
  SKIN_TONES, HAIR_STYLES, HAIR_COLORS, SUIT_COLORS, ENERGY_COLORS,
  WEAPONS, ACTIVE_MODULES, PASSIVE_MODULES, GEAR_DB, gearStats, MOB_TYPES, TUTORIAL_STEPS, BOUNTIES_DB, NPCS
} from './data.js';
import { drawModularCharacter, drawHeroPortrait, drawEnemy, drawNpc } from './character.js';
import { TILE, buildWorldMap, isWalkable, isSafeZone, getZone, renderTilesAndCollectProps, drawWorldProp, renderMinimap, invalidateTerrainChunks } from './world.js';
import { preloadSprites, SPRITES, ICON_URLS } from './sprites.js';
import { getLang, setLang, loc, t } from './i18n.js';

// =========================================================================
// 1. STATE & PERSISTENCE (WITH AUTOMATIC MIGRATION FROM EARLIER ALPHA)
// =========================================================================
function createFreshState(charOverride = null) {
  const char = Object.assign({
    name: 'Aldric', body: 'male', skin: 1, hairStyle: 'bedhead', hairColor: 1, suitColor: 0, energy: 0
  }, charOverride || {});

  return {
    char,
    x: 16.5, y: 34.0, dir: 'up', moving: false, walkPhase: 0, moveTarget: null,
    lv: 1, xp: 0, hp: 130, mp: 60,
    cr: 80, fr: 4, nc: 0, // Cunhos, Lascas de Icor, Selos de Nucleo
    pots: { hp: 5, mp: 5 },
    weaponMode: 'melee',
    mastery: { melee: 1, ranged: 1, arcane: 1, defense: 1 },
    masteryXp: { melee: 0, ranged: 0, arcane: 0, defense: 0 },
    equip: { weapon: null, armor: null, core: null, relic: null },
    bag: [],
    modules: {
      ownedActive: ['sk_plasma', 'sk_triple', 'sk_nova'],
      ownedPassive: [],
      ranks: { sk_plasma: 1, sk_triple: 1, sk_nova: 1 },
      activeSlots: ['sk_plasma', null, null],
      passiveSlots: []
    },
    tutorial: { step: 0, done: false, dummyHits: 0, slimeKills: 0, alphaDead: false },
    bounty: { activeId: null, progress: 0 },
    kills: 0, bossKills: 0, hitCounter: 0,
    autoAtk: false,
    atkTimer: 0, atkMaxCd: 0.72,
    skillTimers: [0, 0, 0],
    animState: 'idle', animTimer: 0, animDur: 0.34,
    shieldTimer: 0, hurtFlash: 0
  };
}

let state = createFreshState();
let targetMob = null;
let mobs = [], loots = [], projectiles = [], turrets = [], particles = [], effects = [], floatTexts = [];
let nextId = 1, screenShake = 0, currentScreen = 'title';
let tutExpanded = false;
let logOpen = false;

function saveGame() {
  try {
    const s = {
      char: state.char, x: state.x, y: state.y, lv: state.lv, xp: state.xp, hp: state.hp, mp: state.mp,
      cr: state.cr, fr: state.fr, nc: state.nc, pots: state.pots, weaponMode: state.weaponMode,
      mastery: state.mastery, masteryXp: state.masteryXp, equip: state.equip, bag: state.bag,
      modules: state.modules, tutorial: state.tutorial, bounty: state.bounty,
      kills: state.kills, bossKills: state.bossKills
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch (_) {}
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(LEGACY_SAVE_KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    const fresh = createFreshState(d.char);
    state = Object.assign(fresh, d);
    state.char.skin = Math.min(SKIN_TONES.length - 1, Math.max(0, state.char.skin ?? 1));
    if (!HAIR_STYLES.some(h => h.id === state.char.hairStyle)) state.char.hairStyle = state.char.body === 'female' ? 'bangslong' : 'bedhead';
    state.char.hairColor = Math.min(HAIR_COLORS.length - 1, Math.max(0, state.char.hairColor ?? 1));
    state.char.suitColor = Math.min(SUIT_COLORS.length - 1, Math.max(0, state.char.suitColor ?? 0));
    state.char.energy = Math.min(ENERGY_COLORS.length - 1, Math.max(0, state.char.energy ?? 0));
    state.pots = Object.assign(fresh.pots, d.pots);
    state.mastery = Object.assign(fresh.mastery, d.mastery);
    state.masteryXp = Object.assign(fresh.masteryXp, d.masteryXp);
    state.equip = Object.assign(fresh.equip, d.equip);
    state.modules = Object.assign(fresh.modules, d.modules);
    state.tutorial = Object.assign(fresh.tutorial, d.tutorial);
    state.bounty = Object.assign(fresh.bounty, d.bounty);
    state.skillTimers = [0, 0, 0];
    if (!isWalkable(state.x, state.y)) { state.x = 16.5; state.y = 33.5; }
    return true;
  } catch (_) { return false; }
}

// =========================================================================
// 2. DERIVED STATS, CAP & SYNERGIES
// =========================================================================
function getMaxCap() {
  return getBaseCap(state.lv) + gearStats(state.equip.core).cap;
}
function getUsedCap() {
  let u = 0;
  for (const id of state.modules.activeSlots) if (id && ACTIVE_MODULES[id]) u += ACTIVE_MODULES[id].cap;
  for (const id of state.modules.passiveSlots) if (id && PASSIVE_MODULES[id]) u += PASSIVE_MODULES[id].cap;
  return u;
}
function getPassiveRank(id) {
  return state.modules.passiveSlots.includes(id) ? (state.modules.ranks[id] || 1) : 0;
}
function getSynergies() {
  let tech = 0, arc = 0;
  for (const id of state.modules.activeSlots) if (id && ACTIVE_MODULES[id]) { if (ACTIVE_MODULES[id].kind === 'tech') tech++; else arc++; }
  for (const id of state.modules.passiveSlots) if (id && PASSIVE_MODULES[id]) { if (PASSIVE_MODULES[id].kind === 'tech') tech++; else arc++; }
  return {
    tech, arc,
    overclock: tech >= 2 ? (tech >= 4 ? 0.25 : 0.15) : 0,
    resonance: arc >= 2 ? (arc >= 4 ? 0.25 : 0.15) : 0,
    magitek: tech >= 1 && arc >= 1
  };
}
function getMaxHp() {
  const g = ['weapon', 'armor', 'core', 'relic'].reduce((a, k) => a + gearStats(state.equip[k]).hp, 0);
  return 100 + state.lv * 26 + state.mastery.defense * 8 + g;
}
function getMaxMp() {
  const g = ['weapon', 'armor', 'core', 'relic'].reduce((a, k) => a + gearStats(state.equip[k]).mp, 0);
  const syn = getSynergies();
  const base = 50 + state.lv * 10 + state.mastery.arcane * 5 + g;
  return Math.round(base * (syn.resonance ? 1.15 : 1));
}
function getAtk() {
  const wDef = WEAPONS[state.weaponMode] || WEAPONS.melee;
  const mast = state.mastery[wDef.mastery] || 1;
  const g = ['weapon', 'armor', 'core', 'relic'].reduce((a, k) => a + gearStats(state.equip[k]).atk, 0);
  const cryo = getPassiveRank('p_cryo') ? (5 + getPassiveRank('p_cryo') * 4) : 0;
  return 10 + state.lv * 3 + Math.round(mast * 3.4) + g + cryo;
}
function getDef() {
  const g = ['weapon', 'armor', 'core', 'relic'].reduce((a, k) => a + gearStats(state.equip[k]).def, 0);
  return 3 + state.lv * 2 + Math.round(state.mastery.defense * 2.2) + g + (state.shieldTimer > 0 ? 16 : 0);
}

// =========================================================================
// 3. FEEDBACK, VFX, AUDIO & EXPANDABLE COMBAT LOG
// =========================================================================
let audioCtx = null, soundOn = true;
function playSfx(type) {
  if (!soundOn) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(audioCtx.destination);
    if (type === 'hit') { osc.type = 'square'; osc.frequency.setValueAtTime(165, now); osc.frequency.exponentialRampToValueAtTime(58, now + 0.08); gain.gain.setValueAtTime(0.05, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08); osc.start(now); osc.stop(now + 0.08); }
    else if (type === 'shoot') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(490, now); osc.frequency.exponentialRampToValueAtTime(165, now + 0.09); gain.gain.setValueAtTime(0.04, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09); osc.start(now); osc.stop(now + 0.09); }
    else if (type === 'skill') { osc.type = 'square'; osc.frequency.setValueAtTime(260, now); osc.frequency.exponentialRampToValueAtTime(680, now + 0.16); gain.gain.setValueAtTime(0.06, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18); osc.start(now); osc.stop(now + 0.18); }
    else if (type === 'levelup') { osc.type = 'triangle'; osc.frequency.setValueAtTime(392, now); osc.frequency.setValueAtTime(494, now + 0.08); osc.frequency.setValueAtTime(587, now + 0.16); osc.frequency.setValueAtTime(784, now + 0.24); gain.gain.setValueAtTime(0.09, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4); osc.start(now); osc.stop(now + 0.4); }
    else if (type === 'loot') { osc.type = 'sine'; osc.frequency.setValueAtTime(480, now); osc.frequency.setValueAtTime(710, now + 0.05); gain.gain.setValueAtTime(0.06, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14); osc.start(now); osc.stop(now + 0.14); }
  } catch (_) {}
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toastBanner');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}

const logs = [];
function renderLogFeed() {
  const feed = document.getElementById('logFeed');
  if (!logs.length) {
    feed.innerHTML = `<div class="log-line" style="color:#8f806d">${t('logEmpty')}</div>`;
    return;
  }
  feed.innerHTML = logs
    .map(l => `<div class="log-line" style="border-left-color:${l.col};color:${l.col}">${l.msg}</div>`).join('');
  feed.scrollTop = feed.scrollHeight;
}
function addLog(msg, col = '#dfd4c0') {
  logs.push({ msg, col });
  if (logs.length > 14) logs.shift();
  renderLogFeed();
  if (!logOpen) document.getElementById('logUnreadDot').classList.remove('hidden');
}

function addFloat(x, y, text, color = '#fff', size = 12) {
  floatTexts.push({ x, y, text, color, size, life: 1.0, maxLife: 1.0, vy: -26 });
}
function addRing(x, y, maxR, color) {
  effects.push({ kind: 'ring', x, y, r: 4, maxR, color, life: 0.3, maxLife: 0.3 });
}
function addArc(x, y, angle, color, radius = 28) {
  effects.push({ kind: 'arc', x, y, angle, color, radius, life: 0.22, maxLife: 0.22 });
}
function addBolt(x1, y1, x2, y2, color) {
  effects.push({ kind: 'bolt', x1, y1, x2, y2, color, life: 0.18, maxLife: 0.18 });
}
function addBurst(x, y, color, count = 10, gravity = 0) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, spd = 24 + Math.random() * 68;
    particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - (gravity ? 22 : 0), gravity, size: 2 + Math.floor(Math.random() * 2), color, life: 0.3 + Math.random() * 0.22, maxLife: 0.52 });
  }
}

// =========================================================================
// 4. WORLD SPAWNING (5 VERTICAL ZONES LV 1-19 + 6% GOLDEN ELITES)
// =========================================================================
function spawnMob(typeKey, x, y, forceNormal = false) {
  const def = MOB_TYPES[typeKey];
  const isElite = !forceNormal && !def.isDummy && !def.isBoss && !def.isMini && Math.random() < 0.06;
  const maxHp = Math.round(def.hp * (isElite ? 2.2 : 1));
  mobs.push({
    id: nextId++, typeKey, def, isElite,
    homeX: x, homeY: y, x, y,
    hp: maxHp, maxHp,
    dir: 'down',
    animFrame: Math.random() * 4,
    atkTimer: Math.random() * 1.2, bossAoeTimer: 5.0, telegraph: null,
    wanderTimer: Math.random() * 3, wanderDir: { x: 0, y: 0 },
    dead: false, respawnTimer: 0, hitFlash: 0, chillTimer: 0,
    kbX: 0, kbY: 0, lungeX: 0, lungeY: 0, movePhase: Math.random() * 6
  });
}

function populateWorld() {
  mobs = [];
  // Training Dummies inside Boiler Keep (Burgo da Caldeira)
  spawnMob('dummy', 21.0, 29.0, true);
  spawnMob('dummy', 21.0, 34.5, true);

  const pack = (type, n, x1, y1, x2, y2) => {
    let placed = 0, tries = 0;
    while (placed < n && tries < 300) {
      tries++;
      const tx = x1 + Math.floor(Math.random() * (x2 - x1 + 1)) + 0.5;
      const ty = y1 + Math.floor(Math.random() * (y2 - y1 + 1)) + 0.5;
      if (!isWalkable(tx, ty) || isSafeZone(Math.floor(tx), Math.floor(ty))) continue;
      spawnMob(type, tx, ty);
      placed++;
    }
  };

  // Zone 2: Girder Woods (Lv 1-5)
  pack('slime', 14, 4, 14, 24, 24);
  pack('slime', 8, 3, 27, 8, 42);
  pack('drone', 10, 4, 4, 24, 18);
  spawnMob('drone_alpha', 16.5, 11.5, true); // Tutorial Step 5 Mini-Boss!
  pack('stalker', 9, 4, 40, 24, 56);
  spawnMob('boss_lv5', 11.5, 52.5, true);

  // Zone 3: Hull Trenches (Lv 6-10)
  pack('wolf', 10, 28, 10, 45, 28);
  pack('sentinel', 10, 28, 22, 46, 42);
  pack('technomage', 9, 32, 6, 46, 24);
  spawnMob('boss_lv10', 38.5, 12.5, true);

  // Zone 4: Turbine Crypt (Lv 11-15)
  pack('automaton', 11, 50, 8, 74, 30);
  pack('golem', 10, 50, 24, 74, 43);
  spawnMob('boss_lv15', 66.5, 18.5, true);

  // Zone 5: Core Rift (Lv 16-19)
  pack('wraith', 10, 46, 48, 74, 60);
  pack('guard', 8, 52, 49, 75, 60);
  spawnMob('boss_lv19', 66.0, 56.0, true);
}

// =========================================================================
// 5. TUTORIAL ENGINE (5 PLAYABLE STEPS LV 1 -> LV 3)
// =========================================================================
function advanceTutorial(toStep) {
  if (state.tutorial.done || state.tutorial.step >= toStep) return;
  state.tutorial.step = toStep;

  if (toStep === 1) {
    gainXp(30);
    showToast(t('tut1Toast'));
    addLog(t('tut1Log'), '#75e0cf');
  } else if (toStep === 2) {
    gainXp(50);
    if (!state.equip.weapon) state.equip.weapon = { id: 'w_t1', plus: 0 };
    showToast(t('tut2Toast'));
    addLog(t('tut2Log'), '#75e0cf');
  } else if (toStep === 3) {
    if (!state.modules.ownedPassive.includes('p_ricochet')) {
      state.modules.ownedPassive.push('p_ricochet');
      state.modules.ranks.p_ricochet = 1;
    }
    if (state.lv < 2) gainXp(Math.max(1, XP_TABLE[1] - state.xp));
    showToast(t('tut3Toast'));
    addLog(t('tut3Log'), '#75e0cf');
  } else if (toStep === 4) {
    if (!state.modules.ownedPassive.includes('p_vamp')) {
      state.modules.ownedPassive.push('p_vamp');
      state.modules.ranks.p_vamp = 1;
    }
    showToast(t('tut4Toast'));
    addLog(t('tut4Log'), '#75e0cf');
  } else if (toStep >= 5) {
    state.tutorial.done = true;
    if (state.lv < 3) gainXp(Math.max(1, XP_TABLE[2] - state.xp));
    state.cr += 100; state.fr += 6;
    showToast(t('tut5Toast'));
    addLog(t('tut5Log'), '#f2c972');
  }
  saveGame();
  updateHud();
}

function getTutorialGuideTarget() {
  if (state.tutorial.done) return null;
  const s = state.tutorial.step;
  if (s === 0) return { x: 16.5, y: 29.5 };
  if (s === 1) return { x: 21.0, y: 29.0 };
  if (s === 2) return { x: 16.5, y: 22.0 };
  if (s === 4) {
    if (!state.tutorial.alphaDead) return { x: 16.5, y: 11.5 };
    return { x: 13.5, y: 31.5 };
  }
  return null;
}

// =========================================================================
// 6. PROGRESSION, COMBAT, AUTO-ATTACK & MODULAR PROCS
// =========================================================================
function gainMastery(key, amt) {
  state.masteryXp[key] = (state.masteryXp[key] || 0) + amt;
  const need = masteryXpNeeded(state.mastery[key]);
  if (state.masteryXp[key] >= need) {
    state.masteryXp[key] -= need;
    state.mastery[key]++;
    const names = { melee: t('mMelee'), ranged: t('mRanged'), arcane: t('mArcane'), defense: t('mDefense') };
    addFloat(state.x * TILE, state.y * TILE - 38, `${names[key]} ${state.mastery[key]}!`, '#6ce3d0', 12);
    addLog(t('masteryUpLog', { name: names[key], rank: state.mastery[key] }), '#6ce3d0');
    playSfx('levelup');
    saveGame();
  }
}

function gainXp(amount) {
  if (state.lv >= MAX_LEVEL) return;
  const siphon = getPassiveRank('p_siphon');
  const mult = siphon ? (1 + (10 + siphon * 5) / 100) : 1;
  state.xp += Math.round(amount * mult);
  while (state.lv < MAX_LEVEL && state.xp >= XP_TABLE[state.lv]) {
    state.xp -= XP_TABLE[state.lv];
    state.lv++;
    state.hp = getMaxHp();
    state.mp = getMaxMp();
    addFloat(state.x * TILE, state.y * TILE - 44, `LEVEL UP! LV ${state.lv}`, '#f2c972', 14);
    addRing(state.x * TILE, state.y * TILE, 58, '#f2c972');
    addBurst(state.x * TILE, state.y * TILE, '#f2c972', 16, 40);
    playSfx('levelup');
    showToast(t('levelUpToast', { lv: state.lv, cap: getBaseCap(state.lv) }));
    addLog(t('levelUpLog', { lv: state.lv }), '#f2c972');
    if (ACTIVE_SLOT_LEVELS.includes(state.lv)) addLog(t('newActLog'), '#f0a835');
    if (PASSIVE_SOCKET_LEVELS.includes(state.lv)) addLog(t('newPasLog'), '#6ce3d0');
  }
  saveGame();
  updateHud();
}

function damageMob(mob, rawDmg, isSkill = false, allowProcs = true) {
  if (mob.dead) return;
  const critMk = getPassiveRank('p_crit');
  const echoMk = getPassiveRank('p_echo');
  let critCh = isSkill ? 0.2 : 0.11;
  let critMult = 1.55;
  if (state.weaponMode === 'ranged') critCh += Math.min(0.18, state.mastery.ranged * 0.005);
  if (critMk && state.mp >= 2) { state.mp -= 2; critCh += (16 + critMk * 5) / 100; critMult += 0.25; }
  if (isSkill && echoMk) rawDmg *= (1 + (14 + echoMk * 6) / 100);

  const isCrit = Math.random() < critCh;
  const variance = 0.88 + Math.random() * 0.24;
  const armorPen = state.weaponMode === 'melee' ? 0.32 : 0.42;
  const dmg = Math.max(2, Math.floor((rawDmg * variance - mob.def.def * armorPen) * (isCrit ? critMult : 1)));

  mob.hitFlash = 0.14;
  if (isCrit) screenShake = Math.max(screenShake, 3);
  const kdx = mob.x - state.x, kdy = mob.y - state.y, kd = Math.hypot(kdx, kdy) || 1;
  if (!mob.def.isDummy) { mob.kbX = (kdx / kd) * (isCrit ? 6 : 3.2); mob.kbY = (kdy / kd) * (isCrit ? 6 : 3.2); }

  if (getPassiveRank('p_cryo') && !mob.def.isDummy) mob.chillTimer = 2.5;
  const vampMk = getPassiveRank('p_vamp');
  if (vampMk && !mob.def.isDummy) state.hp = Math.min(getMaxHp(), state.hp + Math.max(1, Math.floor(dmg * ((8 + vampMk * 3) / 100))));

  const wDef = WEAPONS[state.weaponMode] || WEAPONS.melee;
  gainMastery(wDef.mastery, isSkill ? 6 : 4);

  if (mob.def.isDummy) {
    addFloat(mob.x * TILE, mob.y * TILE - 32, isCrit ? `CRIT ${dmg}` : `${dmg}`, isCrit ? '#f2c972' : '#f2a25c', isCrit ? 13 : 11);
    if (!state.tutorial.done && state.tutorial.step === 1) {
      state.tutorial.dummyHits++;
      if (state.tutorial.dummyHits >= 3) advanceTutorial(2);
    }
    return;
  }

  mob.hp = Math.max(0, mob.hp - dmg);
  addFloat(mob.x * TILE, mob.y * TILE - 32, isCrit ? `CRIT -${dmg}` : `-${dmg}`, isCrit ? '#f5cf78' : '#f27263', isCrit ? 13 : 11);

  if (allowProcs) {
    state.hitCounter++;
    const rico = getPassiveRank('p_ricochet');
    if (rico) {
      const other = mobs.find(o => o !== mob && !o.dead && !o.def.isDummy && Math.hypot(o.x - mob.x, o.y - mob.y) <= 3.8);
      if (other) {
        addBolt(mob.x * TILE, mob.y * TILE - 10, other.x * TILE, other.y * TILE - 10, '#4cd4c0');
        damageMob(other, rawDmg * ((35 + rico * 12) / 100), false, false);
      }
    }
    const over = getPassiveRank('p_overload');
    if (over && state.hitCounter % 4 === 0 && !mob.dead) {
      addBolt(state.x * TILE, state.y * TILE - 14, mob.x * TILE, mob.y * TILE - 10, '#b574f2');
      damageMob(mob, getAtk() * ((55 + over * 18) / 100), true, false);
    }
    const syn = getSynergies();
    if (syn.magitek && state.hitCounter % 5 === 0) {
      addRing(mob.x * TILE, mob.y * TILE, 58, '#f0cf65');
      addFloat(mob.x * TILE, mob.y * TILE - 44, 'ARCANOTECH!', '#f0cf65', 11);
      for (const o of mobs) if (!o.dead && !o.def.isDummy && Math.hypot(o.x - mob.x, o.y - mob.y) <= 2.3) damageMob(o, getAtk() * 0.78, true, false);
    }
  }

  if (mob.hp <= 0) killMob(mob);
}

function killMob(mob) {
  mob.dead = true;
  mob.respawnTimer = mob.def.isBoss ? 40 : 10 + Math.random() * 6;
  if (targetMob === mob) {
    targetMob = null;
    if (state.autoAtk) {
      const next = findNearestMob(6.8);
      if (next) targetMob = next;
    }
  }

  addBurst(mob.x * TILE, mob.y * TILE, mob.def.acc, mob.def.isBoss ? 26 : 14, 90);
  const eliteMult = mob.isElite ? 3 : 1;
  const xpGain = mob.def.xp * eliteMult;
  const crGain = (mob.def.cr[0] + Math.floor(Math.random() * (mob.def.cr[1] - mob.def.cr[0] + 1))) * (mob.isElite ? 2 : 1);
  const frGain = (mob.def.fr[0] + Math.floor(Math.random() * (mob.def.fr[1] - mob.def.fr[0] + 1))) + (mob.isElite ? 2 : 0);
  const gotCore = Math.random() < (mob.def.nc + (mob.isElite ? 0.35 : 0));

  state.cr += crGain;
  state.fr += frGain;
  if (gotCore) state.nc += 1;
  state.kills++;
  if (mob.def.isBoss) state.bossKills++;

  const siphon = getPassiveRank('p_siphon');
  if (siphon) state.mp = Math.min(getMaxMp(), state.mp + 6 + siphon * 3);

  addFloat(mob.x * TILE, mob.y * TILE - 42, `+${xpGain}XP  +${crGain}  +${frGain}${gotCore ? ' +1' : ''}`, '#7ee3a2', 10);
  gainXp(xpGain);

  if (Math.random() < 0.25) loots.push({ id: nextId++, kind: 'pot', pot: Math.random() < 0.55 ? 'hp' : 'mp', x: mob.x, y: mob.y, life: 40 });
  if (mob.def.drops.length && Math.random() < (mob.def.isBoss ? 0.65 : mob.isElite ? 0.35 : 0.12)) {
    const gid = mob.def.drops[Math.floor(Math.random() * mob.def.drops.length)];
    loots.push({ id: nextId++, kind: 'gear', gearId: gid, x: mob.x + 0.35, y: mob.y + 0.2, life: 50 });
  }

  if (!state.tutorial.done) {
    if (state.tutorial.step === 2 && mob.typeKey === 'slime') {
      state.tutorial.slimeKills++;
      addLog(t('slimeCountLog', { n: state.tutorial.slimeKills }), '#6ce3d0');
      if (state.tutorial.slimeKills >= 4) advanceTutorial(3);
    } else if (state.tutorial.step === 4 && mob.typeKey === 'drone_alpha') {
      state.tutorial.alphaDead = true;
      showToast(t('alphaDeadToast'));
      addLog(t('alphaDeadLog'), '#7ee3a2');
    }
  }

  if (state.bounty.activeId) {
    const b = BOUNTIES_DB.find(x => x.id === state.bounty.activeId);
    if (b && b.targets.includes(mob.typeKey) && state.bounty.progress < b.req) {
      state.bounty.progress++;
      if (state.bounty.progress >= b.req) showToast(t('bountyReadyToast', { title: loc(b.title) }));
    }
  }

  if (mob.def.isBoss) {
    const nm = loc(mob.def.name);
    showToast(t('bossSlainToast', { name: nm }));
    addLog(t('bossSlainLog', { name: nm }), '#f2c972');
  }
  saveGame();
  updateHud();
}

function damageHero(rawDmg) {
  if (isSafeZone(Math.floor(state.x), Math.floor(state.y))) return;
  const dmg = Math.max(1, Math.floor(rawDmg * (0.88 + Math.random() * 0.24) - getDef() * 0.55));
  state.hp = Math.max(0, state.hp - dmg);
  state.hurtFlash = 0.16;
  screenShake = Math.max(screenShake, 2.8);
  addFloat(state.x * TILE, state.y * TILE - 34, `-${dmg}`, '#e85a5a', 12);
  gainMastery('defense', 3);

  const thorns = getPassiveRank('p_thorns');
  if (thorns) {
    addRing(state.x * TILE, state.y * TILE, 54, '#f08e35');
    for (const m of mobs) if (!m.dead && !m.def.isDummy && Math.hypot(m.x - state.x, m.y - state.y) <= 2.5) damageMob(m, 18 + thorns * 11, false, false);
  }

  if (state.hp <= 0) {
    const xpLost = Math.floor(state.xp * 0.08);
    state.xp = Math.max(0, state.xp - xpLost);
    state.x = 16.5; state.y = 33.0;
    state.moveTarget = null; targetMob = null; state.autoAtk = false;
    state.hp = getMaxHp(); state.mp = getMaxMp();
    addRing(state.x * TILE, state.y * TILE, 50, '#7ee3a2');
    showToast(t('defeatedToast', { xp: xpLost }));
    addLog(t('defeatedLog', { xp: xpLost }), '#e85a5a');
    saveGame();
  }
  updateHud();
}

function findNearestMob(maxDist = 8.5) {
  let best = null, bestD = maxDist;
  for (const m of mobs) {
    if (m.dead) continue;
    if (m.def.isDummy && !isSafeZone(Math.floor(state.x), Math.floor(state.y))) continue;
    const d = Math.hypot(m.x - state.x, m.y - state.y);
    if (d < bestD) { bestD = d; best = m; }
  }
  return best;
}

function triggerActiveSkill(slotIdx) {
  if (slotIdx >= getUnlockedActiveSlots(state.lv)) {
    showToast(t('slotUnlockAt', { lv: ACTIVE_SLOT_LEVELS[slotIdx] }));
    return;
  }
  const modId = state.modules.activeSlots[slotIdx];
  const mod = modId ? ACTIVE_MODULES[modId] : null;
  if (!mod) { showToast(t('equipSkillFirst')); return; }
  if (state.skillTimers[slotIdx] > 0) return;
  if (state.mp < mod.mp) { showToast(t('needMp', { mp: mod.mp })); return; }

  const mk = state.modules.ranks[modId] || 1;
  const syn = getSynergies();
  const echo = getPassiveRank('p_echo');
  const cdMult = Math.max(0.45, 1 - syn.resonance - (echo ? (12 + echo * 4) / 100 : 0));

  state.mp -= mod.mp;
  state.skillTimers[slotIdx] = mod.cd * cdMult;
  state.animState = mod.kind === 'arc' ? 'cast' : 'attack';
  state.animDur = 0.34; state.animTimer = 0.34;
  playSfx('skill');

  const atk = getAtk();
  if (modId === 'sk_plasma') {
    addRing(state.x * TILE, state.y * TILE, 84, '#f08e35');
    addArc(state.x * TILE, state.y * TILE, 0, '#ffd480', 40);
    addArc(state.x * TILE, state.y * TILE, Math.PI, '#f07829', 40);
    for (const m of mobs) if (!m.dead && Math.hypot(m.x - state.x, m.y - state.y) <= 2.8) damageMob(m, atk * (1.7 + mk * 0.25), true);
  } else if (modId === 'sk_triple') {
    const near = mobs.filter(m => !m.dead && Math.hypot(m.x - state.x, m.y - state.y) <= 6.8)
      .sort((a, b) => Math.hypot(a.x - state.x, a.y - state.y) - Math.hypot(b.x - state.x, b.y - state.y))
      .slice(0, 2 + Math.min(3, mk));
    for (const m of near) projectiles.push({ fromHero: true, x: state.x, y: state.y, target: m, speed: 14.5, color: '#4cd4c0', dmg: atk * (1.35 + mk * 0.22), isSkill: true });
  } else if (modId === 'sk_nova') {
    const cx = (targetMob && !targetMob.dead) ? targetMob.x : state.x;
    const cy = (targetMob && !targetMob.dead) ? targetMob.y : state.y;
    addRing(cx * TILE, cy * TILE, 94, '#4cd4c0');
    addBurst(cx * TILE, cy * TILE, '#9ef5e8', 18, 25);
    for (const m of mobs) if (!m.dead && Math.hypot(m.x - cx, m.y - cy) <= 3.0) damageMob(m, atk * (1.85 + mk * 0.28), true);
  } else if (modId === 'sk_blink') {
    addBurst(state.x * TILE, state.y * TILE, '#4cd4c0', 12, 0);
    let dx = 0, dy = 0;
    if (targetMob && !targetMob.dead) { const d = Math.hypot(targetMob.x - state.x, targetMob.y - state.y) || 1; dx = (targetMob.x - state.x) / d; dy = (targetMob.y - state.y) / d; }
    else { if (state.dir === 'right') dx = 1; else if (state.dir === 'left') dx = -1; else if (state.dir === 'down') dy = 1; else dy = -1; }
    for (let st = 3.2; st >= 0.8; st -= 0.4) {
      if (isWalkable(state.x + dx * st, state.y + dy * st)) { state.x += dx * st; state.y += dy * st; break; }
    }
    addRing(state.x * TILE, state.y * TILE, 66, '#75f0dc');
    for (const m of mobs) if (!m.dead && Math.hypot(m.x - state.x, m.y - state.y) <= 2.4) damageMob(m, atk * (1.3 + mk * 0.25), true);
  } else if (modId === 'sk_pulse') {
    const h = 45 + mk * 22;
    state.hp = Math.min(getMaxHp(), state.hp + h);
    state.shieldTimer = 4.5;
    addRing(state.x * TILE, state.y * TILE, 46, '#f0b848');
    addFloat(state.x * TILE, state.y * TILE - 34, `+${h} HP`, '#7ee3a2', 11);
  } else if (modId === 'sk_turret') {
    turrets = turrets.filter(tr => tr.life > 0).slice(-1);
    turrets.push({ id: nextId++, x: state.x + 0.7, y: state.y + 0.3, life: 8 + mk * 2, maxLife: 8 + mk * 2, fireTimer: 0.2, dmg: atk * (0.65 + mk * 0.12) });
    addRing(state.x * TILE, state.y * TILE, 36, '#f0a835');
    addFloat(state.x * TILE, state.y * TILE - 32, t('turretActive'), '#f0c66c', 11);
  }
  updateHud();
}

function usePot(kind) {
  if (kind === 'hp') {
    if (state.pots.hp <= 0) { showToast(t('noHpPot')); return; }
    const max = getMaxHp();
    if (state.hp >= max) return;
    state.pots.hp--;
    const amt = Math.min(max - state.hp, 70 + state.lv * 16);
    state.hp += amt;
    addFloat(state.x * TILE, state.y * TILE - 34, `+${amt} HP`, '#7ee3a2', 12);
    addRing(state.x * TILE, state.y * TILE, 30, '#e85a5a');
  } else {
    if (state.pots.mp <= 0) { showToast(t('noMpPot')); return; }
    const max = getMaxMp();
    if (state.mp >= max) return;
    state.pots.mp--;
    const amt = Math.min(max - state.mp, 50 + state.lv * 10);
    state.mp += amt;
    addFloat(state.x * TILE, state.y * TILE - 34, `+${amt} MP`, '#6ce3d0', 12);
    addRing(state.x * TILE, state.y * TILE, 30, '#3a96cf');
  }
  playSfx('loot'); saveGame(); updateHud();
}

// =========================================================================
// 7. SLIDE-OVER DRAWERS (HARNESS, PACK/REFORGE, FORGE SHOP, BOUNTIES, STATS)
// =========================================================================
const drawerBackdrop = document.getElementById('drawerBackdrop');
const drawerTitle = document.getElementById('drawerTitle');
const drawerBody = document.getElementById('drawerBody');

function openDrawer(title, html, onBind) {
  drawerTitle.textContent = title;
  drawerBody.innerHTML = html;
  drawerBackdrop.classList.remove('hidden');
  if (onBind) onBind(drawerBody);
}
function closeDrawer() { drawerBackdrop.classList.add('hidden'); }
document.getElementById('btnCloseDrawer').addEventListener('click', closeDrawer);
drawerBackdrop.addEventListener('click', e => { if (e.target === drawerBackdrop) closeDrawer(); });

function openChassisDrawer(tab = 'active') {
  const lang = getLang();
  const used = getUsedCap(), max = getMaxCap();
  const maxAct = getUnlockedActiveSlots(state.lv);
  const maxPas = getUnlockedPassiveSockets(state.lv);
  const maxMk = getMaxModuleMk(state.lv);
  const syn = getSynergies();

  const header = `
    <div class="well" style="padding:8px;display:flex;flex-direction:column;gap:5px;">
      <div class="row" style="justify-content:space-between;font-weight:700;font-size:11px;">
        <span>${t('capTitle')}</span>
        <span class="mono" style="color:${used >= max ? '#f2c972' : '#6ce3d0'}">${used} / ${max} CAP</span>
      </div>
      <div class="bar-track" style="height:7px;"><div style="height:100%;width:${Math.min(100, (used / max) * 100)}%;background:#4cd4c0;"></div></div>
      <div class="row gap-1 mono" style="flex-wrap:wrap;font-size:9px;">
        <span class="syn-tag syn-tech" style="opacity:${syn.overclock ? 1 : 0.35}">${t('synTechHint')}</span>
        <span class="syn-tag syn-arc" style="opacity:${syn.resonance ? 1 : 0.35}">${t('synArcHint')}</span>
        <span class="syn-tag syn-mag" style="opacity:${syn.magitek ? 1 : 0.35}">${t('synMagHint')}</span>
      </div>
      <div class="mono row gap-2" style="font-size:10px;color:#b5a188;">
        <span>${t('reforgeUpTo', { mk: maxMk })}</span>
        <span class="row gap-1"><img src="${ICON_URLS.ichor}" class="px-ico xs" alt=""/>${state.fr}</span>
        <span class="row gap-1"><img src="${ICON_URLS.seal}" class="px-ico xs" alt=""/>${state.nc}</span>
      </div>
    </div>
    <div class="grid-2">
      <button type="button" data-ctab="active" class="btn btn-sm ${tab === 'active' ? 'btn-gold' : ''}">${t('activeSkillsTab', { cur: maxAct })}</button>
      <button type="button" data-ctab="passive" class="btn btn-sm ${tab === 'passive' ? 'btn-primary' : ''}">${t('passiveRunesTab', { cur: state.modules.passiveSlots.length, max: maxPas })}</button>
    </div>`;

  let bodyHtml = '';
  if (tab === 'active') {
    bodyHtml = Object.values(ACTIVE_MODULES).map(m => {
      const owned = state.modules.ownedActive.includes(m.id);
      const mk = state.modules.ranks[m.id] || 1;
      const eqSlot = state.modules.activeSlots.indexOf(m.id);
      const frCost = mk * 5, ncCost = mk >= 2 ? mk - 1 : 0;
      let actions = '';
      if (!owned) {
        actions = state.lv < m.reqLv
          ? `<span class="mono" style="font-size:10px;color:#9c8a72;">${t('reqLv', { lv: m.reqLv })}</span>`
          : `<button type="button" data-buyact="${m.id}" class="btn btn-sm btn-gold">${t('unlockBtn')} ${m.price}</button>`;
      } else {
        for (let s = 0; s < maxAct; s++) {
          actions += eqSlot === s
            ? `<button type="button" data-unact="${s}" class="btn btn-sm btn-danger">${t('removeBtn')} S${s + 1}</button>`
            : `<button type="button" data-eqact="${m.id}:${s}" class="btn btn-sm btn-primary">S${s + 1}</button>`;
        }
        if (mk < maxMk) actions += `<button type="button" data-upg="${m.id}" class="btn btn-sm btn-gold">MK.${mk + 1} (${frCost}I${ncCost ? `/${ncCost}S` : ''})</button>`;
      }
      return `
        <div class="card-item" style="border-color:${eqSlot >= 0 ? '#e3a73b' : '#423528'}">
          <div class="row" style="justify-content:space-between;">
            <span class="row gap-1"><img src="${ICON_URLS[m.icon]}" class="px-ico sm" alt=""/><b>${loc(m.name)} ${owned ? `<span class="mono" style="color:#f2c972">Mk.${mk}</span>` : ''}</b></span>
            <span class="mono" style="font-size:10px;color:${m.kind === 'tech' ? '#f0a854' : '#6ce3d0'}">${m.kind === 'tech' ? 'FORJA' : 'ICOR'} // ${m.cap} CAP</span>
          </div>
          <div style="font-size:11px;color:#c7bba7;">${m.desc(mk, lang)}</div>
          <div class="row gap-1" style="flex-wrap:wrap;">${actions}</div>
        </div>`;
    }).join('');
  } else {
    bodyHtml = `<div class="mono" style="font-size:10px;color:#9c8a72;">${t('socketsUnlockHint')}</div>` +
      Object.values(PASSIVE_MODULES).map(m => {
        const owned = state.modules.ownedPassive.includes(m.id);
        const mk = state.modules.ranks[m.id] || 1;
        const eq = state.modules.passiveSlots.includes(m.id);
        const frCost = mk * 5, ncCost = mk >= 2 ? mk - 1 : 0;
        let actions = '';
        if (!owned) {
          actions = state.lv < m.reqLv
            ? `<span class="mono" style="font-size:10px;color:#9c8a72;">${t('reqLv', { lv: m.reqLv })}</span>`
            : `<button type="button" data-buypas="${m.id}" class="btn btn-sm btn-gold">${t('unlockBtn')} ${m.price}</button>`;
        } else {
          actions = eq
            ? `<button type="button" data-togpas="${m.id}" class="btn btn-sm btn-danger">${t('unsocketBtn')}</button>`
            : `<button type="button" data-togpas="${m.id}" class="btn btn-sm btn-primary">${t('socketBtn')} (${m.cap} CAP)</button>`;
          if (mk < maxMk) actions += `<button type="button" data-upg="${m.id}" class="btn btn-sm btn-gold">MK.${mk + 1} (${frCost}I${ncCost ? `/${ncCost}S` : ''})</button>`;
        }
        return `
          <div class="card-item" style="border-color:${eq ? (m.kind === 'tech' ? '#e3a73b' : '#4cd4c0') : '#423528'}">
            <div class="row" style="justify-content:space-between;">
              <b>${loc(m.name)} ${owned ? `<span class="mono" style="color:#f2c972">Mk.${mk}</span>` : ''}</b>
              <span class="mono" style="font-size:10px;color:${m.kind === 'tech' ? '#f0a854' : '#6ce3d0'}">${m.kind === 'tech' ? 'FORJA' : 'ICOR'} // ${m.cap} CAP</span>
            </div>
            <div style="font-size:11px;color:#c7bba7;">${m.desc(mk, lang)}</div>
            <div class="row gap-1" style="flex-wrap:wrap;">${actions}</div>
          </div>`;
      }).join('');
  }

  openDrawer(t('drawerHarness'), header + bodyHtml, body => {
    body.querySelectorAll('[data-ctab]').forEach(b => b.addEventListener('click', () => openChassisDrawer(b.dataset.ctab)));
    body.querySelectorAll('[data-buyact]').forEach(b => b.addEventListener('click', () => {
      const m = ACTIVE_MODULES[b.dataset.buyact];
      if (state.cr < m.price) { showToast(t('notEnoughCoins')); return; }
      state.cr -= m.price; state.modules.ownedActive.push(m.id); state.modules.ranks[m.id] = 1;
      playSfx('loot'); saveGame(); updateHud(); openChassisDrawer('active');
    }));
    body.querySelectorAll('[data-buypas]').forEach(b => b.addEventListener('click', () => {
      const m = PASSIVE_MODULES[b.dataset.buypas];
      if (state.cr < m.price) { showToast(t('notEnoughCoins')); return; }
      state.cr -= m.price; state.modules.ownedPassive.push(m.id); state.modules.ranks[m.id] = 1;
      playSfx('loot'); saveGame(); updateHud(); openChassisDrawer('passive');
    }));
    body.querySelectorAll('[data-eqact]').forEach(b => b.addEventListener('click', () => {
      const [id, sStr] = b.dataset.eqact.split(':'), s = Number(sStr);
      const prev = state.modules.activeSlots[s];
      const other = state.modules.activeSlots.indexOf(id);
      const delta = other >= 0 ? 0 : ACTIVE_MODULES[id].cap - (prev ? ACTIVE_MODULES[prev].cap : 0);
      if (getUsedCap() + delta > getMaxCap()) { showToast(t('notEnoughCap')); return; }
      if (other >= 0) state.modules.activeSlots[other] = prev;
      state.modules.activeSlots[s] = id;
      playSfx('loot'); saveGame(); updateHud(); openChassisDrawer('active');
    }));
    body.querySelectorAll('[data-unact]').forEach(b => b.addEventListener('click', () => {
      state.modules.activeSlots[Number(b.dataset.unact)] = null;
      saveGame(); updateHud(); openChassisDrawer('active');
    }));
    body.querySelectorAll('[data-togpas]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.togpas, idx = state.modules.passiveSlots.indexOf(id);
      if (idx >= 0) state.modules.passiveSlots.splice(idx, 1);
      else {
        if (state.modules.passiveSlots.length >= maxPas) { showToast(t('socketLimit', { max: maxPas })); return; }
        if (getUsedCap() + PASSIVE_MODULES[id].cap > getMaxCap()) { showToast(t('notEnoughCap')); return; }
        state.modules.passiveSlots.push(id);
        if (!state.tutorial.done && state.tutorial.step === 3) advanceTutorial(4);
      }
      playSfx('loot'); saveGame(); updateHud(); openChassisDrawer('passive');
    }));
    body.querySelectorAll('[data-upg]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.upg, mk = state.modules.ranks[id] || 1;
      const frC = mk * 5, crC = mk * 90, ncC = mk >= 2 ? mk - 1 : 0;
      if (state.fr < frC || state.cr < crC || state.nc < ncC) {
        showToast(t('needMats', { fr: frC, cr: crC, nc: ncC ? ` / ${ncC} S` : '' }));
        return;
      }
      state.fr -= frC; state.cr -= crC; state.nc -= ncC;
      state.modules.ranks[id] = mk + 1;
      playSfx('levelup'); showToast(t('reforgedMk', { mk: mk + 1 }));
      saveGame(); updateHud(); openChassisDrawer(tab);
    }));
  });
}

function openBagDrawer() {
  const slotLabels = t('slotNames');
  const fmtGear = (obj, extraBtns) => {
    const base = GEAR_DB[obj.id], st = gearStats(obj);
    const parts = [];
    if (st.atk) parts.push(`+${st.atk} ATK`);
    if (st.def) parts.push(`+${st.def} DEF`);
    if (st.hp) parts.push(`+${st.hp} HP`);
    if (st.mp) parts.push(`+${st.mp} MP`);
    if (st.cap) parts.push(`+${st.cap} CAP`);
    return `
      <div class="card-item rar-t${base.tier}">
        <div class="row" style="justify-content:space-between;">
          <b>${loc(base.name)} <span class="mono" style="color:#f2c972">${obj.plus ? `+${obj.plus}` : ''}</span></b>
          <span class="mono" style="font-size:10px;color:#b5a188;">T${base.tier} // LV ${base.reqLv}</span>
        </div>
        <div class="mono" style="font-size:10px;color:#c7bba7;">${parts.join(' / ')}</div>
        <div class="row gap-1" style="flex-wrap:wrap;">${extraBtns}</div>
      </div>`;
  };

  const slots = ['weapon', 'armor', 'core', 'relic'].map(sl => {
    const obj = state.equip[sl];
    if (!obj) return `<div class="well mono" style="padding:6px 8px;font-size:11px;color:#7a6c5c;">${slotLabels[sl]}: [${t('emptySlot')}]</div>`;
    const canRef = (obj.plus || 0) < 5;
    const refFr = ((obj.plus || 0) + 1) * 4, refCr = ((obj.plus || 0) + 1) * 75;
    return fmtGear(obj, `
      ${canRef ? `<button type="button" data-reforge="${sl}" class="btn btn-sm btn-gold">${t('reforgeBtn', { next: (obj.plus || 0) + 1 })} (${refFr}I/${refCr}C)</button>` : '<span class="mono" style="color:#f2c972;font-size:10px;">MAX +5</span>'}
      <button type="button" data-unequip="${sl}" class="btn btn-sm">${t('unequipBtn')}</button>
    `);
  }).join('');

  const bagList = state.bag.length === 0
    ? `<div class="well" style="padding:12px;text-align:center;color:#9c8a72;">${t('bagEmpty')}</div>`
    : state.bag.map((obj, idx) => {
        const base = GEAR_DB[obj.id];
        const sell = Math.floor(base.price * 0.45), fr = base.tier * 3;
        return fmtGear(obj, `
          <button type="button" data-equip="${idx}" class="btn btn-sm btn-primary">${t('equipBtn')}</button>
          <button type="button" data-salvage="${idx}" class="btn btn-sm btn-arcane">+${fr} I</button>
          <button type="button" data-sell="${idx}" class="btn btn-sm btn-gold">+${sell} C</button>
        `);
      }).join('');

  openDrawer(`${t('drawerBag')} (${state.bag.length}/24) // ATK ${getAtk()} // DEF ${getDef()}`, `
    <div class="opt-label">${t('activeEquipHdr')}</div>
    ${slots}
    <div class="opt-label" style="margin-top:4px;">${t('bagItemsHdr')}</div>
    ${bagList}
  `, body => {
    body.querySelectorAll('[data-reforge]').forEach(b => b.addEventListener('click', () => {
      const sl = b.dataset.reforge, obj = state.equip[sl];
      const next = (obj.plus || 0) + 1, frC = next * 4, crC = next * 75;
      if (state.fr < frC || state.cr < crC) { showToast(t('needMats', { fr: frC, cr: crC, nc: '' })); return; }
      state.fr -= frC; state.cr -= crC; obj.plus = next;
      playSfx('levelup'); showToast(t('reforgedPlus', { plus: next }));
      saveGame(); updateHud(); openBagDrawer();
    }));
    body.querySelectorAll('[data-equip]').forEach(b => b.addEventListener('click', () => {
      const idx = Number(b.dataset.equip), obj = state.bag[idx], base = GEAR_DB[obj.id];
      if (state.lv < base.reqLv) { showToast(t('reqLv', { lv: base.reqLv })); return; }
      const prev = state.equip[base.slot];
      state.equip[base.slot] = obj; state.bag.splice(idx, 1);
      if (prev) state.bag.push(prev);
      playSfx('loot'); saveGame(); renderPortrait(); updateHud(); openBagDrawer();
    }));
    body.querySelectorAll('[data-unequip]').forEach(b => b.addEventListener('click', () => {
      const sl = b.dataset.unequip;
      if (state.bag.length >= 24) { showToast(t('bagFull')); return; }
      state.bag.push(state.equip[sl]); state.equip[sl] = null;
      saveGame(); renderPortrait(); updateHud(); openBagDrawer();
    }));
    body.querySelectorAll('[data-salvage]').forEach(b => b.addEventListener('click', () => {
      const idx = Number(b.dataset.salvage), base = GEAR_DB[state.bag[idx].id];
      state.fr += base.tier * 3; state.bag.splice(idx, 1);
      playSfx('loot'); saveGame(); updateHud(); openBagDrawer();
    }));
    body.querySelectorAll('[data-sell]').forEach(b => b.addEventListener('click', () => {
      const idx = Number(b.dataset.sell), base = GEAR_DB[state.bag[idx].id];
      state.cr += Math.floor(base.price * 0.45); state.bag.splice(idx, 1);
      playSfx('loot'); saveGame(); updateHud(); openBagDrawer();
    }));
  });
}

function openShopDrawer() {
  const potsHtml = `
    <div class="grid-2">
      <button type="button" data-buypot="hp" class="btn btn-gold"><img src="${ICON_URLS.hp_flask}" class="px-ico sm" alt=""/>${t('buyHpPot')}</button>
      <button type="button" data-buypot="mp" class="btn btn-gold"><img src="${ICON_URLS.mp_flask}" class="px-ico sm" alt=""/>${t('buyMpPot')}</button>
    </div>`;
  const gearHtml = Object.values(GEAR_DB).map(g => `
    <div class="card-item rar-t${g.tier}">
      <div class="row" style="justify-content:space-between;">
        <b>${loc(g.name)}</b>
        <span class="mono" style="font-size:10px;color:#b5a188;">T${g.tier} // LV ${g.reqLv}</span>
      </div>
      <div class="row" style="justify-content:space-between;align-items:center;">
        <span class="mono" style="font-size:10px;color:#c7bba7;">${g.atk ? `+${g.atk}ATK ` : ''}${g.def ? `+${g.def}DEF ` : ''}${g.hp ? `+${g.hp}HP ` : ''}${g.cap ? `+${g.cap}CAP` : ''}</span>
        <button type="button" data-buygear="${g.id}" class="btn btn-sm btn-gold"><img src="${ICON_URLS.coin}" class="px-ico xs" alt=""/>${g.price}</button>
      </div>
    </div>`).join('');

  openDrawer(`${t('drawerShop')} // ${state.cr}`, potsHtml + gearHtml, body => {
    body.querySelectorAll('[data-buypot]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.buypot, cost = k === 'hp' ? 25 : 20;
      if (state.cr < cost) { showToast(t('notEnoughCoins')); return; }
      state.cr -= cost; state.pots[k]++; playSfx('loot'); saveGame(); updateHud(); openShopDrawer();
    }));
    body.querySelectorAll('[data-buygear]').forEach(b => b.addEventListener('click', () => {
      const g = GEAR_DB[b.dataset.buygear];
      if (state.cr < g.price) { showToast(t('notEnoughCoins')); return; }
      if (state.bag.length >= 24) { showToast(t('bagFull')); return; }
      state.cr -= g.price; state.bag.push({ id: g.id, plus: 0 });
      playSfx('loot'); showToast(t('boughtItem', { name: loc(g.name) })); saveGame(); updateHud(); openShopDrawer();
    }));
  });
}

function openBountiesDrawer() {
  const html = BOUNTIES_DB.map(b => {
    const active = state.bounty.activeId === b.id;
    const ready = active && state.bounty.progress >= b.req;
    const locked = state.lv < b.minLv;
    return `
      <div class="card-item" style="border-color:${ready ? '#f2c972' : active ? '#4cd4c0' : '#423528'}">
        <div class="row" style="justify-content:space-between;">
          <b>${loc(b.title)}</b>
          <span class="mono" style="font-size:10px;color:${ready ? '#f2c972' : '#6ce3d0'}">${active ? `${state.bounty.progress}/${b.req}` : `LV ${b.minLv}+`}</span>
        </div>
        <div style="font-size:11px;color:#c7bba7;">${loc(b.desc)}</div>
        <div class="mono" style="font-size:10px;color:#f2c972;">+${b.xp}XP / +${b.cr}C / +${b.fr}I${b.nc ? ` / +${b.nc}S` : ''}</div>
        ${ready ? `<button type="button" data-claimb="${b.id}" class="btn btn-sm btn-gold">${t('claimReward')}</button>`
          : !active && !locked ? `<button type="button" data-accb="${b.id}" class="btn btn-sm btn-primary">${t('acceptContract')}</button>` : ''}
      </div>`;
  }).join('');

  openDrawer(t('drawerBounties'), html, body => {
    body.querySelectorAll('[data-accb]').forEach(b => b.addEventListener('click', () => {
      state.bounty = { activeId: b.dataset.accb, progress: 0 };
      saveGame(); openBountiesDrawer();
    }));
    body.querySelectorAll('[data-claimb]').forEach(b => b.addEventListener('click', () => {
      const def = BOUNTIES_DB.find(x => x.id === b.dataset.claimb);
      if (!def) return;
      state.cr += def.cr; state.fr += def.fr; state.nc += def.nc;
      state.bounty = { activeId: null, progress: 0 };
      gainXp(def.xp); playSfx('levelup'); showToast(t('bountyDoneToast'));
      saveGame(); updateHud(); openBountiesDrawer();
    }));
  });
}

function openStatsDrawer() {
  const bar = (lbl, key, col) => {
    const lv = state.mastery[key], pct = Math.min(100, Math.round((state.masteryXp[key] / masteryXpNeeded(lv)) * 100));
    return `
      <div style="display:flex;flex-direction:column;gap:3px;">
        <div class="row mono" style="justify-content:space-between;font-size:11px;"><span>${lbl}</span><span style="color:${col}">LV ${lv} (${pct}%)</span></div>
        <div class="bar-track" style="height:7px;"><div style="height:100%;width:${pct}%;background:${col};"></div></div>
      </div>`;
  };
  openDrawer(`${state.char.name.toUpperCase()} // LV ${state.lv}/${MAX_LEVEL}`, `
    <div class="grid-2 mono">
      <div class="well" style="padding:7px;"><div style="font-size:10px;color:#b5a188;">${t('statAtk')}</div><b style="font-size:15px;color:#f0a854">${getAtk()}</b></div>
      <div class="well" style="padding:7px;"><div style="font-size:10px;color:#b5a188;">${t('statDef')}</div><b style="font-size:15px;color:#7ee3a2">${getDef()}</b></div>
      <div class="well" style="padding:7px;"><div style="font-size:10px;color:#b5a188;">${t('statXp')}</div><b style="font-size:12px;color:#f2c972">${state.xp} / ${XP_TABLE[state.lv] || 'MAX'}</b></div>
      <div class="well" style="padding:7px;"><div style="font-size:10px;color:#b5a188;">${t('statKills')}</div><b style="font-size:14px;">${state.kills} / ${state.bossKills}</b></div>
    </div>
    <div class="well" style="padding:9px;display:flex;flex-direction:column;gap:8px;">
      <div class="opt-label">${t('masteriesHdr')}</div>
      ${bar(t('mMelee'), 'melee', '#f08e35')}
      ${bar(t('mRanged'), 'ranged', '#4cd4c0')}
      ${bar(t('mArcane'), 'arcane', '#b574f2')}
      ${bar(t('mDefense'), 'defense', '#f2c972')}
    </div>
  `);
}

function openSysDrawer() {
  openDrawer(t('drawerSys'), `
    <button id="btnSysFs" type="button" class="btn btn-gold">${t('sysFs')}</button>
    <button id="btnSysLang" type="button" class="btn btn-primary">${t('sysLang')}</button>
    <button id="btnSysRecall" type="button" class="btn">${t('sysRecall')}</button>
    <button id="btnSysEditChar" type="button" class="btn">${t('sysEditChar')}</button>
    <button id="btnSysSound" type="button" class="btn">${soundOn ? t('sysSoundOn') : t('sysSoundOff')}</button>
    <button id="btnSysSave" type="button" class="btn">${t('sysSave')}</button>
    <button id="btnSysTitle" type="button" class="btn">${t('sysTitle')}</button>
    <button id="btnSysReset" type="button" class="btn btn-danger">${t('sysReset')}</button>
    <div class="well mono" style="padding:6px 8px;font-size:9.5px;color:#9c8a72;text-align:center;">${t('artCredits')}</div>
  `, body => {
    body.querySelector('#btnSysFs').addEventListener('click', () => { toggleFullscreenLandscape(); closeDrawer(); });
    body.querySelector('#btnSysLang').addEventListener('click', () => {
      setLang(getLang() === 'pt' ? 'en' : 'pt');
      hudPrev.zName = ''; hudPrev.tKey = '';
      applyStaticLocale();
      updateHud();
      openSysDrawer();
    });
    body.querySelector('#btnSysRecall').addEventListener('click', () => { warpHome(); closeDrawer(); });
    body.querySelector('#btnSysEditChar').addEventListener('click', () => { closeDrawer(); showScreen('creator'); });
    body.querySelector('#btnSysSound').addEventListener('click', () => { soundOn = !soundOn; openSysDrawer(); });
    body.querySelector('#btnSysSave').addEventListener('click', () => { saveGame(); showToast(t('savedToast')); closeDrawer(); });
    body.querySelector('#btnSysTitle').addEventListener('click', () => { saveGame(); closeDrawer(); showScreen('title'); });
    body.querySelector('#btnSysReset').addEventListener('click', () => {
      if (!confirm(t('confirmReset'))) return;
      localStorage.removeItem(SAVE_KEY); localStorage.removeItem(LEGACY_SAVE_KEY); location.reload();
    });
  });
}

function warpHome() {
  state.x = 16.5; state.y = 33.0; state.moveTarget = null; targetMob = null; state.autoAtk = false;
  addRing(state.x * TILE, state.y * TILE, 42, '#4cd4c0');
  showToast(t('warpedBase'));
  updateHud();
}

function interactNpc(npc) {
  if (npc.role === 'console') {
    if (!state.tutorial.done && state.tutorial.step === 0) advanceTutorial(1);
    else showToast(t('guideOnline'));
  } else if (npc.role === 'heal') {
    state.hp = getMaxHp(); state.mp = getMaxMp();
    addRing(state.x * TILE, state.y * TILE, 44, '#7ee3a2');
    showToast(t('healedFull'));
    if (!state.tutorial.done && state.tutorial.step === 4 && state.tutorial.alphaDead) advanceTutorial(5);
    updateHud();
  } else if (npc.role === 'shop') openShopDrawer();
  else if (npc.role === 'bounty') openBountiesDrawer();
}

// =========================================================================
// 8. LOCALE & HUD SYNC
// =========================================================================
function applyStaticLocale() {
  const setTxt = (id, key) => { const el = document.getElementById(id); if (el) el.textContent = t(key); };
  document.getElementById('btnLangTitle').textContent = getLang() === 'pt' ? 'PT-BR' : 'EN';
  setTxt('txtBadgeAlpha', 'badgeAlpha');
  setTxt('btnFsTitle', 'btnFullscreen');
  setTxt('txtLogoKicker', 'subtitle');
  setTxt('btnContinue', 'btnContinue');
  setTxt('btnNewChar', 'btnNewChar');
  setTxt('btnBackTitle', 'back');
  setTxt('txtCreateTitle', 'createTitle');
  setTxt('txtCreateSub', 'createSub');
  setTxt('btnRandomize', 'random');
  setTxt('btnEnterWorld', 'play');
  setTxt('btnRotLeft', 'rotLeft');
  setTxt('btnRotRight', 'rotRight');
  setTxt('txtNameLabel', 'nameLabel');
  setTxt('btnTabBody', 'tabBody');
  setTxt('btnTabCloak', 'tabCloak');
  setTxt('btnTabCore', 'tabCore');
  setTxt('txtBaseBody', 'baseBody');
  setTxt('btnBodyMale', 'male');
  setTxt('btnBodyFemale', 'female');
  setTxt('txtSkinTone', 'skinTone');
  setTxt('txtHairStyle', 'hairStyle');
  setTxt('txtHairColor', 'hairColor');
  setTxt('txtCloakColor', 'cloakColor');
  setTxt('txtCoreColor', 'coreColor');
  setTxt('txtLogTitle', 'logTitle');
  setTxt('btnCloseDrawer', 'close');
  const walkBtn = document.getElementById('btnToggleWalk');
  if (walkBtn) walkBtn.textContent = prevWalk ? t('walkOn') : t('walkOff');
  renderLogFeed();
}

function updateHud() {
  document.getElementById('hudName').textContent = state.char.name.toUpperCase();
  document.getElementById('hudLv').textContent = String(state.lv);
  document.getElementById('hudCr').textContent = state.cr;
  document.getElementById('hudFr').textContent = state.fr;
  document.getElementById('hudNc').textContent = state.nc;
  document.getElementById('hudCapBadge').textContent = `${getUsedCap()}/${getMaxCap()}`;
  document.getElementById('hudBagBadge').textContent = state.bag.length;
  document.getElementById('hudHpPots').textContent = state.pots.hp;
  document.getElementById('hudMpPots').textContent = state.pots.mp;

  document.querySelectorAll('.wpn-btn').forEach(b => b.classList.toggle('active', b.dataset.weapon === state.weaponMode));

  const unlockedAct = getUnlockedActiveSlots(state.lv);
  [0, 1, 2].forEach(i => {
    const btn = document.getElementById(`btnSkill${i + 1}`);
    const lbl = document.getElementById(`sk${i + 1}Lbl`);
    const img = document.getElementById(`imgSkill${i + 1}`);
    if (i >= unlockedAct) {
      btn.classList.add('hidden');
    } else {
      btn.classList.remove('hidden');
      const m = state.modules.activeSlots[i] ? ACTIVE_MODULES[state.modules.activeSlots[i]] : null;
      lbl.textContent = m ? loc(m.short) : t('emptySlot');
      if (img) {
        img.src = m && ICON_URLS[m.icon] ? ICON_URLS[m.icon] : ICON_URLS.harness;
        img.style.opacity = m ? '1' : '0.32';
      }
    }
  });

  const syn = getSynergies();
  const tags = [];
  if (syn.overclock) tags.push(`<span class="syn-tag syn-tech">${t('synTech', { pct: Math.round(syn.overclock * 100) })}</span>`);
  if (syn.resonance) tags.push(`<span class="syn-tag syn-arc">${t('synArc', { pct: Math.round(syn.resonance * 100) })}</span>`);
  if (syn.magitek) tags.push(`<span class="syn-tag syn-mag">${t('synMag')}</span>`);
  document.getElementById('hudSynergies').innerHTML = tags.join('');

  // Collapsible 1-line Quest Pill (left-aligned below unit frame!)
  const tutEl = document.getElementById('tutorialCard');
  if (state.tutorial.done) tutEl.classList.add('hidden');
  else {
    const st = TUTORIAL_STEPS[state.tutorial.step] || TUTORIAL_STEPS[0];
    tutEl.classList.remove('hidden');
    document.getElementById('tutStep').textContent = `${state.tutorial.step + 1}/5`;
    document.getElementById('tutTitle').textContent = loc(st.title);
    const descEl = document.getElementById('tutDesc');
    descEl.textContent = loc(st.desc);
    descEl.classList.toggle('hidden', !tutExpanded);
  }

  const atkBtn = document.getElementById('btnAutoAtk');
  atkBtn.classList.toggle('engaged', state.autoAtk);
  document.getElementById('autoAtkState').textContent = state.autoAtk ? t('autoOn') : t('autoOff');
}

const hudPrev = {};
function updateHudDynamic() {
  const maxHp = getMaxHp(), maxMp = getMaxMp();
  const hpTxt = `${Math.ceil(state.hp)} / ${maxHp}`;
  if (hudPrev.hpTxt !== hpTxt) {
    hudPrev.hpTxt = hpTxt;
    document.getElementById('hudHpFill').style.width = `${(state.hp / maxHp) * 100}%`;
    document.getElementById('hudHpTxt').textContent = hpTxt;
  }
  const mpTxt = `${Math.ceil(state.mp)} / ${maxMp}`;
  if (hudPrev.mpTxt !== mpTxt) {
    hudPrev.mpTxt = mpTxt;
    document.getElementById('hudMpFill').style.width = `${(state.mp / maxMp) * 100}%`;
    document.getElementById('hudMpTxt').textContent = mpTxt;
  }
  const xpReq = XP_TABLE[state.lv] || 1;
  const xpW = `${state.lv >= MAX_LEVEL ? 100 : Math.min(100, Math.round((state.xp / xpReq) * 1000) / 10)}%`;
  if (hudPrev.xpW !== xpW) {
    hudPrev.xpW = xpW;
    document.getElementById('hudXpFill').style.width = xpW;
  }

  const zName = getZone(state.x, state.y).name;
  if (hudPrev.zName !== zName) {
    hudPrev.zName = zName;
    document.getElementById('hudZoneName').textContent = zName;
  }

  const prog = state.autoAtk && targetMob ? (1 - Math.max(0, state.atkTimer / Math.max(0.1, state.atkMaxCd))) : 0;
  const dash = (226.2 * (1 - prog)).toFixed(0);
  if (hudPrev.dash !== dash) {
    hudPrev.dash = dash;
    document.getElementById('atkRingProg').style.strokeDashoffset = dash;
  }

  for (let i = 0; i < 3; i++) {
    const val = state.skillTimers[i] > 0 ? state.skillTimers[i].toFixed(1) : '';
    if (hudPrev['cd' + i] !== val) {
      hudPrev['cd' + i] = val;
      const cdEl = document.getElementById(`sk${i + 1}Cd`);
      if (val) { cdEl.classList.remove('hidden'); cdEl.textContent = val; }
      else cdEl.classList.add('hidden');
    }
  }

  const tKey = (targetMob && !targetMob.dead) ? `${targetMob.id}:${targetMob.hp}` : '';
  if (hudPrev.tKey !== tKey) {
    hudPrev.tKey = tKey;
    const tf = document.getElementById('targetFrame');
    if (tKey) {
      tf.classList.remove('hidden');
      document.getElementById('targetName').textContent = targetMob.def.isDummy
        ? t('dummyLabel')
        : `${targetMob.isElite ? t('elitePrefix') : ''}${loc(targetMob.def.name)} [${targetMob.def.lv}]`;
      document.getElementById('targetHpFill').style.width = `${(targetMob.hp / targetMob.maxHp) * 100}%`;
      document.getElementById('targetHpTxt').textContent = targetMob.def.isDummy ? t('training') : `${targetMob.hp}/${targetMob.maxHp}`;
    } else tf.classList.add('hidden');
  }
}

// =========================================================================
// 9. INPUTS (DUAL TOUCH + POINTER, NEVER BLOCKS ON ANDROID)
// =========================================================================
const worldCanvas = document.getElementById('worldCanvas');
const wCtx = worldCanvas.getContext('2d');
const mmCanvas = document.getElementById('minimapCanvas');
const mmCtx = mmCanvas.getContext('2d');
const portraitCanvas = document.getElementById('portraitCanvas');
const portCtx = portraitCanvas.getContext('2d');

let camX = state.x * TILE, camY = state.y * TILE, zoom = 1.45;

function renderPortrait() {
  drawHeroPortrait(portCtx, state.char, state.equip.armor?.id);
}

const keys = {};
window.addEventListener('keydown', e => {
  if (currentScreen !== 'world') return;
  keys[e.key.toLowerCase()] = true;
  if (e.key === '1') { state.weaponMode = 'melee'; updateHud(); }
  if (e.key === '2') { state.weaponMode = 'ranged'; updateHud(); }
  if (e.key === '3') { state.weaponMode = 'arcane'; updateHud(); }
  if (e.key === ' ') { e.preventDefault(); toggleAutoAtk(); }
  if (e.key.toLowerCase() === 'q') usePot('hp');
  if (e.key.toLowerCase() === 'e') usePot('mp');
});
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

// Dual Touch + Pointer Joystick
const joyZone = document.getElementById('joyZone');
const joyKnob = document.getElementById('joyKnob');
let joyActive = false, joyPid = null, joyTid = null, joyDx = 0, joyDy = 0;

function updateJoy(cx, cy) {
  const r = joyZone.getBoundingClientRect();
  const ox = r.left + r.width / 2, oy = r.top + r.height / 2, maxR = r.width * 0.34;
  let dx = cx - ox, dy = cy - oy, d = Math.hypot(dx, dy);
  if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  joyDx = d > 6 ? dx / maxR : 0;
  joyDy = d > 6 ? dy / maxR : 0;
  if (joyDx || joyDy) state.moveTarget = null;
}
function resetJoy() {
  joyActive = false; joyPid = null; joyTid = null; joyDx = 0; joyDy = 0;
  joyKnob.style.transform = 'translate(0px, 0px)';
}
joyZone.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); const tc = e.changedTouches[0]; if (tc) { joyActive = true; joyTid = tc.identifier; updateJoy(tc.clientX, tc.clientY); } }, { passive: false });
window.addEventListener('touchmove', e => { if (!joyActive || joyTid === null) return; for (const tc of e.changedTouches) if (tc.identifier === joyTid) { updateJoy(tc.clientX, tc.clientY); break; } }, { passive: true });
window.addEventListener('touchend', e => { if (joyTid === null) return; for (const tc of e.changedTouches) if (tc.identifier === joyTid) resetJoy(); });
window.addEventListener('touchcancel', resetJoy);

joyZone.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; e.stopPropagation(); joyActive = true; joyPid = e.pointerId; updateJoy(e.clientX, e.clientY); });
window.addEventListener('pointermove', e => { if (joyActive && e.pointerId === joyPid) updateJoy(e.clientX, e.clientY); });
window.addEventListener('pointerup', e => { if (e.pointerId === joyPid) resetJoy(); });
window.addEventListener('pointercancel', e => { if (e.pointerId === joyPid) resetJoy(); });

function handleWorldTap(clientX, clientY) {
  const r = worldCanvas.getBoundingClientRect();
  const wx = ((clientX - r.left - r.width / 2) / zoom + camX) / TILE;
  const wy = ((clientY - r.top - r.height / 2) / zoom + camY) / TILE;

  for (const npc of NPCS) {
    if (Math.hypot(wx - npc.x, wy - npc.y) <= 1.3) {
      if (Math.hypot(state.x - npc.x, state.y - npc.y) <= 3.0) interactNpc(npc);
      else state.moveTarget = { x: npc.x, y: npc.y + 0.9, npc };
      return;
    }
  }
  let best = null, bestD = 1.45;
  for (const m of mobs) {
    if (m.dead) continue;
    const d = Math.hypot(wx - m.x, wy - m.y);
    if (d < bestD) { bestD = d; best = m; }
  }
  if (best) {
    targetMob = best;
    state.autoAtk = true;
    state.moveTarget = null;
    addRing(best.x * TILE, best.y * TILE, 26, '#e8434f');
    updateHud();
    return;
  }
  if (isWalkable(wx, wy)) {
    state.moveTarget = { x: wx, y: wy };
    addRing(wx * TILE, wy * TILE, 14, '#e3a73b');
  }
}
worldCanvas.addEventListener('touchstart', e => { e.preventDefault(); const tc = e.changedTouches[0]; if (tc) handleWorldTap(tc.clientX, tc.clientY); }, { passive: false });
worldCanvas.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; handleWorldTap(e.clientX, e.clientY); });

function toggleAutoAtk() {
  if (state.autoAtk && targetMob && !targetMob.dead) {
    state.autoAtk = false;
  } else {
    const m = (targetMob && !targetMob.dead) ? targetMob : findNearestMob(8.5);
    if (m) {
      targetMob = m;
      state.autoAtk = true;
      state.moveTarget = null;
      addRing(m.x * TILE, m.y * TILE, 26, '#e8434f');
    } else {
      state.autoAtk = false;
      showToast(t('noEnemyNear'));
    }
  }
  updateHud();
}

// Wire HUD buttons
document.getElementById('btnAutoAtk').addEventListener('click', toggleAutoAtk);
document.getElementById('btnClearTarget').addEventListener('click', () => { targetMob = null; state.autoAtk = false; updateHud(); });
document.getElementById('btnHpPot').addEventListener('click', () => usePot('hp'));
document.getElementById('btnMpPot').addEventListener('click', () => usePot('mp'));
document.getElementById('btnSkill1').addEventListener('click', () => triggerActiveSkill(0));
document.getElementById('btnSkill2').addEventListener('click', () => triggerActiveSkill(1));
document.getElementById('btnSkill3').addEventListener('click', () => triggerActiveSkill(2));
document.getElementById('btnOpenChassis').addEventListener('click', () => openChassisDrawer('active'));
document.getElementById('btnOpenBag').addEventListener('click', openBagDrawer);
document.getElementById('btnOpenBounties').addEventListener('click', openBountiesDrawer);
document.getElementById('btnOpenStats').addEventListener('click', openStatsDrawer);
document.getElementById('btnOpenSys').addEventListener('click', openSysDrawer);
document.getElementById('btnRecall').addEventListener('click', warpHome);
document.getElementById('tutorialCard').addEventListener('click', () => { tutExpanded = !tutExpanded; updateHud(); });

document.getElementById('btnToggleLog').addEventListener('click', () => {
  logOpen = !logOpen;
  document.getElementById('logPopover').classList.toggle('hidden', !logOpen);
  if (logOpen) {
    document.getElementById('logUnreadDot').classList.add('hidden');
    renderLogFeed();
  }
});
document.getElementById('btnCloseLog').addEventListener('click', () => {
  logOpen = false;
  document.getElementById('logPopover').classList.add('hidden');
});

document.querySelectorAll('.wpn-btn').forEach(b => b.addEventListener('click', () => {
  state.weaponMode = b.dataset.weapon;
  playSfx('loot'); saveGame(); updateHud();
}));

// =========================================================================
// 10. WORLD UPDATE & RENDER LOOP
// =========================================================================
let regenTimer = 0;

function updateWorld(dt) {
  if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 18);
  if (state.atkTimer > 0) state.atkTimer = Math.max(0, state.atkTimer - dt);
  for (let i = 0; i < 3; i++) if (state.skillTimers[i] > 0) state.skillTimers[i] = Math.max(0, state.skillTimers[i] - dt);
  if (state.shieldTimer > 0) state.shieldTimer = Math.max(0, state.shieldTimer - dt);
  if (state.hurtFlash > 0) state.hurtFlash = Math.max(0, state.hurtFlash - dt);
  if (state.animTimer > 0) { state.animTimer = Math.max(0, state.animTimer - dt); if (state.animTimer <= 0) state.animState = 'idle'; }

  regenTimer += dt;
  if (regenTimer >= 1.5) {
    regenTimer = 0;
    const safe = isSafeZone(Math.floor(state.x), Math.floor(state.y));
    state.hp = Math.min(getMaxHp(), state.hp + (safe ? 18 : 3));
    state.mp = Math.min(getMaxMp(), state.mp + (safe ? 14 : 4 + Math.floor(state.mastery.arcane * 0.25)));
  }

  let mx = joyDx, my = joyDy;
  if (!mx && !my) {
    if (keys['w'] || keys['arrowup']) my -= 1;
    if (keys['s'] || keys['arrowdown']) my += 1;
    if (keys['a'] || keys['arrowleft']) mx -= 1;
    if (keys['d'] || keys['arrowright']) mx += 1;
    if (mx || my) { const l = Math.hypot(mx, my); mx /= l; my /= l; state.moveTarget = null; }
  }

  const speed = 4.4;
  state.moving = false;
  const tryMove = (dx, dy) => {
    const r = 0.28, nx = state.x + dx, ny = state.y + dy;
    if (isWalkable(nx - r, state.y - r) && isWalkable(nx + r, state.y + r) && isWalkable(nx - r, state.y + r) && isWalkable(nx + r, state.y - r)) state.x = nx;
    if (isWalkable(state.x - r, ny - r) && isWalkable(state.x + r, ny + r) && isWalkable(state.x - r, ny + r) && isWalkable(state.x + r, ny - r)) state.y = ny;
  };
  const faceVec = (dx, dy) => { state.dir = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'down' : 'up'); };

  if (mx || my) {
    tryMove(mx * speed * dt, my * speed * dt);
    faceVec(mx, my);
    state.moving = true;
  } else if (state.moveTarget) {
    const dx = state.moveTarget.x - state.x, dy = state.moveTarget.y - state.y, dist = Math.hypot(dx, dy);
    if (dist < 0.2) {
      const npc = state.moveTarget.npc; state.moveTarget = null;
      if (npc) interactNpc(npc);
    } else {
      const ox = state.x, oy = state.y, step = Math.min(dist, speed * dt);
      tryMove((dx / dist) * step, (dy / dist) * step);
      faceVec(dx, dy);
      state.moving = true;
      if (Math.hypot(state.x - ox, state.y - oy) < 0.004) state.moveTarget = null;
    }
  } else if (state.autoAtk && targetMob && !targetMob.dead) {
    const wDef = WEAPONS[state.weaponMode] || WEAPONS.melee;
    const dx = targetMob.x - state.x, dy = targetMob.y - state.y, dist = Math.hypot(dx, dy);
    if (dist > wDef.range * 0.92) {
      const step = Math.min(dist - wDef.range * 0.85, speed * dt);
      if (step > 0) { tryMove((dx / dist) * step, (dy / dist) * step); faceVec(dx, dy); state.moving = true; }
    }
  }

  state.walkPhase = state.moving ? state.walkPhase + dt * 11.5 : 0;

  if (!state.tutorial.done && state.tutorial.step === 0 && Math.hypot(state.x - 16.5, state.y - 29.5) <= 2.4) {
    advanceTutorial(1);
  }

  if (targetMob && targetMob.dead) targetMob = null;
  if (state.autoAtk && targetMob && state.atkTimer <= 0) {
    const wDef = WEAPONS[state.weaponMode] || WEAPONS.melee;
    const dx = targetMob.x - state.x, dy = targetMob.y - state.y;
    if (Math.hypot(dx, dy) <= wDef.range + 0.35) {
      const syn = getSynergies();
      state.atkMaxCd = wDef.atkCd * (1 - syn.overclock);
      state.atkTimer = state.atkMaxCd;
      state.animState = state.weaponMode === 'arcane' ? 'cast' : 'attack';
      state.animDur = 0.34; state.animTimer = 0.34;
      faceVec(dx, dy);
      const col = (state.equip.weapon && GEAR_DB[state.equip.weapon.id]?.tint) || wDef.color;
      if (state.weaponMode === 'melee') {
        playSfx('hit');
        const ang = Math.atan2(dy, dx);
        addArc(state.x * TILE + Math.cos(ang) * 14, state.y * TILE - 12 + Math.sin(ang) * 14, ang, col, 24);
        addBurst(targetMob.x * TILE, targetMob.y * TILE - 12, col, 7, 0);
        damageMob(targetMob, getAtk(), false);
      } else {
        playSfx('shoot');
        projectiles.push({ fromHero: true, x: state.x, y: state.y, target: targetMob, speed: state.weaponMode === 'ranged' ? 14 : 11, color: col, dmg: getAtk(), isSkill: false });
      }
    }
  }

  for (let i = turrets.length - 1; i >= 0; i--) {
    const tr = turrets[i]; tr.life -= dt; tr.fireTimer -= dt;
    if (tr.life <= 0) { turrets.splice(i, 1); continue; }
    if (tr.fireTimer <= 0) {
      const tgt = mobs.find(m => !m.dead && !m.def.isDummy && Math.hypot(m.x - tr.x, m.y - tr.y) <= 5.8);
      if (tgt) { tr.fireTimer = 0.72; projectiles.push({ fromHero: true, x: tr.x, y: tr.y, target: tgt, speed: 14, color: '#4cd4c0', dmg: tr.dmg, isSkill: false }); }
      else tr.fireTimer = 0.3;
    }
  }

  for (let i = loots.length - 1; i >= 0; i--) {
    const l = loots[i]; l.life -= dt;
    if (l.life <= 0) { loots.splice(i, 1); continue; }
    if (Math.hypot(l.x - state.x, l.y - state.y) <= 1.2) {
      playSfx('loot');
      if (l.kind === 'pot') { state.pots[l.pot]++; addFloat(state.x * TILE, state.y * TILE - 32, `+1 ${l.pot.toUpperCase()}`, '#9ef5e8', 10); }
      else if (state.bag.length < 24) {
        state.bag.push({ id: l.gearId, plus: 0 });
        const nm = loc(GEAR_DB[l.gearId].name);
        showToast(t('lootToast', { name: nm }));
        addLog(t('lootLog', { name: nm }), '#f2c972');
      }
      loots.splice(i, 1); saveGame(); updateHud();
    }
  }

  const mobDir = (dx, dy) => Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
  const heroSafe = isSafeZone(Math.floor(state.x), Math.floor(state.y));
  for (const m of mobs) {
    if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
    if (m.chillTimer > 0) m.chillTimer = Math.max(0, m.chillTimer - dt);
    m.kbX *= Math.pow(0.0005, dt); m.kbY *= Math.pow(0.0005, dt);
    m.lungeX *= Math.pow(0.001, dt); m.lungeY *= Math.pow(0.001, dt);
    if (m.dead) {
      m.respawnTimer -= dt;
      if (m.respawnTimer <= 0) { m.dead = false; m.x = m.homeX; m.y = m.homeY; m.hp = m.maxHp; m.telegraph = null; }
      continue;
    }
    if (m.def.isDummy) continue;
    if (m.atkTimer > 0) m.atkTimer -= dt;

    const dHero = Math.hypot(state.x - m.x, state.y - m.y), dHome = Math.hypot(m.x - m.homeX, m.y - m.homeY);
    const spdMult = m.chillTimer > 0 ? 0.65 : 1;

    if ((m.def.isBoss || m.def.isMini) && dHero < 7.5 && !heroSafe) {
      if (m.telegraph) {
        m.telegraph.timer -= dt;
        if (m.telegraph.timer <= 0) {
          addRing(m.telegraph.x * TILE, m.telegraph.y * TILE, m.telegraph.r * TILE, '#f08e35');
          if (Math.hypot(state.x - m.telegraph.x, state.y - m.telegraph.y) <= m.telegraph.r) damageHero(m.def.atk * 1.45);
          m.telegraph = null;
        }
      } else {
        m.bossAoeTimer -= dt;
        if (m.bossAoeTimer <= 0) {
          m.bossAoeTimer = 5.2;
          m.telegraph = { x: state.x, y: state.y, r: m.def.isBoss ? 2.3 : 1.7, timer: 1.35, maxTimer: 1.35 };
          addFloat(m.x * TILE, m.y * TILE - 44, t('aoeWarn'), '#ff965a', 10);
        }
      }
    }

    if (!heroSafe && dHero <= m.def.aggro && dHome < 10) {
      m.dir = mobDir(state.x - m.x, state.y - m.y);
      const stopD = m.def.ranged ? 3.5 : 1.15;
      let moved = false;
      if (dHero > stopD) {
        const nx = m.x + ((state.x - m.x) / dHero) * m.def.spd * spdMult * dt;
        const ny = m.y + ((state.y - m.y) / dHero) * m.def.spd * spdMult * dt;
        if (isWalkable(nx, ny) && !isSafeZone(Math.floor(nx), Math.floor(ny))) { m.x = nx; m.y = ny; moved = true; }
      }
      m.animFrame = (m.animFrame + dt * (moved ? 7.5 : 3.2)) % 4;
      if (dHero <= (m.def.ranged ? 5.0 : 1.45) && m.atkTimer <= 0) {
        m.atkTimer = m.def.isBoss ? 1.25 : 1.5;
        m.lungeX = ((state.x - m.x) / (dHero || 1)) * 5; m.lungeY = ((state.y - m.y) / (dHero || 1)) * 5;
        if (m.def.ranged) projectiles.push({ fromHero: false, x: m.x, y: m.y, target: state, speed: 8, color: m.def.acc, dmg: m.def.atk });
        else damageHero(m.def.atk);
      }
    } else {
      m.wanderTimer -= dt;
      if (m.wanderTimer <= 0) {
        m.wanderTimer = 2 + Math.random() * 2.5;
        if (dHome > 3.5) { m.wanderDir = { x: (m.homeX - m.x) / dHome, y: (m.homeY - m.y) / dHome }; }
        else if (Math.random() < 0.5) { const a = Math.random() * Math.PI * 2; m.wanderDir = { x: Math.cos(a), y: Math.sin(a) }; }
        else m.wanderDir = { x: 0, y: 0 };
      }
      if (m.wanderDir.x || m.wanderDir.y) m.dir = mobDir(m.wanderDir.x, m.wanderDir.y);
      const nx = m.x + m.wanderDir.x * m.def.spd * 0.4 * dt, ny = m.y + m.wanderDir.y * m.def.spd * 0.4 * dt;
      const moved = (m.wanderDir.x || m.wanderDir.y) && isWalkable(nx, ny) && !isSafeZone(Math.floor(nx), Math.floor(ny));
      if (moved) { m.x = nx; m.y = ny; }
      m.animFrame = (m.animFrame + dt * (moved ? 5.2 : 1.6)) % 4;
    }
  }

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    if (!p.target || p.target.dead) { projectiles.splice(i, 1); continue; }
    const dx = p.target.x - p.x, dy = p.target.y - p.y, d = Math.hypot(dx, dy);
    if (d <= 0.45) {
      addBurst(p.target.x * TILE, p.target.y * TILE - 10, p.color, 6, 0);
      if (p.fromHero) damageMob(p.target, p.dmg, p.isSkill); else damageHero(p.dmg);
      projectiles.splice(i, 1);
    } else { p.x += (dx / d) * p.speed * dt; p.y += (dy / d) * p.speed * dt; }
  }

  for (let i = particles.length - 1; i >= 0; i--) { const pt = particles[i]; pt.life -= dt; if (pt.life <= 0) { particles.splice(i, 1); continue; } pt.vy += pt.gravity * dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; }
  for (let i = effects.length - 1; i >= 0; i--) { const ef = effects[i]; ef.life -= dt; if (ef.life <= 0) { effects.splice(i, 1); continue; } if (ef.kind === 'ring') ef.r = ef.maxR * (1 - ef.life / ef.maxLife); }
  for (let i = floatTexts.length - 1; i >= 0; i--) { const ft = floatTexts[i]; ft.life -= dt; ft.y += ft.vy * dt; if (ft.life <= 0) floatTexts.splice(i, 1); }

  camX += (state.x * TILE - camX) * Math.min(1, dt * 8.5);
  camY += (state.y * TILE - camY) * Math.min(1, dt * 8.5);
  updateHudDynamic();
}

let lastMmRender = 0;

function renderWorld(now) {
  const rect = worldCanvas.getBoundingClientRect();
  const w = Math.max(1, Math.floor(rect.width)), h = Math.max(1, Math.floor(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, w <= 960 ? 1.15 : 1.5);
  const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
  if (worldCanvas.width !== cw || worldCanvas.height !== ch) { worldCanvas.width = cw; worldCanvas.height = ch; }
  wCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  wCtx.imageSmoothingEnabled = false;

  wCtx.fillStyle = '#0e0f12'; wCtx.fillRect(0, 0, w, h);
  const sx = screenShake > 0 ? (Math.random() - 0.5) * screenShake * 2 : 0;
  const sy = screenShake > 0 ? (Math.random() - 0.5) * screenShake * 2 : 0;

  wCtx.save();
  wCtx.translate(Math.round(w / 2 + sx), Math.round(h / 2 + sy));
  wCtx.scale(zoom, zoom);
  wCtx.translate(Math.round(-camX), Math.round(-camY));

  const props = renderTilesAndCollectProps(wCtx, camX, camY, w, h, zoom, now);

  const tutPos = getTutorialGuideTarget();
  if (tutPos) {
    const ang = Math.atan2(tutPos.y - state.y, tutPos.x - state.x);
    const gx = state.x * TILE + Math.cos(ang) * 28, gy = state.y * TILE + Math.sin(ang) * 28;
    wCtx.save(); wCtx.translate(gx, gy); wCtx.rotate(ang);
    wCtx.fillStyle = '#f0be52';
    wCtx.strokeStyle = '#120d06'; wCtx.lineWidth = 1.2;
    wCtx.beginPath(); wCtx.moveTo(7, 0); wCtx.lineTo(-4, -5); wCtx.lineTo(-2, 0); wCtx.lineTo(-4, 5); wCtx.closePath();
    wCtx.fill(); wCtx.stroke();
    wCtx.restore();
  }

  const vw = w / (2 * zoom) + 96;
  const vh = h / (2 * zoom) + 96;

  for (const l of loots) {
    const lx = l.x * TILE, ly = l.y * TILE;
    if (Math.abs(lx - camX) > vw || Math.abs(ly - camY) > vh) continue;
    const by = ly + Math.sin(now * 0.007 + l.id) * 1.8;
    const iconKey = l.kind === 'pot' ? (l.pot === 'hp' ? 'hp_flask' : 'mp_flask') : 'bag';
    const img = SPRITES.icons[iconKey];
    wCtx.fillStyle = l.kind === 'gear' ? 'rgba(242, 201, 114, 0.25)' : 'rgba(76, 212, 192, 0.22)';
    wCtx.beginPath(); wCtx.arc(lx, by, 10, 0, Math.PI * 2); wCtx.fill();
    if (img && img.complete && img.naturalWidth) wCtx.drawImage(img, lx - 8, by - 8, 16, 16);
  }

  // Grounded 3/4 Depth-Sort (feet baseline vs prop base!)
  const items = props.map(p => ({ y: p.ty + 0.96, kind: 'prop', obj: p }));
  for (const n of NPCS) {
    if (Math.abs(n.x * TILE - camX) <= vw && Math.abs(n.y * TILE - camY) <= vh) items.push({ y: n.y, kind: 'npc', obj: n });
  }
  for (const tr of turrets) items.push({ y: tr.y, kind: 'turret', obj: tr });
  for (const m of mobs) {
    if (!m.dead && Math.abs(m.x * TILE - camX) <= vw && Math.abs(m.y * TILE - camY) <= vh) items.push({ y: m.y, kind: 'mob', obj: m });
  }
  items.push({ y: state.y, kind: 'hero' });
  items.sort((a, b) => a.y - b.y);

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (it.kind === 'prop') drawWorldProp(wCtx, it.obj, now);
    else if (it.kind === 'npc') drawNpc(wCtx, it.obj, now);
    else if (it.kind === 'turret') {
      const tx = it.obj.x * TILE, ty = it.obj.y * TILE;
      const tImg = SPRITES.icons.sk_turret;
      if (tImg && tImg.complete && tImg.naturalWidth) wCtx.drawImage(tImg, tx - 14, ty - 22, 28, 28);
    } else if (it.kind === 'mob') drawEnemy(wCtx, it.obj, targetMob === it.obj, now);
    else {
      drawModularCharacter(wCtx, state.char, state.x * TILE, state.y * TILE, {
        scale: 1.0, dir: state.dir, moving: state.moving, walkPhase: state.walkPhase, time: now,
        weaponMode: state.weaponMode, equipArmorId: state.equip.armor?.id,
        animState: state.animState, animProg: state.animDur ? 1 - state.animTimer / state.animDur : 0,
        synergy: getSynergies(), shieldOn: state.shieldTimer > 0, hurtFlash: state.hurtFlash > 0
      });
      wCtx.font = '700 9.5px "Inter", system-ui, sans-serif'; wCtx.textAlign = 'center';
      wCtx.fillStyle = 'rgba(0,0,0,0.88)'; wCtx.fillText(`${state.char.name} [${state.lv}]`, state.x * TILE + 1, state.y * TILE - 50);
      wCtx.fillStyle = '#f5e8ce'; wCtx.fillText(`${state.char.name} [${state.lv}]`, state.x * TILE, state.y * TILE - 51);
    }
  }

  for (const p of projectiles) {
    wCtx.fillStyle = '#090a0d'; wCtx.beginPath(); wCtx.arc(p.x * TILE, p.y * TILE - 8, 5, 0, Math.PI * 2); wCtx.fill();
    wCtx.fillStyle = p.color; wCtx.beginPath(); wCtx.arc(p.x * TILE, p.y * TILE - 8, 3.5, 0, Math.PI * 2); wCtx.fill();
  }
  for (const ef of effects) {
    wCtx.globalAlpha = Math.max(0, ef.life / ef.maxLife);
    if (ef.kind === 'ring') { wCtx.strokeStyle = ef.color; wCtx.lineWidth = 2.2; wCtx.beginPath(); wCtx.arc(ef.x, ef.y, ef.r, 0, Math.PI * 2); wCtx.stroke(); }
    else if (ef.kind === 'arc') { wCtx.strokeStyle = ef.color; wCtx.lineWidth = 4.2; wCtx.beginPath(); wCtx.arc(ef.x, ef.y - 6, ef.radius, ef.angle - 0.9, ef.angle + 0.9); wCtx.stroke(); }
    else if (ef.kind === 'bolt') { wCtx.strokeStyle = ef.color; wCtx.lineWidth = 2.5; wCtx.beginPath(); wCtx.moveTo(ef.x1, ef.y1); wCtx.lineTo((ef.x1 + ef.x2) / 2 + (Math.random() - 0.5) * 14, (ef.y1 + ef.y2) / 2 + (Math.random() - 0.5) * 14); wCtx.lineTo(ef.x2, ef.y2); wCtx.stroke(); }
  }
  for (const pt of particles) { wCtx.globalAlpha = Math.max(0, pt.life / pt.maxLife); wCtx.fillStyle = pt.color; wCtx.fillRect(pt.x, pt.y, pt.size, pt.size); }
  for (const ft of floatTexts) {
    wCtx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    wCtx.font = `800 ${ft.size}px "JetBrains Mono", monospace`; wCtx.textAlign = 'center';
    wCtx.fillStyle = '#080706'; wCtx.fillText(ft.text, ft.x + 1, ft.y + 1);
    wCtx.fillStyle = ft.color; wCtx.fillText(ft.text, ft.x, ft.y);
  }
  wCtx.globalAlpha = 1;
  wCtx.restore();

  // Throttle minimap redraws to ~5.5 Hz instead of 60 Hz!
  if (now - lastMmRender >= 180) {
    lastMmRender = now;
    renderMinimap(mmCtx, mmCanvas, state, mobs);
  }
}

// =========================================================================
// 11. ATMOSPHERIC TITLE SCREEN & MODULAR CREATOR CONTROLLER
// =========================================================================
const titleCanvas = document.getElementById('titleCanvas');
const tCtx = titleCanvas.getContext('2d');
const embers = Array.from({ length: 48 }, () => ({
  x: Math.random(), y: Math.random(), s: 1.5 + Math.random() * 2.5,
  vy: 0.015 + Math.random() * 0.035, ph: Math.random() * 6,
  col: Math.random() < 0.7 ? '240,168,72' : '76,212,192'
}));

function renderTitle(dt, now) {
  const r = titleCanvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.floor(r.width)), h = Math.max(1, Math.floor(r.height));
  if (titleCanvas.width !== w * dpr || titleCanvas.height !== h * dpr) { titleCanvas.width = w * dpr; titleCanvas.height = h * dpr; }
  tCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const sky = tCtx.createRadialGradient(w * 0.5, h * 0.65, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  sky.addColorStop(0, '#261d17');
  sky.addColorStop(0.55, '#131110');
  sky.addColorStop(1, '#08080a');
  tCtx.fillStyle = sky; tCtx.fillRect(0, 0, w, h);

  // Subtle fractured orbital ring silhouette
  tCtx.strokeStyle = 'rgba(186, 138, 72, 0.16)'; tCtx.lineWidth = 2;
  tCtx.beginPath(); tCtx.ellipse(w * 0.5, h * 0.55, w * 0.44, h * 0.25, -0.14, Math.PI * 1.06, Math.PI * 1.94); tCtx.stroke();

  for (const em of embers) {
    em.y -= em.vy * dt;
    if (em.y < -0.05) { em.y = 1.05; em.x = Math.random(); }
    const alpha = 0.25 + 0.65 * Math.abs(Math.sin(now * 0.002 + em.ph));
    tCtx.fillStyle = `rgba(${em.col},${alpha.toFixed(2)})`;
    tCtx.fillRect(em.x * w + Math.sin(now * 0.001 + em.ph) * 8, em.y * h, em.s, em.s);
  }
}

const previewCanvas = document.getElementById('previewCanvas');
const pCtx = previewCanvas.getContext('2d');
const DIRS = ['down', 'right', 'up', 'left'];
let prevDir = 0, prevWalk = true, prevPhase = 0;

function renderPreview(dt, now) {
  const r = previewCanvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.floor(r.width)), h = Math.max(1, Math.floor(r.height));
  if (previewCanvas.width !== w * dpr || previewCanvas.height !== h * dpr) { previewCanvas.width = w * dpr; previewCanvas.height = h * dpr; }
  pCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  pCtx.imageSmoothingEnabled = false;
  const bg = pCtx.createRadialGradient(w * 0.5, h * 0.54, 10, w * 0.5, h * 0.54, Math.max(w, h) * 0.68);
  bg.addColorStop(0, '#2b241d'); bg.addColorStop(1, '#0e0c0b');
  pCtx.fillStyle = bg; pCtx.fillRect(0, 0, w, h);
  if (prevWalk) prevPhase += dt * 9.5; else prevPhase = 0;
  drawModularCharacter(pCtx, state.char, w * 0.5, h * 0.78, {
    scale: Math.min(2.6, Math.max(1.6, h / 66)),
    dir: DIRS[prevDir], moving: prevWalk, walkPhase: prevPhase, time: now,
    weaponMode: 'melee', equipArmorId: state.equip.armor?.id
  });
}

function buildCreatorUI() {
  const sw = (id, list, fn, cur, cb) => {
    const el = document.getElementById(id); if (!el) return;
    el.innerHTML = '';
    list.forEach((item, i) => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'swatch' + (i === cur ? ' selected' : ''); b.style.background = fn(item);
      b.addEventListener('click', () => { cb(i); refreshCreator(); }); el.appendChild(b);
    });
  };
  sw('swatchSkin', SKIN_TONES, x => x.base, state.char.skin, i => { state.char.skin = i; });
  sw('swatchHair', HAIR_COLORS, x => x.base, state.char.hairColor, i => { state.char.hairColor = i; });
  sw('swatchSuit', SUIT_COLORS, x => x.base, state.char.suitColor, i => { state.char.suitColor = i; });
  sw('swatchEnergy', ENERGY_COLORS, x => x, state.char.energy, i => { state.char.energy = i; });

  const hg = document.getElementById('hairStyleGrid');
  if (hg) {
    hg.innerHTML = '';
    HAIR_STYLES.forEach(hs => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'btn btn-sm' + (state.char.hairStyle === hs.id ? ' btn-active' : '');
      b.textContent = loc(hs.label);
      b.addEventListener('click', () => { state.char.hairStyle = hs.id; refreshCreator(); });
      hg.appendChild(b);
    });
  }
}

function refreshCreator() {
  const dirKeys = { down: 'front', right: 'right', up: 'backDir', left: 'left' };
  document.querySelectorAll('.opt-body').forEach(b => b.classList.toggle('btn-active', b.dataset.body === state.char.body));
  document.getElementById('previewBodyTag').textContent = state.char.body === 'female' ? t('female') : t('male');
  document.getElementById('previewDirLabel').textContent = t(dirKeys[DIRS[prevDir]]);
  document.getElementById('charNameInput').value = state.char.name;
  buildCreatorUI();
}

document.querySelectorAll('.opt-body').forEach(b => b.addEventListener('click', () => { state.char.body = b.dataset.body; refreshCreator(); }));
document.querySelectorAll('.ctab').forEach(b => b.addEventListener('click', () => {
  const tab = b.dataset.tab;
  document.querySelectorAll('.ctab').forEach(x => x.classList.toggle('btn-active', x.dataset.tab === tab));
  document.getElementById('tabBody').classList.toggle('hidden', tab !== 'body');
  document.getElementById('tabCloak').classList.toggle('hidden', tab !== 'cloak');
  document.getElementById('tabCore').classList.toggle('hidden', tab !== 'core');
}));
document.getElementById('btnRotLeft').addEventListener('click', () => { prevDir = (prevDir + 3) % 4; refreshCreator(); });
document.getElementById('btnRotRight').addEventListener('click', () => { prevDir = (prevDir + 1) % 4; refreshCreator(); });
document.getElementById('btnToggleWalk').addEventListener('click', e => {
  prevWalk = !prevWalk;
  e.currentTarget.textContent = prevWalk ? t('walkOn') : t('walkOff');
  e.currentTarget.classList.toggle('btn-active', prevWalk);
});
document.getElementById('charNameInput').addEventListener('input', e => { state.char.name = e.target.value; });
document.getElementById('btnRandomize').addEventListener('click', () => {
  state.char.body = Math.random() < 0.5 ? 'male' : 'female';
  state.char.skin = Math.floor(Math.random() * SKIN_TONES.length);
  state.char.hairStyle = HAIR_STYLES[Math.floor(Math.random() * HAIR_STYLES.length)].id;
  state.char.hairColor = Math.floor(Math.random() * HAIR_COLORS.length);
  state.char.suitColor = Math.floor(Math.random() * SUIT_COLORS.length);
  state.char.energy = Math.floor(Math.random() * ENERGY_COLORS.length);
  refreshCreator();
});

document.getElementById('btnLangTitle').addEventListener('click', () => {
  setLang(getLang() === 'pt' ? 'en' : 'pt');
  applyStaticLocale();
  showScreen('title');
});

// Router
function showScreen(name) {
  currentScreen = name;
  document.getElementById('titleScreen').classList.toggle('hidden', name !== 'title');
  document.getElementById('creatorScreen').classList.toggle('hidden', name !== 'creator');
  document.getElementById('worldScreen').classList.toggle('hidden', name !== 'world');
  if (name === 'title') {
    const has = loadGame();
    document.getElementById('btnContinue').classList.toggle('hidden', !has);
    const pill = document.getElementById('savedSummary');
    if (has) {
      pill.classList.remove('hidden');
      pill.textContent = `${t('savedPrefix')}: ${state.char.name.toUpperCase()} // LV ${state.lv} (${state.char.body === 'female' ? t('female') : t('male')})`;
    } else pill.classList.add('hidden');
  } else if (name === 'creator') refreshCreator();
  else if (name === 'world') { renderPortrait(); updateHud(); }
}

async function enterFullscreenLandscape() {
  if (window.self !== window.top) return;
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' });
    }
    await screen.orientation?.lock?.('landscape');
  } catch (_) {}
}

async function toggleFullscreenLandscape() {
  if (window.self !== window.top) return;
  try {
    if (!document.fullscreenElement) await enterFullscreenLandscape();
    else {
      try { screen.orientation?.unlock?.(); } catch (_) {}
      await document.exitFullscreen?.();
    }
  } catch (_) {}
}

document.getElementById('btnFsTitle').addEventListener('click', toggleFullscreenLandscape);
document.getElementById('btnFsWorld').addEventListener('click', toggleFullscreenLandscape);

document.getElementById('btnNewChar').addEventListener('click', () => {
  enterFullscreenLandscape();
  state = createFreshState();
  showScreen('creator');
});
document.getElementById('btnContinue').addEventListener('click', () => {
  enterFullscreenLandscape();
  loadGame(); camX = state.x * TILE; camY = state.y * TILE; showScreen('world');
});
document.getElementById('btnBackTitle').addEventListener('click', () => showScreen('title'));
document.getElementById('btnEnterWorld').addEventListener('click', () => {
  enterFullscreenLandscape();
  state.char.name = (document.getElementById('charNameInput').value || '').trim() || 'Aldric';
  saveGame(); camX = state.x * TILE; camY = state.y * TILE; showScreen('world');
  addLog(t('welcomeLog', { name: state.char.name }), '#f2c972');
});

// Bootstrap
preloadSprites(() => {
  renderPortrait();
  if (currentScreen === 'world') updateHud();
}, () => {
  invalidateTerrainChunks();
});
buildWorldMap();
populateWorld();
applyStaticLocale();
showScreen('title');
setInterval(() => { if (currentScreen === 'world') saveGame(); }, 15000);

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (currentScreen === 'title') renderTitle(dt, now);
  else if (currentScreen === 'creator') renderPreview(dt, now);
  else if (currentScreen === 'world') { updateWorld(dt); renderWorld(now); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
