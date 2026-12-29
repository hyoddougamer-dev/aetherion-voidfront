// Valkor Online — Lv 1 -> Lv 19 Arcanotech Heavy Grind & Modular Paper-Doll Progression Data (PT-BR & EN)

export const SAVE_KEY = 'valkor_online_v1';
export const LEGACY_SAVE_KEY = 'aetherion_voidfront_alpha_v1';
export const MAX_LEVEL = 19;

export const XP_TABLE = [
  0,
  120, 260, 480, 820, 1350,
  2150, 3300, 4900, 7100, 10200,
  14500, 20500, 28500, 39000, 53000,
  72000, 96000, 128000, 170000
];

export const ACTIVE_SLOT_LEVELS = [1, 6, 13];
export const PASSIVE_SOCKET_LEVELS = [2, 5, 10, 15, 18];

export function getUnlockedActiveSlots(lv) {
  return ACTIVE_SLOT_LEVELS.filter(req => lv >= req).length;
}
export function getUnlockedPassiveSockets(lv) {
  return PASSIVE_SOCKET_LEVELS.filter(req => lv >= req).length;
}
export function getBaseCap(lv) {
  return 6 + (lv - 1);
}
export function getMaxModuleMk(lv) {
  if (lv >= 17) return 5;
  if (lv >= 14) return 4;
  if (lv >= 9) return 3;
  if (lv >= 4) return 2;
  return 1;
}
export function masteryXpNeeded(rank) {
  return Math.floor(24 * Math.pow(rank, 1.38));
}

// Modular LPC Paper-Doll Palettes (Male & Female)
export const SKIN_TONES = [
  { id: 'fair',  base: '#f0ccb2' },
  { id: 'warm',  base: '#dca47e' },
  { id: 'tan',   base: '#be8358' },
  { id: 'brown', base: '#8e5938' },
  { id: 'deep',  base: '#5e3b27' },
  { id: 'ashen', base: '#b8c3ce' }
];

export const HAIR_STYLES = [
  { id: 'bedhead',   label: { pt: 'Tatico',  en: 'Messy' } },
  { id: 'bangslong', label: { pt: 'Longo',   en: 'Long' } },
  { id: 'bob',       label: { pt: 'Lateral', en: 'Bob' } },
  { id: 'buzzcut',   label: { pt: 'Raspado', en: 'Buzz' } }
];

export const HAIR_COLORS = [
  { base: '#2a2628' }, // raven black
  { base: '#694228' }, // dark chestnut
  { base: '#b58438' }, // wheat gold
  { base: '#993424' }, // forge auburn
  { base: '#c4cad2' }, // ash silver
  { base: '#347d78' }, // ichor teal
  { base: '#693c8c' }, // rift violet
  { base: '#4a5c3d' }  // moss green
];

export const SUIT_COLORS = [
  { id: 'crimson', base: '#85362c' },
  { id: 'slate',   base: '#405064' },
  { id: 'moss',    base: '#345c42' },
  { id: 'cobalt',  base: '#2e5380' },
  { id: 'plum',    base: '#5e3570' },
  { id: 'ochre',   base: '#946830' }
];

export const ENERGY_COLORS = [
  '#4cd4c0',
  '#f08e35',
  '#48d984',
  '#b574f2',
  '#e84858',
  '#f0cf65'
];

// 3 Swappable Weapon Modes (Pixel-synced LPC weapon animations!)
export const WEAPONS = {
  melee:  { id: 'melee',  icon: 'sword',    name: { pt: 'Espada Termica', en: 'Thermal Blade' }, mastery: 'melee',  range: 1.75, atkCd: 0.72, color: '#f08e35' },
  ranged: { id: 'ranged', icon: 'crossbow', name: { pt: 'Besta-Bobina',   en: 'Coil Crossbow' }, mastery: 'ranged', range: 5.2,  atkCd: 0.78, color: '#4cd4c0' },
  arcane: { id: 'arcane', icon: 'staff',    name: { pt: 'Cajado de Icor', en: 'Ichor Staff' },   mastery: 'arcane', range: 4.8,  atkCd: 0.85, color: '#8ad8f0' }
};

