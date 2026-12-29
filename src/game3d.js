// Valkor Online 3D — Main Gameplay, Combat, Creator & UI Mobile v2 Controller
import { ValkorEngine3D } from './engine3d.js';
import {
  ARMOR_TINTS, CLASSES, ENEMY_TEMPLATES, ENERGY_COLORS,
  ITEMS_CATALOG, MAX_LEVEL, OUTFITS, QUESTS, SECTORS, xpForLevel,
} from './data.js';
import { getLang, loc, setLang, t } from './i18n.js';

const SAVE_KEY = 'valkor_3d_save_v1';

// Lightweight procedural WebAudio synth (zero external audio files needed!)
class SoundFX {
  constructor() { this.ctx = null; this.enabled = true; }
  _ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }
  play(type) {
    const ctx = this._ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.connect(g); g.connect(ctx.destination);
    if (type === 'slash') {
      osc.type = 'sawtooth'; osc.frequency.setValueAtTime(340, now); osc.frequency.exponentialRampToValueAtTime(95, now + 0.11);
      g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now); osc.stop(now + 0.12);
    } else if (type === 'laser') {
      osc.type = 'triangle'; osc.frequency.setValueAtTime(920, now); osc.frequency.exponentialRampToValueAtTime(280, now + 0.12);
      g.gain.setValueAtTime(0.07, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.start(now); osc.stop(now + 0.13);
    } else if (type === 'crit') {
      osc.type = 'square'; osc.frequency.setValueAtTime(520, now); osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
      g.gain.setValueAtTime(0.09, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now); osc.stop(now + 0.16);
    } else if (type === 'skill') {
      osc.type = 'sine'; osc.frequency.setValueAtTime(260, now); osc.frequency.exponentialRampToValueAtTime(760, now + 0.18);
      g.gain.setValueAtTime(0.11, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now); osc.stop(now + 0.24);
    } else if (type === 'lvlup') {
      osc.type = 'triangle'; osc.frequency.setValueAtTime(440, now); osc.frequency.setValueAtTime(554, now + 0.09); osc.frequency.setValueAtTime(660, now + 0.18); osc.frequency.setValueAtTime(880, now + 0.27);
      g.gain.setValueAtTime(0.11, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.start(now); osc.stop(now + 0.45);
    } else if (type === 'dash') {
      osc.type = 'sine'; osc.frequency.setValueAtTime(480, now); osc.frequency.exponentialRampToValueAtTime(140, now + 0.14);
      g.gain.setValueAtTime(0.07, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now); osc.stop(now + 0.15);
    }
  }
}

const sfx = new SoundFX();

const $ = (id) => document.getElementById(id);

// Game State
let engine = null;
let heroRig = null;
let creatorRig = null;
let player = null;
let enemies = [];
let npcs = [];
let floats = []; // Staggered 3D->2D floating combat numbers
let chatMessages = [];
let state = 'loading'; // loading | title | creator | play

// Controls
const keys = {};
const joy = { active: false, id: null, dx: 0, dy: 0 };
let autoAtk = false;
let selectedEnemy = null;
let questExpanded = false;
let activeDrawer = null;
let bagSubTab = 'equip';
let hudDirtyCache = {};
let lastMinimapTime = 0;
let lastSaveTime = 0;
let toastTimer = null;

// Creator draft profile
const draft = {
  name: 'Kairo',
  classId: 'vanguard',
  gender: 'male',
  outfit: 'spacesuit',
  armorTint: '#ffffff',
  energyColor: '#ff8a30',
};

function defaultPlayerFromDraft(d) {
  const cls = CLASSES[d.classId] || CLASSES.vanguard;
  const p = {
    name: (d.name || 'Kairo').trim().slice(0, 14) || 'Kairo',
    classId: cls.id,
    gender: d.gender === 'female' ? 'female' : 'male',
    outfit: d.outfit || cls.defaultOutfit[d.gender === 'female' ? 'female' : 'male'],
    armorTint: d.armorTint || '#ffffff',
    energyColor: d.energyColor || cls.accent,
    specId: null,
    lv: 1,
    xp: 0,
    gold: 120,
    ichor: 15,
    seals: 0,
    hpPot: 10,
    mpPot: 10,
    stance: 'offense', // 'offense' | 'guard'
    x: 0, z: 3, rotY: 0,
    hp: 170, mp: 75,
    shieldHp: 0, shieldTimer: 0,
    atkTimer: 0, dashCd: 0, dashTimer: 0, dashDirX: 0, dashDirZ: 0,
    droneTimer: 0, animLock: 0,
    skillCds: [0, 0, 0, 0],
    equipped: {
      weapon: { id: 'w_t1', plus: 0 },
      armor:  { id: 'a_t1', plus: 0 },
      core:   null,
    },
    bag: [],
    kills: {},
    claimedQuests: {},
  };
  const st = computeStats(p);
  p.hp = st.maxHp;
  p.mp = st.maxMp;
  return p;
}

function getItemDef(id) {
  return ITEMS_CATALOG.find(i => i.id === id) || null;
}

function computeStats(p) {
  const cls = CLASSES[p.classId] || CLASSES.vanguard;
  const lv = p.lv;
  let maxHp = cls.base.hp + (lv - 1) * cls.perLv.hp;
  let maxMp = cls.base.mp + (lv - 1) * cls.perLv.mp;
  let atk = cls.base.atk + (lv - 1) * cls.perLv.atk;
  let def = cls.base.def + (lv - 1) * cls.perLv.def;
  let crit = cls.base.crit;
  let spd = cls.base.spd;
  let range = cls.range;
  let atkCd = cls.atkCd;
  let cdMult = 1.0;

  for (const slot of ['weapon', 'armor', 'core']) {
    const eq = p.equipped?.[slot];
    if (!eq) continue;
    const defItem = getItemDef(eq.id);
    if (!defItem) continue;
    const refMult = 1 + (eq.plus || 0) * 0.14;
    if (defItem.atk) atk += defItem.atk * refMult;
    if (defItem.def) def += defItem.def * refMult;
    if (defItem.hp) maxHp += defItem.hp * refMult;
    if (defItem.mp) maxMp += defItem.mp * refMult;
    if (defItem.crit) crit += defItem.crit;
  }

  // Lv 8 Modular Specialization bonuses
  if (p.lv >= 8 && p.specId) {
    if (p.specId === 'bastion') { def *= 1.25; maxHp *= 1.15; }
    else if (p.specId === 'executioner') { atk *= 1.22; crit += 0.10; }
    else if (p.specId === 'marksman') { crit += 0.18; range *= 1.2; }
    else if (p.specId === 'phantom') { spd *= 1.18; }
    else if (p.specId === 'rupture') { atk *= 1.22; cdMult = 0.8; }
    else if (p.specId === 'siphon') { maxMp *= 1.3; }
    else if (p.specId === 'overclock') { atkCd *= 0.78; }
  }

  // Stance toggle
  if (p.stance === 'offense') atk *= 1.14;
  else def *= 1.26;

  return {
    maxHp: Math.round(maxHp),
    maxMp: Math.round(maxMp),
    atk: Math.round(atk),
    def: Math.round(def),
    crit: Math.min(0.75, crit),
    spd,
    range,
    atkCd,
    cdMult,
  };
}

function getCurrentSector(x, z) {
  let best = SECTORS[0], bestD = Infinity;
  for (const s of SECTORS) {
    const d = Math.hypot(x - s.cx, z - s.cz);
    if (d < s.radius && d < bestD) { best = s; bestD = d; }
  }
  if (bestD === Infinity) {
    // Fallback to nearest sector
    for (const s of SECTORS) {
      const d = Math.hypot(x - s.cx, z - s.cz);
      if (d < bestD) { best = s; bestD = d; }
    }
  }
  return best;
}

function saveGame() {
  if (!player) return;
  try {
    const payload = { ...player, skillCds: [0, 0, 0, 0] };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch (_) {}
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p || !p.classId || !CLASSES[p.classId]) return null;
    return p;
  } catch (_) { return null; }
}

function showToast(msg, dur = 2600) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), dur);
}

function addChat(msg, color = '#cde2f0') {
  chatMessages.push({ msg, color });
  if (chatMessages.length > 24) chatMessages.shift();
  const log = $('chat-log');
  if (!log) return;
  log.innerHTML = chatMessages.map(c => `<div style="color:${c.color}">${c.msg}</div>`).join('');
  log.scrollTop = log.scrollHeight;
}