export const ACTIVE_MODULES = {
  sk_plasma: {
    id: 'sk_plasma', icon: 'sk_plasma',
    name: { pt: 'Corte da Forja', en: 'Forge Cleave' },
    short: { pt: 'CORTE', en: 'CLEAVE' },
    kind: 'tech', cap: 2, mp: 16, cd: 4.4, reqLv: 1, price: 0,
    desc: (mk, lang) => lang === 'en'
      ? `Fiery spinning blade sweep in AoE (${Math.round((1.7 + mk * 0.25) * 100)}% ATK).`
      : `Corte giratorio incandescente em area (${Math.round((1.7 + mk * 0.25) * 100)}% ATK).`
  },
  sk_triple: {
    id: 'sk_triple', icon: 'sk_triple',
    name: { pt: 'Saraivada de Bobina', en: 'Coil Volley' },
    short: { pt: 'RAJADA', en: 'VOLLEY' },
    kind: 'tech', cap: 2, mp: 18, cd: 4.6, reqLv: 1, price: 0,
    desc: (mk, lang) => lang === 'en'
      ? `Fires ${2 + Math.min(3, mk)} ichor-charged bolts (${Math.round((1.35 + mk * 0.22) * 100)}% ATK).`
      : `Dispara ${2 + Math.min(3, mk)} virotes carregados de Icor (${Math.round((1.35 + mk * 0.22) * 100)}% ATK).`
  },
  sk_nova: {
    id: 'sk_nova', icon: 'sk_nova',
    name: { pt: 'Ruptura de Icor', en: 'Ichor Nova' },
    short: { pt: 'NOVA', en: 'NOVA' },
    kind: 'arc', cap: 3, mp: 22, cd: 5.0, reqLv: 1, price: 0,
    desc: (mk, lang) => lang === 'en'
      ? `Arcane ichor shockwave at target (${Math.round((1.85 + mk * 0.28) * 100)}% ATK).`
      : `Explosao runica de Icor no alvo (${Math.round((1.85 + mk * 0.28) * 100)}% ATK).`
  },
  sk_blink: {
    id: 'sk_blink', icon: 'sk_blink',
    name: { pt: 'Passo da Fenda', en: 'Rift Dash' },
    short: { pt: 'PASSO', en: 'DASH' },
    kind: 'arc', cap: 2, mp: 14, cd: 4.0, reqLv: 7, price: 240,
    desc: (mk, lang) => lang === 'en'
      ? `Short blink toward target/facing + impact (${Math.round((1.3 + mk * 0.25) * 100)}% ATK).`
      : `Avanco curto para o alvo/direcao + impacto (${Math.round((1.3 + mk * 0.25) * 100)}% ATK).`
  },
  sk_pulse: {
    id: 'sk_pulse', icon: 'sk_pulse',
    name: { pt: 'Egide da Caldeira', en: 'Boiler Aegis' },
    short: { pt: 'EGIDE', en: 'AEGIS' },
    kind: 'tech', cap: 2, mp: 20, cd: 6.5, reqLv: 7, price: 280,
    desc: (mk, lang) => lang === 'en'
      ? `Restores ${45 + mk * 22} HP and raises iron ward (+16 DEF for 4.5s).`
      : `Restaura ${45 + mk * 22} HP e ergue barreira de ferro (+16 DEF por 4.5s).`
  },
  sk_turret: {
    id: 'sk_turret', icon: 'sk_turret',
    name: { pt: 'Aranha-Sentinela', en: 'Clockwork Turret' },
    short: { pt: 'TORRE', en: 'TURRET' },
    kind: 'tech', cap: 3, mp: 26, cd: 9.0, reqLv: 12, price: 580,
    desc: (mk, lang) => lang === 'en'
      ? `Deploys an autonomous brass spider turret for ${8 + mk * 2}s.`
      : `Invoca aranha mecanica de latao por ${8 + mk * 2}s que atira nos inimigos.`
  }
};

export const PASSIVE_MODULES = {
  p_ricochet: {
    id: 'p_ricochet',
    name: { pt: 'Selo Ricochete', en: 'Ricochet Seal' },
    kind: 'tech', cap: 2, reqLv: 2, price: 0,
    desc: (mk, lang) => lang === 'en'
      ? `Attacks arc to 1 nearby enemy (${35 + mk * 12}% damage).`
      : `Ataques saltam para 1 inimigo proximo (${35 + mk * 12}% de dano).`
  },
  p_vamp: {
    id: 'p_vamp',
    name: { pt: 'Runa Sanguessuga', en: 'Leech Rune' },
    kind: 'arc', cap: 2, reqLv: 2, price: 0,
    desc: (mk, lang) => lang === 'en'
      ? `Converts ${8 + mk * 3}% of damage dealt into HP.`
      : `Converte ${8 + mk * 3}% do dano causado em cura de HP.`
  },
  p_cryo: {
    id: 'p_cryo',
    name: { pt: 'Bobina Glacial', en: 'Frost Coil' },
    kind: 'tech', cap: 2, reqLv: 4, price: 180,
    desc: (mk, lang) => lang === 'en'
      ? `Chills foes (-${30 + mk * 6}% speed) and grants +${5 + mk * 4} ATK.`
      : `Aplica gelo (-${30 + mk * 6}% velocidade) e concede +${5 + mk * 4} ATK.`
  },
  p_siphon: {
    id: 'p_siphon',
    name: { pt: 'Sifao de Icor', en: 'Ichor Siphon' },
    kind: 'arc', cap: 2, reqLv: 5, price: 220,
    desc: (mk, lang) => lang === 'en'
      ? `Restores +${6 + mk * 3} MP per kill and +${10 + mk * 5}% XP gained.`
      : `Recupera +${6 + mk * 3} MP por abate e +${10 + mk * 5}% XP ganho.`
  },
  p_thorns: {
    id: 'p_thorns',
    name: { pt: 'Placa Reativa', en: 'Reactive Plate' },
    kind: 'tech', cap: 2, reqLv: 6, price: 260,
    desc: (mk, lang) => lang === 'en'
      ? `When hit, releases an iron spark blast (${18 + mk * 11} AoE dmg).`
      : `Ao sofrer dano, libera descarga de choque (${18 + mk * 11} dano em area).`
  },
  p_crit: {
    id: 'p_crit',
    name: { pt: 'Condensador Critico', en: 'Critical Capacitor' },
    kind: 'tech', cap: 3, reqLv: 8, price: 380,
    desc: (mk, lang) => lang === 'en'
      ? `+${16 + mk * 5}% Crit chance & +25% crit damage (costs 2 MP/hit).`
      : `+${16 + mk * 5}% Critico e +25% dano critico (gasta 2 MP/golpe).`
  },
  p_echo: {
    id: 'p_echo',
    name: { pt: 'Glifo Eco Runico', en: 'Runic Echo Glyph' },
    kind: 'arc', cap: 3, reqLv: 9, price: 420,
    desc: (mk, lang) => lang === 'en'
      ? `-${12 + mk * 4}% skill cooldowns & +${14 + mk * 6}% skill damage.`
      : `-${12 + mk * 4}% recarga em skills e +${14 + mk * 6}% dano de skills.`
  },
  p_overload: {
    id: 'p_overload',
    name: { pt: 'Nucleo Relampago', en: 'Arc Reactor Core' },
    kind: 'arc', cap: 3, reqLv: 12, price: 650,
    desc: (mk, lang) => lang === 'en'
      ? `Every 4th hit triggers an extra ichor lightning strike (+${55 + mk * 18}% ATK).`
      : `A cada 4 golpes, dispara raio de Icor extra (+${55 + mk * 18}% ATK).`
  }
};