function spawnFloat(x, y, z, text, color = '#ffffff', size = 13) {
  // Stagger X/Y slightly so simultaneous numbers never pile on top of names!
  const jitterX = (Math.random() - 0.5) * 0.9;
  const staggerY = floats.length > 0 ? (floats.length % 3) * 0.32 : 0;
  floats.push({ x: x + jitterX, y: y + staggerY, z, text, color, size, life: 0.95, maxLife: 0.95 });
}

function requestFullscreenLandscape() {
  const el = document.documentElement;
  if (!document.fullscreenElement) {
    (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.catch(() => {});
  } else {
    (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch(() => {});
  }
  try { screen.orientation?.lock?.('landscape')?.catch(() => {}); } catch (_) {}
}

// ==================== I18N UI SYNC ====================
function applyI18n() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const k = el.getAttribute('data-i18n');
    if (k) el.textContent = t(k);
  });
  document.querySelectorAll('.lang-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.lang === getLang());
  });
  $('chat-inp').placeholder = t('chatPlaceholder');
  $('chat-send').textContent = t('send');
  refreshTitleSaveBanner();
  if (state === 'creator') renderCreatorControls();
  if (state === 'play') {
    updateClassSkillButtons();
    hudDirtyCache = {};
    syncHud();
    if (activeDrawer) renderDrawer(activeDrawer);
  }
}

function refreshTitleSaveBanner() {
  const saved = loadSave();
  const info = $('saved-info');
  const btnCont = $('btn-continue');
  if (saved) {
    const cls = CLASSES[saved.classId];
    info.textContent = `${t('savedPrefix')}: ${saved.name} · LV ${saved.lv} ${loc(cls.short)}`;
    info.classList.remove('hidden');
    btnCont.classList.remove('hidden');
  } else {
    info.classList.add('hidden');
    btnCont.classList.add('hidden');
  }
}

// ==================== 3D CHARACTER CREATOR ====================
let creatorLoadSeq = 0;
async function rebuildCreatorHero() {
  const seq = ++creatorLoadSeq;
  const rig = await engine.createHeroRig(draft);
  if (seq !== creatorLoadSeq) { rig.dispose(); return; }
  if (creatorRig) creatorRig.dispose();
  creatorRig = rig;
  engine.creatorHeroSlot.add(rig.group);
  rig.group.rotation.y = engine.creatorRotY;
  const ac = parseInt(draft.energyColor.replace('#', ''), 16);
  engine.creatorRing.children.forEach(c => { if (c.material) c.material.color.setHex(ac); });
}

function renderCreatorControls() {
  const cls = CLASSES[draft.classId];
  $('inp-name').value = draft.name;
  $('class-role-desc').textContent = loc(cls.role);

  // Class buttons
  $('class-grid').innerHTML = Object.values(CLASSES).map(c =>
    `<button class="chip-btn ${c.id === draft.classId ? 'active' : ''}" data-cls="${c.id}" style="border-left:3px solid ${c.accent}">${loc(c.short)}</button>`
  ).join('');
  $('class-grid').querySelectorAll('button').forEach(b => b.onclick = () => {
    draft.classId = b.dataset.cls;
    const nc = CLASSES[draft.classId];
    draft.outfit = nc.defaultOutfit[draft.gender];
    draft.energyColor = nc.accent;
    renderCreatorControls();
    rebuildCreatorHero();
  });

  // Gender buttons
  document.querySelectorAll('[data-gender]').forEach(b => {
    b.classList.toggle('active', b.dataset.gender === draft.gender);
  });

  // Outfits for selected gender
  const outfits = OUTFITS[draft.gender];
  if (!outfits.some(o => o.id === draft.outfit)) draft.outfit = outfits[0].id;
  $('outfit-grid').innerHTML = outfits.map(o =>
    `<button class="chip-btn ${o.id === draft.outfit ? 'active' : ''}" data-outfit="${o.id}">${loc(o.name)}</button>`
  ).join('');
  $('outfit-grid').querySelectorAll('button').forEach(b => b.onclick = () => {
    draft.outfit = b.dataset.outfit;
    renderCreatorControls();
    rebuildCreatorHero();
  });

  // Armor Tints
  $('tint-grid').innerHTML = ARMOR_TINTS.map(sw =>
    `<button class="swatch ${sw.hex === draft.armorTint ? 'active' : ''}" data-tint="${sw.hex}" style="background:${sw.hex}"></button>`
  ).join('');
  $('tint-grid').querySelectorAll('button').forEach(b => b.onclick = () => {
    draft.armorTint = b.dataset.tint;
    renderCreatorControls();
    rebuildCreatorHero();
  });

  // Energy Colors
  $('energy-grid').innerHTML = ENERGY_COLORS.map(sw =>
    `<button class="swatch ${sw.hex === draft.energyColor ? 'active' : ''}" data-energy="${sw.hex}" style="background:${sw.hex}"></button>`
  ).join('');
  $('energy-grid').querySelectorAll('button').forEach(b => b.onclick = () => {
    draft.energyColor = b.dataset.energy;
    renderCreatorControls();
    rebuildCreatorHero();
  });
}

function openCreator() {
  state = 'creator';
  $('title-screen').classList.remove('active');
  $('creator-screen').classList.add('active');
  $('hud').classList.add('hidden');
  engine.setMode('creator');
  renderCreatorControls();
  rebuildCreatorHero();
}

// ==================== WORLD ENTITIES & ENEMIES ====================
function spawnWorldEntities() {
  for (const e of enemies) e.rig.dispose();
  enemies = [];
  for (const n of npcs) {
    engine.mixers.delete(n.rig.mixer);
    if (n.rig.group.parent) n.rig.group.parent.remove(n.rig.group);
  }
  npcs = [];

  // 2 Interactive Citadel NPCs
  npcs.push({ id: 'forge', name: { pt: 'Forjador Kael', en: 'Forgemaster Kael' }, x: 5.5, z: -4.2, drawer: 'bag', rig: engine.createNpcRig(5.5, -4.2, '#f0c256') });
  npcs.push({ id: 'cmd',   name: { pt: 'Comandante Vex', en: 'Commander Vex' },   x: -4.5, z: -4.2, drawer: 'quests', rig: engine.createNpcRig(-4.5, -4.2, '#38e8ff') });

  // Spawn enemies across all 3 Combat Sectors
  const spawns = [
    // Sector 1: Circuits [Lv 1-5]
    ['scout_drone', 21, -5], ['scout_drone', 25, 5], ['scout_drone', 28, -7], ['scout_drone', 31, 6],
    ['circuit_bot', 26, 0], ['circuit_bot', 33, -4], ['circuit_bot', 32, 4],
    ['alpha_drone', 37, 0],
    // Sector 2: Basalt Rift [Lv 6-12]
    ['rift_walker', -21, -6], ['rift_walker', -24, 5], ['rift_walker', -29, -7],
    ['void_wisp', -26, 2], ['void_wisp', -32, 7],
    ['mech_colossus', -35, 0],
    // Sector 3: Void Core [Lv 13-20]
    ['orbital_exec', -7, -23], ['orbital_exec', 7, -23], ['orbital_exec', -8, -33], ['orbital_exec', 8, -33],
    ['core_titan', 0, -34],
  ];

  let eid = 1;
  for (const [tplId, sx, sz] of spawns) {
    const tpl = ENEMY_TEMPLATES[tplId];
    const rig = engine.createEnemyRig(tpl);
    rig.group.position.set(sx, 0, sz);
    enemies.push({
      uid: eid++,
      tplId,
      tpl,
      homeX: sx, homeZ: sz,
      x: sx, z: sz,
      rotY: Math.random() * Math.PI * 2,
      hp: tpl.hp, maxHp: tpl.hp,
      alive: true,
      respawn: 0,
      atkTimer: 0.6 + Math.random() * 0.6,
      stunTimer: 0,
      aggro: false,
      rig,
    });
  }
}