// 4 Vertical Gear Tiers (Equipping a_t1..a_t4 visibly changes your LPC paper-doll armor layer!)
export const GEAR_DB = {
  w_t1: { id: 'w_t1', name: { pt: 'Espada de Sucata T1',    en: 'Scrap Blade T1' },      tier: 1, slot: 'weapon', reqLv: 1,  atk: 8,  def: 1,  price: 90,   tint: '#e89848' },
  w_t2: { id: 'w_t2', name: { pt: 'Sabre de Cobre T2',      en: 'Copper Sabre T2' },     tier: 2, slot: 'weapon', reqLv: 6,  atk: 19, def: 3,  price: 380,  tint: '#4cd4c0' },
  w_t3: { id: 'w_t3', name: { pt: 'Alabarda de Forja T3',   en: 'Forge Halberd T3' },    tier: 3, slot: 'weapon', reqLv: 11, atk: 36, def: 6,  price: 1150, tint: '#b574f2' },
  w_t4: { id: 'w_t4', name: { pt: 'Lamina do Casco T4',     en: 'Hullbreaker T4' },      tier: 4, slot: 'weapon', reqLv: 16, atk: 62, def: 11, price: 3200, tint: '#f0cf65' },

  a_t1: { id: 'a_t1', name: { pt: 'Couraca de Couro T1',    en: 'Scout Leather T1' },    tier: 1, slot: 'armor',  reqLv: 1,  atk: 0,  def: 6,  hp: 35,  price: 100 },
  a_t2: { id: 'a_t2', name: { pt: 'Cota de Malha T2',       en: 'Iron Chainmail T2' },   tier: 2, slot: 'armor',  reqLv: 6,  atk: 3,  def: 15, hp: 110, price: 420 },
  a_t3: { id: 'a_t3', name: { pt: 'Armadura da Caldeira T3',en: 'Boiler Legion T3' },    tier: 3, slot: 'armor',  reqLv: 11, atk: 8,  def: 28, hp: 240, price: 1300 },
  a_t4: { id: 'a_t4', name: { pt: 'Placa da Queda T4',      en: 'Fallen Plate T4' },     tier: 4, slot: 'armor',  reqLv: 16, atk: 16, def: 46, hp: 460, price: 3600 },

  c_t1: { id: 'c_t1', name: { pt: 'Valvula Simples T1',     en: 'Iron Valve T1' },       tier: 1, slot: 'core',   reqLv: 2,  atk: 2,  def: 2,  mp: 20,  cap: 2, price: 140 },
  c_t2: { id: 'c_t2', name: { pt: 'Condutor de Icor T2',    en: 'Ichor Conduit T2' },    tier: 2, slot: 'core',   reqLv: 6,  atk: 6,  def: 5,  mp: 55,  cap: 4, price: 480 },
  c_t3: { id: 'c_t3', name: { pt: 'Turbina Runica T3',      en: 'Runic Turbine T3' },    tier: 3, slot: 'core',   reqLv: 11, atk: 13, def: 10, mp: 110, cap: 6, price: 1450 },
  c_t4: { id: 'c_t4', name: { pt: 'Coracao de Reator T4',   en: 'Reactor Heart T4' },    tier: 4, slot: 'core',   reqLv: 16, atk: 24, def: 18, mp: 190, cap: 8, price: 3900 },

  r_t1: { id: 'r_t1', name: { pt: 'Selo de Escoria T1',     en: 'Slag Charm T1' },       tier: 1, slot: 'relic',  reqLv: 3,  atk: 4,  def: 3,  hp: 20,  price: 150 },
  r_t2: { id: 'r_t2', name: { pt: 'Medalhao do Circulo T2', en: 'Circle Medallion T2' }, tier: 2, slot: 'relic',  reqLv: 7,  atk: 10, def: 7,  hp: 60,  price: 520 },
  r_t3: { id: 'r_t3', name: { pt: 'Reliquia de Latao T3',   en: 'Brass Relic T3' },      tier: 3, slot: 'relic',  reqLv: 12, atk: 20, def: 14, hp: 140, price: 1550 },
  r_t4: { id: 'r_t4', name: { pt: 'Estilhaco Orbital T4',   en: 'Orbital Shard T4' },    tier: 4, slot: 'relic',  reqLv: 17, atk: 35, def: 24, hp: 280, price: 4200 }
};

export function gearStats(itemObj) {
  if (!itemObj) return { atk: 0, def: 0, hp: 0, mp: 0, cap: 0 };
  const base = GEAR_DB[itemObj.id];
  if (!base) return { atk: 0, def: 0, hp: 0, mp: 0, cap: 0 };
  const plus = itemObj.plus || 0;
  const mult = 1 + plus * 0.16;
  return {
    atk: Math.round((base.atk || 0) * mult),
    def: Math.round((base.def || 0) * mult),
    hp: Math.round((base.hp || 0) * mult),
    mp: Math.round((base.mp || 0) * mult),
    cap: base.cap || 0
  };
}

// Enemy Roster Lv 1 -> Lv 19 (11 standardized 4-direction human-pixeled monster sheets!)
export const MOB_TYPES = {
  dummy:       { id: 'dummy',       sprite: 'dummy',      cell: 64, drawSz: 52, name: { pt: 'Boneco de Treino',   en: 'Training Dummy' },   lv: 1,  hp: 9999, atk: 0,   def: 1,  xp: 0,    cr: [0,0],     fr: [0,0], nc: 0,    spd: 0,   aggro: 0,   ranged: false, acc: '#4cd4c0', sz: 14, isDummy: true, drops: [] },
  slime:       { id: 'slime',       sprite: 'slime',      cell: 64, drawSz: 52, name: { pt: 'Lesma de Oleo',      en: 'Oil Slime' },        lv: 1,  hp: 58,   atk: 7,   def: 1,  xp: 30,   cr: [9,16],    fr: [1,2], nc: 0,    spd: 1.7, aggro: 3.6, ranged: false, acc: '#4cd4c0', sz: 13, drops: ['w_t1', 'a_t1'] },
  drone:       { id: 'drone',       sprite: 'probe',      cell: 64, drawSz: 48, name: { pt: 'Sonda Avariada',     en: 'Broken Probe' },     lv: 2,  hp: 92,   atk: 11,  def: 3,  xp: 52,   cr: [15,25],   fr: [1,2], nc: 0,    spd: 2.1, aggro: 4.5, ranged: true,  acc: '#4cd4c0', sz: 13, drops: ['a_t1', 'c_t1'] },
  drone_alpha: { id: 'drone_alpha', sprite: 'spider',     cell: 64, drawSz: 58, name: { pt: 'Vigia Enferrujado',  en: 'Rusted Watcher' },   lv: 3,  hp: 155,  atk: 16,  def: 5,  xp: 115,  cr: [32,48],   fr: [3,4], nc: 0.35, spd: 2.2, aggro: 4.8, ranged: false, acc: '#f08e35', sz: 16, isMini: true, drops: ['c_t1', 'r_t1'] },
  stalker:     { id: 'stalker',     sprite: 'hound',      cell: 72, drawSz: 58, name: { pt: 'Cao de Fenda',       en: 'Rift Hound' },       lv: 4,  hp: 190,  atk: 21,  def: 6,  xp: 140,  cr: [30,50],   fr: [2,3], nc: 0.1,  spd: 2.7, aggro: 5.0, ranged: false, acc: '#4cd4c0', sz: 15, drops: ['r_t1', 'w_t1'] },
  boss_lv5:    { id: 'boss_lv5',    sprite: 'boar_boss',  cell: 80, drawSz: 74, name: { pt: 'FERA DA FORNALHA',   en: 'FURNACE BEAST' },    lv: 5,  hp: 460,  atk: 30,  def: 10, xp: 420,  cr: [110,160], fr: [5,8], nc: 1.0,  spd: 2.5, aggro: 6.2, ranged: false, acc: '#f08e35', sz: 20, isBoss: true, drops: ['w_t2', 'c_t1'] },

  wolf:        { id: 'wolf',        sprite: 'hound',      cell: 72, drawSz: 62, name: { pt: 'Cao de Fio',         en: 'Coil Hound' },       lv: 6,  hp: 310,  atk: 34,  def: 11, xp: 260,  cr: [48,76],   fr: [2,4], nc: 0.12, spd: 2.8, aggro: 5.2, ranged: false, acc: '#4cd4c0', sz: 15, drops: ['w_t2', 'a_t2'] },
  sentinel:    { id: 'sentinel',    sprite: 'hollow',     cell: 64, drawSz: 58, name: { pt: 'Soldado Oco',        en: 'Hollow Soldier' },   lv: 8,  hp: 490,  atk: 48,  def: 17, xp: 440,  cr: [72,115],  fr: [3,5], nc: 0.18, spd: 2.0, aggro: 5.4, ranged: false, acc: '#4cd4c0', sz: 15, drops: ['a_t2', 'c_t2', 'r_t2'] },
  technomage:  { id: 'technomage',  sprite: 'wraith',     cell: 80, drawSz: 62, name: { pt: 'Acolito da Fuga',    en: 'Leak Acolyte' },     lv: 9,  hp: 590,  atk: 58,  def: 19, xp: 580,  cr: [90,140],  fr: [4,6], nc: 0.22, spd: 2.2, aggro: 5.6, ranged: true,  acc: '#b574f2', sz: 16, drops: ['c_t2', 'r_t2'] },
  boss_lv10:   { id: 'boss_lv10',   sprite: 'golem',      cell: 96, drawSz: 82, name: { pt: 'CAPATAZ DA CALDEIRA',en: 'BOILER FOREMAN' },   lv: 10, hp: 1480, atk: 74,  def: 26, xp: 1850, cr: [290,420], fr: [10,15],nc: 1.0, spd: 1.8, aggro: 6.8, ranged: true,  acc: '#f08e35', sz: 22, isBoss: true, drops: ['w_t3', 'a_t2', 'c_t2'] },

  automaton:   { id: 'automaton',   sprite: 'spider',     cell: 64, drawSz: 62, name: { pt: 'Automato de Escoria',en: 'Slag Automaton' },   lv: 12, hp: 960,  atk: 86,  def: 31, xp: 1150, cr: [150,230], fr: [5,8], nc: 0.25, spd: 2.1, aggro: 5.5, ranged: true,  acc: '#4cd4c0', sz: 16, drops: ['w_t3', 'a_t3'] },
  golem:       { id: 'golem',       sprite: 'golem',      cell: 96, drawSz: 72, name: { pt: 'Golem de Cobre',     en: 'Copper Golem' },     lv: 13, hp: 1280, atk: 102, def: 38, xp: 1550, cr: [195,290], fr: [6,10],nc: 0.3,  spd: 1.6, aggro: 5.2, ranged: false, acc: '#f08e35', sz: 19, drops: ['a_t3', 'c_t3', 'r_t3'] },
  boss_lv15:   { id: 'boss_lv15',   sprite: 'golem_dark', cell: 96, drawSz: 88, name: { pt: 'GUARDIAO DO EIXO',   en: 'AXLE WARDEN' },      lv: 15, hp: 3200, atk: 132, def: 46, xp: 4900, cr: [620,880], fr: [16,24],nc: 1.0, spd: 2.0, aggro: 7.0, ranged: true,  acc: '#ff662e', sz: 24, isBoss: true, drops: ['w_t4', 'a_t3', 'c_t3'] },

  wraith:      { id: 'wraith',      sprite: 'wraith',     cell: 80, drawSz: 68, name: { pt: 'Espectro de Chumbo', en: 'Lead Wraith' },      lv: 16, hp: 1950, atk: 148, def: 48, xp: 2900, cr: [310,460], fr: [8,13],nc: 0.35, spd: 2.7, aggro: 6.0, ranged: true,  acc: '#b574f2', sz: 17, drops: ['w_t4', 'a_t4', 'c_t4'] },
  guard:       { id: 'guard',       sprite: 'hollow',     cell: 64, drawSz: 66, name: { pt: 'Cavaleiro da Queda', en: 'Knight of the Fall' },lv: 18, hp: 2750, atk: 185, def: 62, xp: 4600, cr: [440,650], fr: [11,16],nc: 0.45, spd: 2.4, aggro: 6.2, ranged: true,  acc: '#f0cf65', sz: 18, drops: ['a_t4', 'c_t4', 'r_t4'] },
  boss_lv19:   { id: 'boss_lv19',   sprite: 'heart_boss', cell: 96, drawSz: 96, name: { pt: 'O CORACAO FENDIDO',  en: 'THE FRACTURED HEART' },lv: 19, hp: 7200, atk: 230, def: 74, xp: 15000, cr: [1500,2200], fr: [28,40], nc: 1.0, spd: 2.2, aggro: 7.8, ranged: true, acc: '#4cd4c0', sz: 26, isBoss: true, drops: ['w_t4', 'a_t4', 'c_t4', 'r_t4'] }
};