async function startPlay(loadedPlayer) {
  player = loadedPlayer;
  state = 'play';
  $('title-screen').classList.remove('active');
  $('creator-screen').classList.remove('active');
  $('hud').classList.remove('hidden');

  if (creatorRig) { creatorRig.dispose(); creatorRig = null; }
  if (heroRig) heroRig.dispose();
  heroRig = await engine.createHeroRig(player);
  engine.entitiesGroup.add(heroRig.group);
  heroRig.group.position.set(player.x, 0, player.z);
  heroRig.group.rotation.y = player.rotY || 0;

  spawnWorldEntities();
  engine.setMode('play');
  engine.camPos.set(player.x, 10.8, player.z + 10.4);
  engine.camLook.set(player.x, 0.9, player.z - 0.3);

  selectedEnemy = null;
  autoAtk = false;
  updateClassSkillButtons();
  hudDirtyCache = {};
  syncHud();
  addChat(`[VALKOR] ${player.name} (${loc(CLASSES[player.classId].name)})`, '#58eeff');
  saveGame();
}

// ==================== COMBAT, SKILLS & PROGRESSION ====================
function updateClassSkillButtons() {
  if (!player) return;
  const cls = CLASSES[player.classId];
  cls.skills.forEach((sk, idx) => {
    const btn = $(`sk-${idx}`);
    $(`sk-${idx}-img`).src = `./assets/icons/${sk.icon}`;
    $(`sk-${idx}-lbl`).textContent = player.lv >= sk.unlockLv ? loc(sk.name) : `LV ${sk.unlockLv}`;
    btn.classList.toggle('locked', player.lv < sk.unlockLv);
  });
  $('txt-stance').textContent = player.stance === 'offense' ? t('stanceOff') : t('stanceDef');
  $('btn-stance').classList.toggle('active', player.stance === 'guard');
  $('txt-dash').textContent = t('dashLbl');
  $('txt-auto').textContent = autoAtk ? t('autoOn') : t('autoOff');
  $('btn-auto').classList.toggle('on', autoAtk);
}

function findNearestEnemy(maxDist = 14) {
  let best = null, bestD = maxDist;
  for (const e of enemies) {
    if (!e.alive) continue;
    const d = Math.hypot(e.x - player.x, e.z - player.z);
    if (d < bestD) { best = e; bestD = d; }
  }
  return best;
}

function setTarget(enemy) {
  if (selectedEnemy && selectedEnemy.rig) selectedEnemy.rig.targetRing.visible = false;
  selectedEnemy = enemy && enemy.alive ? enemy : null;
  if (selectedEnemy) selectedEnemy.rig.targetRing.visible = true;
}

function dealDamageToEnemy(e, rawDmg, isSkill = false, color = '#ffffff') {
  if (!e || !e.alive) return 0;
  const st = computeStats(player);
  const isCrit = Math.random() < st.crit;
  let dmg = Math.max(4, Math.round((rawDmg - e.tpl.def * 0.45) * (0.92 + Math.random() * 0.16)));
  if (isCrit) dmg = Math.round(dmg * 1.65);

  e.hp = Math.max(0, e.hp - dmg);
  e.aggro = true;
  if (!selectedEnemy) setTarget(e);

  engine.spawnSparkBurst(e.x, (e.tpl.yOff || 0.9) + 0.5, e.z, isCrit ? '#ffd254' : color, isCrit ? 9 : 5);
  spawnFloat(e.x, (e.tpl.yOff || 1.2) + 1.3, e.z, isCrit ? `CRIT -${dmg}` : `-${dmg}`, isCrit ? '#ffd858' : (isSkill ? '#78f2ff' : '#ffffff'), isCrit ? 16 : 13);

  if (isCrit) {
    sfx.play('crit');
    engine.triggerShake(0.24, 0.14);
  }

  if (e.hp <= 0) onEnemyKilled(e);
  return dmg;
}

function onEnemyKilled(e) {
  e.alive = false;
  e.respawn = e.tpl.boss ? 22 : 9;
  e.rig.targetRing.visible = false;
  e.rig.play(e.rig.actions.Dead ? 'Dead' : 'Death', { loop: false });
  engine.spawnShockwave(e.x, e.z, e.tpl.boss ? 4.2 : 2.2, e.tpl.tint || '#ff6470', 0.45);
  if (selectedEnemy === e) selectedEnemy = null;

  // Rewards
  player.gold += e.tpl.gold;
  player.ichor += e.tpl.ichor;
  if (e.tpl.seals) player.seals += e.tpl.seals;
  player.kills[e.tplId] = (player.kills[e.tplId] || 0) + 1;
  gainXp(e.tpl.xp);
  spawnFloat(player.x, 2.3, player.z, `+${e.tpl.xp} XP`, '#64f8b8', 12);

  // Loot drop chance!
  const dropChance = e.tpl.boss ? 0.85 : 0.16;
  if (Math.random() < dropChance && player.bag.length < 18) {
    const pool = ITEMS_CATALOG.filter(it => it.reqLv <= Math.max(1, e.tpl.lv + 1) && it.reqLv >= Math.max(1, e.tpl.lv - 5));
    if (pool.length) {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      player.bag.push({ id: pick.id, plus: 0 });
      showToast(`DROP: ${loc(pick.name)}!`);
      addChat(`DROP: ${loc(pick.name)}`, '#f0c256');
    }
  }
  saveGame();
}

function gainXp(amount) {
  if (player.lv >= MAX_LEVEL) return;
  player.xp += amount;
  let need = xpForLevel(player.lv);
  let leveled = false;
  while (player.lv < MAX_LEVEL && player.xp >= need) {
    player.xp -= need;
    player.lv++;
    leveled = true;
    need = xpForLevel(player.lv);
  }
  if (leveled) {
    const st = computeStats(player);
    player.hp = st.maxHp;
    player.mp = st.maxMp;
    sfx.play('lvlup');
    engine.spawnShockwave(player.x, player.z, 4.5, '#ffd254', 0.6);
    engine.spawnSparkBurst(player.x, 1.4, player.z, '#ffd254', 12);
    spawnFloat(player.x, 2.8, player.z, `${t('lvlUp')} ${player.lv}!`, '#ffd254', 18);
    showToast(`${t('lvlUp')} ${player.lv}!`);
    updateClassSkillButtons();
  }
}

function performBasicAttack(target) {
  const cls = CLASSES[player.classId];
  const st = computeStats(player);
  player.atkTimer = st.atkCd;
  player.animLock = 0.28;
  player.rotY = Math.atan2(target.x - player.x, target.z - player.z);
  heroRig.play(cls.animAtk, { loop: false, timeScale: 1.35, fade: 0.06 });

  const col = player.energyColor || cls.accent;
  if (cls.range > 4.2) {
    sfx.play('laser');
    engine.spawnBeam(player.x, player.z, target.x, target.z, col);
  } else {
    sfx.play('slash');
    engine.spawnSlashArc(player.x, player.z, player.rotY, col, 2.1);
  }
  dealDamageToEnemy(target, st.atk, false, col);
}

function useSkill(idx) {
  if (state !== 'play' || !player) return;
  const cls = CLASSES[player.classId];
  const sk = cls.skills[idx];
  if (!sk) return;
  if (player.lv < sk.unlockLv) {
    showToast(`${t('unlockAt')} ${sk.unlockLv}`);
    return;
  }
  if (player.skillCds[idx] > 0) return;
  if (player.mp < sk.mp) {
    showToast(t('noMana'));
    return;
  }

  const st = computeStats(player);
  let target = selectedEnemy && selectedEnemy.alive ? selectedEnemy : findNearestEnemy(sk.range || sk.aoe || 9);
  if (!sk.shield && !target && !sk.aoe) {
    showToast(t('noTarget'));
    return;
  }

  player.mp -= sk.mp;
  player.skillCds[idx] = sk.cd * st.cdMult;
  player.animLock = 0.34;
  sfx.play('skill');
  engine.triggerShake(sk.isUlt ? 0.35 : 0.18, sk.isUlt ? 0.25 : 0.14);

  if (target) player.rotY = Math.atan2(target.x - player.x, target.z - player.z);
  heroRig.play(cls.animAtk, { loop: false, timeScale: 1.25, fade: 0.06 });

  if (sk.shield) {
    player.shieldHp = Math.round(st.maxHp * sk.shield);
    player.shieldTimer = sk.dur || 5;
    heroRig.setShield(true);
    engine.spawnShockwave(player.x, player.z, 2.8, sk.color, 0.4);
  }

  let totalDealt = 0;
  if (sk.aoe) {
    const cx = target && Math.hypot(target.x - player.x, target.z - player.z) < 6.5 ? target.x : player.x;
    const cz = target && Math.hypot(target.x - player.x, target.z - player.z) < 6.5 ? target.z : player.z;
    engine.spawnShockwave(cx, cz, sk.aoe, sk.color, sk.isUlt ? 0.55 : 0.38);
    if (!sk.beam) engine.spawnSlashArc(player.x, player.z, player.rotY, sk.color, Math.min(3.4, sk.aoe * 0.7));
    for (const e of enemies) {
      if (!e.alive) continue;
      if (Math.hypot(e.x - cx, e.z - cz) <= sk.aoe + 0.6) {
        totalDealt += dealDamageToEnemy(e, st.atk * (sk.mult || 1.8), true, sk.color);
        if (sk.stun) e.stunTimer = Math.max(e.stunTimer, sk.stun);
      }
    }
  } else if (target) {
    engine.spawnBeam(player.x, player.z, target.x, target.z, sk.color);
    totalDealt += dealDamageToEnemy(target, st.atk * (sk.mult || 2.0), true, sk.color);
  }

  if (totalDealt > 0 && (sk.healPct || player.specId === 'siphon')) {
    const pct = (sk.healPct || 0) + (player.specId === 'siphon' ? 0.18 : 0);
    const heal = Math.round(totalDealt * pct);
    player.hp = Math.min(st.maxHp, player.hp + heal);
    spawnFloat(player.x, 2.2, player.z, `+${heal} HP`, '#58f2a8', 13);
  }
}