export const TUTORIAL_STEPS = [
  { id: 0, title: { pt: 'Fale com Tome', en: 'Speak to Tome' },       desc: { pt: 'Aproxime-se do Sondador Tome no centro do Burgo.', en: 'Walk to Scout Tome in the center of Boiler Keep.' } },
  { id: 1, title: { pt: 'Treino de Lamina', en: 'Blade Calibration' },desc: { pt: 'Toque no Boneco de Treino ou no botao AUTO para atacar.', en: 'Tap the Training Dummy or the AUTO button to strike.' } },
  { id: 2, title: { pt: 'Mato das Vigas', en: 'Girder Woods' },       desc: { pt: 'Saia pelo portao Norte/Oeste e derrote 4 Lesmas de Oleo.', en: 'Exit the North/West gate and slay 4 Oil Slimes.' } },
  { id: 3, title: { pt: 'Arnes de Reliquia', en: 'Relic Harness' },   desc: { pt: 'Abra o ARNES (topo direito) e encaixe o Selo Ricochete.', en: 'Open HARNESS (top-right) and socket Ricochet Seal.' } },
  { id: 4, title: { pt: 'Batismo de Ferro', en: 'Iron Baptism' },     desc: { pt: 'Derrote o Vigia Enferrujado (Lv 3) ao Norte e cure na Irma Madalena.', en: 'Slay Rusted Watcher (Lv 3) North and heal at Sister Madalena.' } }
];

export const BOUNTIES_DB = [
  { id: 'b1', minLv: 1,  title: { pt: 'Caca T1: Mato das Vigas',      en: 'T1 Hunt: Girder Woods' },      desc: { pt: 'Derrote 8 Lesmas, Sondas ou Caes.',           en: 'Slay 8 Slimes, Probes, or Hounds.' },        targets: ['slime','drone','stalker'], req: 8,  xp: 280,   cr: 160,  fr: 5,  nc: 0 },
  { id: 'b2', minLv: 4,  title: { pt: 'Caca T1: Fera da Fornalha',    en: 'T1 Boss: Furnace Beast' },     desc: { pt: 'Derrote a Fera da Fornalha (Lv 5).',          en: 'Slay Boss Furnace Beast (Lv 5).' },          targets: ['boss_lv5'],                req: 1,  xp: 650,   cr: 320,  fr: 10, nc: 1 },
  { id: 'b3', minLv: 6,  title: { pt: 'Caca T2: Valas do Casco',      en: 'T2 Hunt: Hull Trenches' },     desc: { pt: 'Derrote 10 Caes, Soldados Ocos ou Acolitos.', en: 'Slay 10 Hounds, Hollows, or Acolytes.' },    targets: ['wolf','sentinel','technomage'], req: 10, xp: 2400, cr: 680, fr: 14, nc: 1 },
  { id: 'b4', minLv: 10, title: { pt: 'Caca T2: Capataz',             en: 'T2 Boss: Boiler Foreman' },    desc: { pt: 'Derrote o Capataz da Caldeira (Lv 10).',      en: 'Slay Boss Boiler Foreman (Lv 10).' },        targets: ['boss_lv10'],               req: 1,  xp: 4500,  cr: 1100, fr: 20, nc: 2 },
  { id: 'b5', minLv: 11, title: { pt: 'Caca T3: Cripta Turbinas',     en: 'T3 Hunt: Turbine Crypt' },     desc: { pt: 'Derrote 12 Automatos ou Golens de Cobre.',    en: 'Slay 12 Automatons or Copper Golems.' },     targets: ['automaton','golem'],       req: 12, xp: 9800,  cr: 1900, fr: 26, nc: 2 },
  { id: 'b6', minLv: 15, title: { pt: 'Caca T4: Fenda do Nucleo',     en: 'T4 Hunt: Core Rift' },         desc: { pt: 'Derrote 10 Espectros ou Cavaleiros.',         en: 'Slay 10 Lead Wraiths or Fallen Knights.' },  targets: ['wraith','guard'],          req: 10, xp: 24000, cr: 4200, fr: 38, nc: 4 },
  { id: 'b7', minLv: 17, title: { pt: 'Contrato Final: Lv 19',        en: 'Final Bounty: Lv 19 Boss' },   desc: { pt: 'Derrote O Coracao Fendido (Lv 19).',          en: 'Slay The Fractured Heart (Lv 19).' },        targets: ['boss_lv19'],               req: 1,  xp: 48000, cr: 9000, fr: 60, nc: 8 }
];