function triggerDash() {
  if (state !== 'play' || !player || player.dashCd > 0) return;
  player.dashCd = 4.0;
  player.dashTimer = 0.28;
  player.animLock = 0.32;
  const mv = getMoveVector();
  if (mv.len > 0.15) {
    player.dashDirX = mv.x;
    player.dashDirZ = mv.z;
    player.rotY = Math.atan2(mv.x, mv.z);
  } else {
    player.dashDirX = Math.sin(player.rotY);
    player.dashDirZ = Math.cos(player.rotY);
  }
  heroRig.play('Roll', { loop: false, timeScale: 1.5, fade: 0.05 });
  engine.spawnSparkBurst(player.x, 0.6, player.z, player.energyColor || '#38e8ff', 7);
  sfx.play('dash');
}

function useFlask(kind) {
  if (state !== 'play' || !player) return;
  const st = computeStats(player);
  if (kind === 'hp') {
    if (player.hpPot <= 0 || player.hp >= st.maxHp) return;
    player.hpPot--;
    const heal = Math.round(st.maxHp * 0.45);
    player.hp = Math.min(st.maxHp, player.hp + heal);
    spawnFloat(player.x, 2.2, player.z, `+${heal} HP`, '#58f2a8', 13);
    engine.spawnShockwave(player.x, player.z, 1.5, '#58f2a8', 0.3);
  } else {
    if (player.mpPot <= 0 || player.mp >= st.maxMp) return;
    player.mpPot--;
    const rec = Math.round(st.maxMp * 0.5);
    player.mp = Math.min(st.maxMp, player.mp + rec);
    spawnFloat(player.x, 2.2, player.z, `+${rec} MP`, '#48d8ff', 13);
    engine.spawnShockwave(player.x, player.z, 1.5, '#48d8ff', 0.3);
  }
  sfx.play('dash');
}

function getMoveVector() {
  let mx = joy.dx, mz = joy.dy;
  if (keys.KeyW || keys.ArrowUp) mz -= 1;
  if (keys.KeyS || keys.ArrowDown) mz += 1;
  if (keys.KeyA || keys.ArrowLeft) mx -= 1;
  if (keys.KeyD || keys.ArrowRight) mx += 1;
  const len = Math.hypot(mx, mz);
  if (len > 1) { mx /= len; mz /= len; }
  return { x: mx, z: mz, len: Math.min(1, len) };
}

function clampWorldPos(x, z) {
  return {
    x: Math.max(-44, Math.min(44, x)),
    z: Math.max(-46, Math.min(16, z)),
  };
}

// ==================== MAIN SIMULATION TICK ====================
function updateGameplay(dt, elapsed) {
  const st = computeStats(player);
  const cls = CLASSES[player.classId];
  const sec = getCurrentSector(player.x, player.z);

  // Timers & cooldowns
  player.atkTimer = Math.max(0, player.atkTimer - dt);
  player.dashCd = Math.max(0, player.dashCd - dt);
  player.animLock = Math.max(0, player.animLock - dt);
  for (let i = 0; i < 4; i++) player.skillCds[i] = Math.max(0, player.skillCds[i] - dt);
  if (player.shieldTimer > 0) {
    player.shieldTimer -= dt;
    if (player.shieldTimer <= 0) { player.shieldHp = 0; heroRig.setShield(false); }
  }

  // Passive Regen (super fast inside Citadel Safe Zone!)
  const hpRegen = sec.safe ? st.maxHp * 0.14 : st.maxHp * 0.015;
  const mpRegen = sec.safe ? st.maxMp * 0.18 : st.maxMp * 0.032;
  player.hp = Math.min(st.maxHp, player.hp + hpRegen * dt);
  player.mp = Math.min(st.maxMp, player.mp + mpRegen * dt);

  // Player Movement / Dash / Auto-Chase
  const mv = getMoveVector();
  let moving = false;

  if (player.dashTimer > 0) {
    player.dashTimer -= dt;
    const nxt = clampWorldPos(player.x + player.dashDirX * 15.5 * dt, player.z + player.dashDirZ * 15.5 * dt);
    player.x = nxt.x; player.z = nxt.z;
    moving = true;
  } else if (mv.len > 0.12) {
    const nxt = clampWorldPos(player.x + mv.x * st.spd * dt, player.z + mv.z * st.spd * dt);
    player.x = nxt.x; player.z = nxt.z;
    player.rotY = Math.atan2(mv.x, mv.z);
    moving = true;
  } else if (autoAtk) {
    if (!selectedEnemy || !selectedEnemy.alive) setTarget(findNearestEnemy(16));
    if (selectedEnemy && selectedEnemy.alive) {
      const dx = selectedEnemy.x - player.x, dz = selectedEnemy.z - player.z;
      const dist = Math.hypot(dx, dz);
      if (dist > st.range * 0.88) {
        const nxt = clampWorldPos(player.x + (dx / dist) * st.spd * dt, player.z + (dz / dist) * st.spd * dt);
        player.x = nxt.x; player.z = nxt.z;
        player.rotY = Math.atan2(dx, dz);
        moving = true;
      } else if (player.atkTimer <= 0) {
        performBasicAttack(selectedEnemy);
      }
    }
  }

  // Hero 3D Transform & Animations
  heroRig.group.position.set(player.x, 0, player.z);
  heroRig.group.rotation.y = player.rotY;
  heroRig.ring.rotation.y += dt * 0.7;
  if (heroRig.orbitGroup) heroRig.orbitGroup.rotation.z += dt * 1.3;
  if (heroRig.droneObj) {
    heroRig.droneObj.position.y = 1.82 + Math.sin(elapsed * 3.5) * 0.12;
    heroRig.droneObj.rotation.y += dt * 0.9;
  }
  if (player.animLock <= 0) {
    heroRig.play(moving ? 'Run' : cls.animIdle, { loop: true, timeScale: moving ? 1.15 : 1.0 });
  }

  // Technomancer AI Companion Drone auto-fire!
  if (cls.hasDrone) {
    player.droneTimer -= dt;
    const tDrone = selectedEnemy && selectedEnemy.alive ? selectedEnemy : findNearestEnemy(8.5);
    if (tDrone && player.droneTimer <= 0 && !sec.safe) {
      player.droneTimer = player.specId === 'swarm' ? 0.9 : 1.65;
      engine.spawnBeam(player.x + 0.5, player.z, tDrone.x, tDrone.z, '#38f0b8');
      dealDamageToEnemy(tDrone, st.atk * 0.42, false, '#38f0b8');
    }
  }

  // Enemies AI & Combat
  for (const e of enemies) {
    if (!e.alive) {
      e.respawn -= dt;
      if (e.respawn <= 0) {
        e.alive = true;
        e.hp = e.maxHp;
        e.x = e.homeX; e.z = e.homeZ;
        e.aggro = false;
        e.rig.group.position.set(e.x, 0, e.z);
        e.rig.play('Idle');
      }
      continue;
    }

    if (e.stunTimer > 0) { e.stunTimer -= dt; continue; }

    const dx = player.x - e.x, dz = player.z - e.z;
    const dist = Math.hypot(dx, dz);
    const homeDist = Math.hypot(e.x - e.homeX, e.z - e.homeZ);

    if (sec.safe || homeDist > 16) {
      e.aggro = false;
    } else if (dist < 7.8) {
      e.aggro = true;
    }

    if (e.aggro) {
      e.rotY = Math.atan2(dx, dz);
      if (dist > e.tpl.range) {
        e.x += (dx / dist) * e.tpl.speed * dt;
        e.z += (dz / dist) * e.tpl.speed * dt;
        e.rig.play('Run');
      } else {
        e.atkTimer -= dt;
        if (e.atkTimer <= 0) {
          e.atkTimer = e.tpl.boss ? 1.35 : 1.5;
          e.rig.play(e.tpl.ranged ? 'Shoot' : 'Attack', { loop: false });
          if (player.dashTimer <= 0) {
            if (e.tpl.ranged) engine.spawnBeam(e.x, e.z, player.x, player.z, '#ff4860');
            let inc = Math.max(2, Math.round(e.tpl.atk - st.def * 0.55));
            if (player.shieldHp > 0) {
              const abs = Math.min(player.shieldHp, inc);
              player.shieldHp -= abs;
              inc -= abs;
              if (player.shieldHp <= 0) heroRig.setShield(false);
            }
            if (inc > 0) {
              player.hp = Math.max(0, player.hp - inc);
              spawnFloat(player.x, 2.0, player.z, `-${inc}`, '#ff5870', 13);
              if (player.hp <= 0) onPlayerDeath();
            }
          }
        }
      }
    } else if (homeDist > 0.6) {
      const hx = e.homeX - e.x, hz = e.homeZ - e.z;
      e.x += (hx / homeDist) * (e.tpl.speed * 0.7) * dt;
      e.z += (hz / homeDist) * (e.tpl.speed * 0.7) * dt;
      e.rotY = Math.atan2(hx, hz);
      e.rig.play('Walk');
    } else {
      e.rig.play('Idle');
    }

    e.rig.group.position.set(e.x, 0, e.z);
    e.rig.group.rotation.y = e.rotY;
    if (e.rig.targetRing.visible) e.rig.targetRing.rotation.y -= dt * 1.4;
  }

  // Periodic auto-save
  if (elapsed - lastSaveTime > 12) {
    lastSaveTime = elapsed;
    saveGame();
  }
}