// Town NPCs rendered via the EXACT SAME LPC Paper-Doll engine for 100% visual unity!
export const NPCS = [
  { id: 'guide',   role: 'console', x: 16.5, y: 29.5, col: '#7ce0cf', name: { pt: 'Sondador Tome', en: 'Scout Tome' },      look: { body: 'male',   skin: 2, hairStyle: 'bedhead',   hairColor: 1, suitColor: 2 }, armorTier: 1, cape: true },
  { id: 'healer',  role: 'heal',    x: 13.5, y: 31.5, col: '#72e3a6', name: { pt: 'Irma Madalena', en: 'Sister Madalena' }, look: { body: 'female', skin: 0, hairStyle: 'bangslong', hairColor: 4, suitColor: 4 }, armorTier: 0, cape: true },
  { id: 'smith',   role: 'shop',    x: 19.5, y: 31.5, col: '#f0c66c', name: { pt: 'Mestre Bras',   en: 'Master Bras' },     look: { body: 'male',   skin: 2, hairStyle: 'buzzcut',   hairColor: 0, suitColor: 5 }, armorTier: 2, cape: false },
  { id: 'captain', role: 'bounty',  x: 16.5, y: 34.5, col: '#e8a27c', name: { pt: 'Capitao Vasco', en: 'Captain Vasco' },   look: { body: 'male',   skin: 1, hairStyle: 'bedhead',   hairColor: 4, suitColor: 0 }, armorTier: 4, cape: true }
];