function onPlayerDeath() {
  const st = computeStats(player);
  const loss = Math.floor(xpForLevel(player.lv) * 0.08);
  player.xp = Math.max(0, player.xp - loss);
  player.hp = st.maxHp;
  player.mp = st.maxMp;
  player.x = 0; player.z = 3;
  autoAtk = false;
  setTarget(null);
  updateClassSkillButtons();
  showToast(t('deathMsg'), 3600);
  addChat(t('deathMsg'), '#ff6478');
  saveGame();
}

// ==================== 2D OVERLAY (NAMEPLATES & STAGGERED COMBAT TEXT) ====================
const ovCanvas = $('overlay2d');
const ovCtx = ovCanvas.getContext('2d');

function renderOverlay2D(dt) {
  const w = window.innerWidth, h = window.innerHeight;
  if (ovCanvas.width !== w || ovCanvas.height !== h) {
    ovCanvas.width = w; ovCanvas.height = h;
  }
  ovCtx.clearRect(0, 0, w, h);
  if (state !== 'play' || !player) return;

  ovCtx.textAlign = 'center';
  ovCtx.textBaseline = 'middle';

  // Hero Nameplate
  const hpPos = engine.projectToScreen(player.x, 2.35, player.z);
  if (hpPos.visible) {
    ovCtx.font = '700 11px Segoe UI, sans-serif';
    ovCtx.fillStyle = '#070a12';
    ovCtx.fillText(`${player.name} [${player.lv}]`, hpPos.x + 1, hpPos.y + 1);
    ovCtx.fillStyle = '#dff8ff';
    ovCtx.fillText(`${player.name} [${player.lv}]`, hpPos.x, hpPos.y);
  }

  // NPC Labels
  for (const n of npcs) {
    const p = engine.projectToScreen(n.x, 2.35, n.z);
    if (!p.visible) continue;
    ovCtx.font = '800 11px Segoe UI, sans-serif';
    ovCtx.fillStyle = '#070a12';
    ovCtx.fillText(loc(n.name), p.x + 1, p.y + 1);
    ovCtx.fillStyle = '#f8d268';
    ovCtx.fillText(loc(n.name), p.x, p.y);
  }

  // Enemy Overhead HP Bars & Names (only nearby or damaged/selected to keep screen ultra-clean!)
  for (const e of enemies) {
    if (!e.alive) continue;
    const dist = Math.hypot(e.x - player.x, e.z - player.z);
    if (dist > 17) continue;
    const p = engine.projectToScreen(e.x, (e.tpl.yOff || 0) + (e.tpl.boss ? 2.8 : 2.1), e.z);
    if (!p.visible) continue;
    if (e === selectedEnemy || e.hp < e.maxHp || e.tpl.boss) {
      ovCtx.font = '700 10px Segoe UI, sans-serif';
      const lbl = `${loc(e.tpl.name)} [${e.tpl.lv}]`;
      ovCtx.fillStyle = '#070a12';
      ovCtx.fillText(lbl, p.x + 1, p.y - 7);
      ovCtx.fillStyle = e.tpl.boss ? '#ffd260' : '#ffc2cc';
      ovCtx.fillText(lbl, p.x, p.y - 8);
      const bw = e.tpl.boss ? 68 : 48;
      ovCtx.fillStyle = '#090d16';
      ovCtx.fillRect(p.x - bw / 2, p.y, bw, 5);
      ovCtx.fillStyle = '#e03652';
      ovCtx.fillRect(p.x - bw / 2 + 1, p.y + 1, (bw - 2) * (e.hp / e.maxHp), 3);
    }
  }

  // Floating Staggered Combat Numbers
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i];
    f.life -= dt;
    f.y += dt * 1.45;
    if (f.life <= 0) { floats.splice(i, 1); continue; }
    const p = engine.projectToScreen(f.x, f.y, f.z);
    if (!p.visible) continue;
    ovCtx.globalAlpha = Math.min(1, f.life / 0.35);
    ovCtx.font = `900 ${f.size}px Segoe UI, sans-serif`;
    ovCtx.fillStyle = '#060810';
    ovCtx.fillText(f.text, p.x + 1.5, p.y + 1.5);
    ovCtx.fillStyle = f.color;
    ovCtx.fillText(f.text, p.x, p.y);
    ovCtx.globalAlpha = 1;
  }
}

// ==================== HUD DIRTY-CHECKED SYNC & 6Hz RADAR ====================
function getActiveQuest() {
  return QUESTS.find(q => !player.claimedQuests[q.id]) || QUESTS[QUESTS.length - 1];
}

function syncHud() {
  if (state !== 'play' || !player) return;
  const st = computeStats(player);
  const cls = CLASSES[player.classId];
  const needXp = xpForLevel(player.lv);

  const setText = (id, val) => {
    if (hudDirtyCache[id] !== val) { hudDirtyCache[id] = val; $(id).textContent = val; }
  };
  const setWidth = (id, pct) => {
    const s = `${Math.max(0, Math.min(100, pct)).toFixed(1)}%`;
    if (hudDirtyCache[id] !== s) { hudDirtyCache[id] = s; $(id).style.width = s; }
  };

  setText('hud-lv', `LV ${player.lv}`);
  setText('hud-name', `${player.name.toUpperCase()} · ${loc(cls.short)}`);
  setText('txt-hp', `${Math.round(player.hp)} / ${st.maxHp}`);
  setText('txt-mp', `${Math.round(player.mp)} / ${st.maxMp}`);
  setWidth('bar-hp', (player.hp / st.maxHp) * 100);
  setWidth('bar-mp', (player.mp / st.maxMp) * 100);
  setWidth('bar-xp', player.lv >= MAX_LEVEL ? 100 : (player.xp / needXp) * 100);

  setText('hud-gold', player.gold.toLocaleString());
  setText('hud-ichor', String(player.ichor));
  setText('hud-seals', String(player.seals));
  setText('txt-pot-hp', String(player.hpPot));
  setText('txt-pot-mp', String(player.mpPot));
  setText('bdg-bag', String(player.bag.length));
  const wTier = getItemDef(player.equipped.weapon?.id)?.tier || 1;
  setText('bdg-harness', `T${wTier}`);

  const sec = getCurrentSector(player.x, player.z);
  setText('hud-zone', `${loc(sec.name)} [${sec.lvRange}]`);

  // Compact 1-line Quest Pill
  const q = getActiveQuest();
  const prog = Math.min(q.need, player.kills[q.target] || 0);
  const done = prog >= q.need && !player.claimedQuests[q.id];
  setText('quest-pill', done ? `[★] ${t('claim')}: ${loc(q.name)} ▾` : `[!] ${prog}/${q.need} ${loc(q.name)} ▾`);

  // Target Card
  const tc = $('target-card');
  if (selectedEnemy && selectedEnemy.alive) {
    tc.classList.remove('hidden');
    setText('tc-name', `${loc(selectedEnemy.tpl.name)} [${selectedEnemy.tpl.lv}]`);
    setText('tc-hp-txt', `${selectedEnemy.hp} / ${selectedEnemy.maxHp}`);
    setWidth('tc-hp-fill', (selectedEnemy.hp / selectedEnemy.maxHp) * 100);
  } else {
    tc.classList.add('hidden');
  }

  // Cooldown overlays
  for (let i = 0; i < 4; i++) {
    const cd = player.skillCds[i];
    const mask = $(`sk-${i}-cd`);
    if (cd > 0.05) { mask.classList.add('show'); mask.textContent = cd.toFixed(1); }
    else mask.classList.remove('show');
  }
  const dMask = $('cd-dash');
  if (player.dashCd > 0.05) { dMask.classList.add('show'); dMask.textContent = player.dashCd.toFixed(1); }
  else dMask.classList.remove('show');
}

function renderMinimap() {
  const cv = $('minimap');
  const ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height, cx = W / 2, cy = H / 2;
  ctx.clearRect(0, 0, W, H);

  // Subtle radar range rings
  ctx.strokeStyle = 'rgba(56, 216, 238, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 36, 0, Math.PI * 2); ctx.stroke();

  const scale = 1.05;
  // Sector landmarks
  for (const s of SECTORS) {
    const sx = cx + (s.cx - player.x) * scale;
    const sy = cy + (s.cz - player.z) * scale;
    ctx.strokeStyle = s.color;
    ctx.globalAlpha = 0.32;
    ctx.beginPath(); ctx.arc(sx, sy, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Enemies on radar
  for (const e of enemies) {
    if (!e.alive) continue;
    const ex = cx + (e.x - player.x) * scale;
    const ey = cy + (e.z - player.z) * scale;
    if (Math.hypot(ex - cx, ey - cy) > 41) continue;
    ctx.fillStyle = e.tpl.boss ? '#ffd254' : '#ff4860';
    ctx.beginPath(); ctx.arc(ex, ey, e.tpl.boss ? 3.5 : 2.2, 0, Math.PI * 2); ctx.fill();
  }

  // Player dot dead center
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(cx, cy, 3.2, 0, Math.PI * 2); ctx.fill();
}

// ==================== RPG DRAWERS ====================
function openDrawer(type) {
  activeDrawer = type;
  $('drawer-backdrop').classList.remove('hidden');
  renderDrawer(type);
}

function closeDrawer() {
  activeDrawer = null;
  $('drawer-backdrop').classList.add('hidden');
}

function renderDrawer(type) {
  const body = $('drawer-body');
  const st = computeStats(player);
  const cls = CLASSES[player.classId];

  if (type === 'harness') {
    $('drawer-title').textContent = t('drawerHarness');
    body.innerHTML = `
      <div class="card-row">
        <img src="./assets/icons/harness.png" />
        <div class="card-info">
          <b>${player.name} · ${loc(cls.name)} (LV ${player.lv})</b>
          <small>ATK ${st.atk} · DEF ${st.def} · HP ${st.maxHp} · MP ${st.maxMp} · CRIT ${Math.round(st.crit * 100)}%</small>
        </div>
      </div>
      <div style="font-weight:800;color:var(--gold);margin-top:4px">${t('chooseSpec')}</div>
      ${cls.specs.map(sp => `
        <div class="card-row ${player.specId === sp.id ? 'active' : ''}">
          <div class="card-info"><b>${loc(sp.name)}</b><small>${loc(sp.desc)}</small></div>
          ${player.lv < 8
            ? `<span style="color:var(--muted);font-weight:800">LV 8</span>`
            : `<button class="btn-chip" data-spec="${sp.id}">${player.specId === sp.id ? t('specActive') : t('selectSpec')}</button>`
          }
        </div>
      `).join('')}
    `;
    body.querySelectorAll('[data-spec]').forEach(b => b.onclick = () => {
      player.specId = b.dataset.spec;
      saveGame();
      renderDrawer('harness');
      syncHud();
    });
  } else if (type === 'bag') {
    $('drawer-title').textContent = t('drawerBag');
    const tabs = `
      <div class="sub-tabs">
        <button class="sub-tab ${bagSubTab === 'equip' ? 'active' : ''}" data-bt="equip">${t('tabEquip')}</button>
        <button class="sub-tab ${bagSubTab === 'reforge' ? 'active' : ''}" data-bt="reforge">${t('tabReforge')}</button>
        <button class="sub-tab ${bagSubTab === 'shop' ? 'active' : ''}" data-bt="shop">${t('tabShop')}</button>
      </div>
    `;
    let content = '';
    if (bagSubTab === 'equip') {
      const eqRows = ['weapon', 'armor', 'core'].map(slot => {
        const eq = player.equipped[slot];
        const def = eq ? getItemDef(eq.id) : null;
        return def ? `
          <div class="card-row active">
            <img src="./assets/icons/${def.icon}" />
            <div class="card-info"><b>${loc(def.name)} ${eq.plus ? '+' + eq.plus : ''}</b><small>${slot.toUpperCase()} · T${def.tier} · ${def.atk ? 'ATK +' + Math.round(def.atk * (1 + eq.plus * 0.14)) : ''}${def.def ? ' DEF +' + Math.round(def.def * (1 + eq.plus * 0.14)) : ''}${def.hp ? ' HP +' + Math.round(def.hp * (1 + eq.plus * 0.14)) : ''}</small></div>
            <span style="color:var(--gold);font-weight:800">${t('equipped')}</span>
          </div>` : '';
      }).join('');
      const bagRows = player.bag.map((item, idx) => {
        const def = getItemDef(item.id);
        if (!def) return '';
        const curDef = player.equipped[def.slot] ? getItemDef(player.equipped[def.slot].id) : null;
        const diffAtk = (def.atk || 0) - (curDef?.atk || 0);
        const diffDef = (def.def || 0) - (curDef?.def || 0);
        const diffStr = `${diffAtk ? `<span class="${diffAtk > 0 ? 'stat-pos' : 'stat-neg'}">ATK ${diffAtk > 0 ? '+' : ''}${diffAtk}</span> ` : ''}${diffDef ? `<span class="${diffDef > 0 ? 'stat-pos' : 'stat-neg'}">DEF ${diffDef > 0 ? '+' : ''}${diffDef}</span>` : ''}`;
        return `
          <div class="card-row">
            <img src="./assets/icons/${def.icon}" />
            <div class="card-info"><b>${loc(def.name)}</b><small>LV ${def.reqLv} · ${diffStr}</small></div>
            <button class="btn-chip" data-eq="${idx}">${t('equip')}</button>
            <button class="btn-ghost" data-sell="${idx}">${t('sell')} (${Math.round(def.price * 0.45)})</button>
          </div>`;
      }).join('') || `<div style="color:var(--muted);text-align:center;padding:8px">—</div>`;
      content = eqRows + bagRows;
    } else if (bagSubTab === 'reforge') {
      content = ['weapon', 'armor', 'core'].map(slot => {
        const eq = player.equipped[slot];
        if (!eq) return '';
        const def = getItemDef(eq.id);
        const costGold = (eq.plus + 1) * 90;
        const costIchor = (eq.plus + 1) * 8;
        return `
          <div class="card-row">
            <img src="./assets/icons/${def.icon}" />
            <div class="card-info">
              <b>${loc(def.name)} +${eq.plus} → +${Math.min(5, eq.plus + 1)}</b>
              <small>${eq.plus >= 5 ? t('maxReforge') : `${costGold} Gold · ${costIchor} Ichor (+14%)`}</small>
            </div>
            ${eq.plus < 5 ? `<button class="btn-chip" data-ref="${slot}">${t('reforgeBtn')}</button>` : `<span style="color:var(--gold)">MAX</span>`}
          </div>`;
      }).join('');
    } else {
      content = `
        <div class="card-row">
          <img src="./assets/icons/hp_flask.png" /><div class="card-info"><b>HP Flask x5</b><small>45 Gold</small></div>
          <button class="btn-chip" data-buy-pot="hp">${t('buy')}</button>
        </div>
        <div class="card-row">
          <img src="./assets/icons/mp_flask.png" /><div class="card-info"><b>MP Flask x5</b><small>45 Gold</small></div>
          <button class="btn-chip" data-buy-pot="mp">${t('buy')}</button>
        </div>
        ${ITEMS_CATALOG.map(it => `
          <div class="card-row">
            <img src="./assets/icons/${it.icon}" />
            <div class="card-info"><b>${loc(it.name)}</b><small>LV ${it.reqLv} · ${it.price} Gold · ${it.atk ? 'ATK +' + it.atk : ''}${it.def ? ' DEF +' + it.def : ''}${it.mp ? ' MP +' + it.mp : ''}</small></div>
            <button class="btn-chip" data-buy-item="${it.id}">${t('buy')}</button>
          </div>`).join('')}
      `;
    }
    body.innerHTML = tabs + content;
    body.querySelectorAll('[data-bt]').forEach(b => b.onclick = () => { bagSubTab = b.dataset.bt; renderDrawer('bag'); });
    body.querySelectorAll('[data-eq]').forEach(b => b.onclick = () => {
      const idx = Number(b.dataset.eq);
      const it = player.bag[idx];
      const def = getItemDef(it.id);
      if (player.lv < def.reqLv) { showToast(`LV ${def.reqLv}+`); return; }
      const old = player.equipped[def.slot];
      player.equipped[def.slot] = it;
      player.bag.splice(idx, 1);
      if (old) player.bag.push(old);
      saveGame(); renderDrawer('bag'); syncHud();
    });
    body.querySelectorAll('[data-sell]').forEach(b => b.onclick = () => {
      const idx = Number(b.dataset.sell);
      const def = getItemDef(player.bag[idx].id);
      player.gold += Math.round(def.price * 0.45);
      player.bag.splice(idx, 1);
      saveGame(); renderDrawer('bag'); syncHud();
    });
    body.querySelectorAll('[data-ref]').forEach(b => b.onclick = () => {
      const eq = player.equipped[b.dataset.ref];
      const cg = (eq.plus + 1) * 90, ci = (eq.plus + 1) * 8;
      if (player.gold < cg || player.ichor < ci) { showToast('Gold/Ichor!'); return; }
      player.gold -= cg; player.ichor -= ci; eq.plus++;
      sfx.play('lvlup');
      saveGame(); renderDrawer('bag'); syncHud();
    });
    body.querySelectorAll('[data-buy-pot]').forEach(b => b.onclick = () => {
      if (player.gold < 45) return;
      player.gold -= 45;
      if (b.dataset.buyPot === 'hp') player.hpPot += 5; else player.mpPot += 5;
      saveGame(); renderDrawer('bag'); syncHud();
    });
    body.querySelectorAll('[data-buy-item]').forEach(b => b.onclick = () => {
      const def = getItemDef(b.dataset.buyItem);
      if (!def || player.gold < def.price || player.bag.length >= 18) return;
      player.gold -= def.price;
      player.bag.push({ id: def.id, plus: 0 });
      saveGame(); renderDrawer('bag'); syncHud();
    });
  } else if (type === 'quests') {
    $('drawer-title').textContent = t('drawerQuests');
    body.innerHTML = `
      ${QUESTS.map(q => {
        const prog = Math.min(q.need, player.kills[q.target] || 0);
        const claimed = !!player.claimedQuests[q.id];
        const ready = prog >= q.need && !claimed;
        return `
          <div class="card-row ${ready ? 'active' : ''}">
            <div class="card-info">
              <b>${loc(q.name)} (${prog}/${q.need})</b>
              <small>+${q.xp} XP · +${q.gold} Gold · +${q.ichor} Ichor</small>
            </div>
            ${claimed ? `<span style="color:#52f0a8">${t('claimed')}</span>`
              : ready ? `<button class="btn-chip" data-claim="${q.id}">${t('claim')}</button>`
              : `<span style="color:var(--muted)">LV ${q.reqLv}</span>`}
          </div>`;
      }).join('')}
      <div style="font-weight:800;color:var(--gold);margin-top:4px">SETORES / WARP</div>
      ${SECTORS.map(s => `
        <div class="card-row">
          <div class="card-info"><b style="color:${s.color}">${loc(s.name)} [${s.lvRange}]</b></div>
          <button class="btn-chip" data-warp="${s.id}">${t('warpBtn')}</button>
        </div>`).join('')}
    `;
    body.querySelectorAll('[data-claim]').forEach(b => b.onclick = () => {
      const q = QUESTS.find(x => x.id === b.dataset.claim);
      if (!q || player.claimedQuests[q.id]) return;
      player.claimedQuests[q.id] = true;
      player.gold += q.gold; player.ichor += q.ichor;
      gainXp(q.xp);
      showToast(t('questDone'));
      saveGame(); renderDrawer('quests'); syncHud();
    });
    body.querySelectorAll('[data-warp]').forEach(b => b.onclick = () => {
      const s = SECTORS.find(x => x.id === b.dataset.warp);
      if (!s) return;
      player.x = s.spawn.x; player.z = s.spawn.z;
      setTarget(null); autoAtk = false; updateClassSkillButtons();
      engine.spawnShockwave(player.x, player.z, 3.2, s.color, 0.45);
      closeDrawer();
    });
  } else if (type === 'system') {
    $('drawer-title').textContent = t('drawerSystem');
    body.innerHTML = `
      <div class="card-row">
        <div class="card-info"><b>${t('langLabel')}</b></div>
        <button class="btn-chip" id="sys-lang-pt">PT-BR</button>
        <button class="btn-chip" id="sys-lang-en">EN</button>
      </div>
      <div class="card-row">
        <div class="card-info"><b>${t('outlineLabel')}</b></div>
        <button class="btn-chip" id="sys-outline">${engine.outlinesEnabled ? 'ON' : 'OFF'}</button>
      </div>
      <div class="card-row">
        <div class="card-info"><b>${t('soundLabel')}</b></div>
        <button class="btn-chip" id="sys-sfx">${sfx.enabled ? 'ON' : 'OFF'}</button>
      </div>
      <div class="card-row">
        <div class="card-info"><b>${t('creditsTitle')}</b><small>${t('creditsBody')}</small></div>
      </div>
      <button class="btn-ghost" id="sys-reset" style="border-color:#e0445e;color:#ff8a9c">${t('resetSave')}</button>
    `;
    $('sys-lang-pt').onclick = () => { setLang('pt'); applyI18n(); };
    $('sys-lang-en').onclick = () => { setLang('en'); applyI18n(); };
    $('sys-outline').onclick = () => { engine.setOutlinesEnabled(!engine.outlinesEnabled); renderDrawer('system'); };
    $('sys-sfx').onclick = () => { sfx.enabled = !sfx.enabled; renderDrawer('system'); };
    $('sys-reset').onclick = () => {
      if (confirm(t('confirmReset'))) {
        localStorage.removeItem(SAVE_KEY);
        location.reload();
      }
    };
  }
}

// ==================== INPUT BINDINGS ====================
function setupInputs() {
  // Title & Creator
  document.querySelectorAll('.lang-btn').forEach(b => b.onclick = () => { setLang(b.dataset.lang); applyI18n(); });
  $('btn-title-fs').onclick = requestFullscreenLandscape;
  $('btn-fs').onclick = requestFullscreenLandscape;
  $('btn-continue').onclick = () => {
    const saved = loadSave();
    if (saved) startPlay(saved);
  };
  $('btn-new-char').onclick = openCreator;
  $('btn-creator-back').onclick = () => {
    state = 'title';
    $('creator-screen').classList.remove('active');
    $('title-screen').classList.add('active');
    engine.setMode('title');
  };
  $('inp-name').oninput = (e) => { draft.name = e.target.value; };
  document.querySelectorAll('[data-gender]').forEach(b => b.onclick = () => {
    draft.gender = b.dataset.gender;
    draft.outfit = CLASSES[draft.classId].defaultOutfit[draft.gender];
    renderCreatorControls();
    rebuildCreatorHero();
  });
  $('btn-test-atk').onclick = () => {
    if (!creatorRig) return;
    const cls = CLASSES[draft.classId];
    creatorRig.play(cls.animAtk, { loop: false, timeScale: 1.25 });
    sfx.play(cls.range > 4 ? 'laser' : 'slash');
    setTimeout(() => { if (creatorRig) creatorRig.play(cls.animIdle); }, 550);
  };
  $('btn-random-char').onclick = () => {
    const clsKeys = Object.keys(CLASSES);
    draft.classId = clsKeys[Math.floor(Math.random() * clsKeys.length)];
    draft.gender = Math.random() < 0.5 ? 'male' : 'female';
    const outs = OUTFITS[draft.gender];
    draft.outfit = outs[Math.floor(Math.random() * outs.length)].id;
    draft.armorTint = ARMOR_TINTS[Math.floor(Math.random() * ARMOR_TINTS.length)].hex;
    draft.energyColor = ENERGY_COLORS[Math.floor(Math.random() * ENERGY_COLORS.length)].hex;
    renderCreatorControls();
    rebuildCreatorHero();
  };
  $('btn-enter-world').onclick = () => {
    requestFullscreenLandscape();
    startPlay(defaultPlayerFromDraft(draft));
  };

  // 360° Drag Rotation in Character Creator
  const dragZone = $('creator-drag-zone');
  let dragging = false, lastX = 0;
  dragZone.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; });
  window.addEventListener('pointermove', (e) => {
    if (!dragging || state !== 'creator' || !creatorRig) return;
    engine.creatorRotY += (e.clientX - lastX) * 0.014;
    creatorRig.group.rotation.y = engine.creatorRotY;
    lastX = e.clientX;
  });
  window.addEventListener('pointerup', () => { dragging = false; });

  // Tap-to-Target / NPC Interact on 3D Canvas
  $('canvas3d').addEventListener('pointerdown', (e) => {
    if (state !== 'play' || !player) return;
    const x = e.clientX, y = e.clientY;
    // Check NPC tap first
    for (const n of npcs) {
      const p = engine.projectToScreen(n.x, 1.1, n.z);
      if (p.visible && Math.hypot(p.x - x, p.y - y) < 42) {
        openDrawer(n.drawer);
        return;
      }
    }
    // Check enemy tap
    let best = null, bestD = 48;
    for (const en of enemies) {
      if (!en.alive) continue;
      const p = engine.projectToScreen(en.x, (en.tpl.yOff || 0) + 1.0, en.z);
      if (!p.visible) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { best = en; bestD = d; }
    }
    if (best) setTarget(best);
  });

  // Virtual Joystick (Multi-touch safe!)
  const jz = $('joystick-zone'), knob = $('joy-knob');
  const maxR = 36;
  jz.addEventListener('pointerdown', (e) => {
    joy.active = true; joy.id = e.pointerId;
    jz.setPointerCapture?.(e.pointerId);
    updateJoy(e);
  });
  jz.addEventListener('pointermove', (e) => { if (joy.active && e.pointerId === joy.id) updateJoy(e); });
  const endJoy = (e) => {
    if (joy.active && e.pointerId === joy.id) {
      joy.active = false; joy.id = null; joy.dx = 0; joy.dy = 0;
      knob.style.transform = 'translate(0px, 0px)';
    }
  };
  jz.addEventListener('pointerup', endJoy);
  jz.addEventListener('pointercancel', endJoy);

  function updateJoy(e) {
    const r = $('joy-base').getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
    joy.dx = dx / maxR;
    joy.dy = dy / maxR;
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  // HUD Action Buttons
  $('btn-auto').onclick = () => { autoAtk = !autoAtk; updateClassSkillButtons(); };
  $('btn-clear-target').onclick = () => setTarget(null);
  $('btn-pot-hp').onclick = () => useFlask('hp');
  $('btn-pot-mp').onclick = () => useFlask('mp');
  $('btn-stance').onclick = () => {
    player.stance = player.stance === 'offense' ? 'guard' : 'offense';
    updateClassSkillButtons();
  };
  $('btn-dash').onclick = triggerDash;
  for (let i = 0; i < 4; i++) $(`sk-${i}`).onclick = () => useSkill(i);

  $('btn-warp').onclick = () => {
    player.x = 0; player.z = 3;
    setTarget(null); autoAtk = false; updateClassSkillButtons();
    engine.spawnShockwave(0, 3, 3.0, '#38e8ff', 0.45);
    showToast(t('warpCitadel'));
  };

  // Quest Pill Toggle / Quick Claim
  $('quest-pill').onclick = () => {
    const q = getActiveQuest();
    const prog = player.kills[q.target] || 0;
    if (prog >= q.need && !player.claimedQuests[q.id]) {
      player.claimedQuests[q.id] = true;
      player.gold += q.gold; player.ichor += q.ichor;
      gainXp(q.xp);
      showToast(t('questDone'));
      saveGame(); syncHud();
      return;
    }
    questExpanded = !questExpanded;
    const pop = $('quest-pop');
    pop.classList.toggle('hidden', !questExpanded);
    if (questExpanded) {
      pop.innerHTML = `<b style="color:var(--gold)">${loc(q.name)}</b><br/>${prog}/${q.need} · +${q.xp} XP · +${q.gold} Gold`;
    }
  };

  // Drawers & Chat
  document.querySelectorAll('[data-drawer]').forEach(b => b.onclick = () => openDrawer(b.dataset.drawer));
  $('btn-open-harness-p').onclick = () => openDrawer('harness');
  $('btn-close-drawer').onclick = closeDrawer;
  $('drawer-backdrop').onclick = (e) => { if (e.target === $('drawer-backdrop')) closeDrawer(); };
  $('btn-chat').onclick = () => $('chat-box').classList.toggle('hidden');
  $('chat-send').onclick = () => {
    const v = $('chat-inp').value.trim();
    if (!v) return;
    addChat(`${player.name}: ${v}`, '#e6f6ff');
    $('chat-inp').value = '';
  };

  // Desktop Keyboard Shortcuts
  window.addEventListener('keydown', (e) => {
    if (document.activeElement?.tagName === 'INPUT') return;
    keys[e.code] = true;
    if (state !== 'play') return;
    if (e.code === 'Space') { e.preventDefault(); autoAtk = !autoAtk; updateClassSkillButtons(); }
    else if (e.code === 'Digit1') useSkill(0);
    else if (e.code === 'Digit2') useSkill(1);
    else if (e.code === 'Digit3') useSkill(2);
    else if (e.code === 'Digit4') useSkill(3);
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') triggerDash();
    else if (e.code === 'KeyQ') useFlask('hp');
    else if (e.code === 'KeyE') useFlask('mp');
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
}

// ==================== BOOTSTRAP ====================
async function boot() {
  engine = new ValkorEngine3D($('canvas3d'));
  setupInputs();
  applyI18n();

  await engine.preloadCore((pct) => {
    $('load-fill').style.width = `${Math.round(pct * 100)}%`;
  });

  state = 'title';
  $('loading-screen').classList.remove('active');
  $('title-screen').classList.add('active');
  refreshTitleSaveBanner();
  engine.setMode('title');

  let prev = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    const elapsed = now / 1000;

    if (state === 'play' && player) {
      updateGameplay(dt, elapsed);
      syncHud();
      if (now - lastMinimapTime > 160) { // ~6 Hz radar throttle
        lastMinimapTime = now;
        renderMinimap();
      }
    }
    engine.update(dt, player, elapsed);
    renderOverlay2D(dt);
  }
  requestAnimationFrame(frame);
}

boot().catch(err => {
  console.error(err);
  $('load-txt').textContent = 'WebGL Error: ' + err.message;
});
