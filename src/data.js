// Complete Lv 1 -> Lv 19 Heavy Grind & Vertical Modular Progression Data (GDD-aligned)

export const SAVE_KEY = 'aetherion_voidfront_alpha_v1';
export const MAX_LEVEL = 19;

// Exact GDD XP Curve (index = level 1..19)
export const XP_TABLE = [
  0,
  120, 260, 480, 820, 1350,
  2150, 3300, 4900, 7100, 10200,
  14500, 20500, 28500, 39000, 53000,
  72000, 96000, 128000, 170000
];

// Vertical Socket Unlocks per GDD
export const ACTIVE_SLOT_LEVELS = [1, 6, 13];
export const PASSIVE_SOCKET_LEVELS = [2, 5, 10, 15, 18];

export function getUnlockedActiveSlots(lv) {
  return ACTIVE_SLOT_LEVELS.filter(req => lv >= req).length;
}
export function getUnlockedPassiveSockets(lv) {
  return PASSIVE_SOCKET_LEVELS.filter(req => lv >= req).length;
}
export function getBaseCap(lv) {
  return 6 + (lv - 1); // Lv 1 = 6 CAP -> Lv 19 = 24 CAP (+ Core bonus up to 32)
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

// Character Customization Palettes (Male & Female)
export const SKIN_TONES = [
  { id: 'fair',   base: '#f2ccb0', shade: '#d49f7d', hi: '#ffe2cc' },
  { id: 'warm',   base: '#e2ae84', shade: '#bd8358', hi: '#f7c9a3' },
  { id: 'tan',    base: '#c98c5e', shade: '#9e643a', hi: '#e0a97e' },
  { id: 'brown',  base: '#96613e', shade: '#6e4225', hi: '#b57b55' },
  { id: 'deep',   base: '#5c3b28', shade: '#3d2416', hi: '#7a523a' },
  { id: 'arcane', base: '#cbd7e8', shade: '#96a8c2', hi: '#e8f1ff' }
];
export const EYE_COLORS = ['#3ce0ff', '#38e08c', '#c77dff', '#ffbe3d', '#ff5268', '#e6f1ff'];
export const HAIR_STYLES = [
  { id: 'short', label: 'Tatico' },
  { id: 'spiky', label: 'Espetado' },
  { id: 'long', label: 'Longo' },
  { id: 'ponytail', label: 'Rabo Cavalo' },
  { id: 'bob', label: 'Lateral' },
  { id: 'shaved', label: 'Raspado' }
];
export const HAIR_COLORS = [
  { base: '#1a1d26', hi: '#3a4154' },
  { base: '#4a2e1d', hi: '#734b32' },
  { base: '#c99b44', hi: '#edd07b' },
  { base: '#9e3226', hi: '#cf5746' },
  { base: '#c5d1e0', hi: '#edf4fc' },
  { base: '#2187c7', hi: '#68c8ff' },
  { base: '#7636b8', hi: '#ba7dff' },
  { base: '#1f7a62', hi: '#52d1aa' }
];
export const SUIT_STYLES = [
  { id: 'explorer', label: 'Explorador' },
  { id: 'exo', label: 'Exo-Placa' },
  { id: 'arcane', label: 'Manto' }
];
export const SUIT_COLORS = [
  { base: '#28364a', shade: '#17202e', hi: '#445978' },
  { base: '#1d496e', shade: '#102b42', hi: '#3573a6' },
  { base: '#1d4f43', shade: '#102e27', hi: '#327d6b' },
  { base: '#452566', shade: '#28133d', hi: '#6f429e' },
  { base: '#692230', shade: '#3d111a', hi: '#9c3b4d' },
  { base: '#5e4c36', shade: '#382c1e', hi: '#8a7254' }
];
export const ENERGY_COLORS = ['#3ce0ff', '#3be08d', '#c77dff', '#ffc845', '#ff4d63', '#f0f7ff'];

// 3 Swappable Weapon Modes (No locked classes!)
export const WEAPONS = {
  melee:  { id: 'melee',  name: 'Lamina Plasma',  mastery: 'melee',  range: 1.7, atkCd: 0.72, color: '#3ce0ff' },
  ranged: { id: 'ranged', name: 'Rifle Fotonico', mastery: 'ranged', range: 5.2, atkCd: 0.78, color: '#3be08d' },
  arcane: { id: 'arcane', name: 'Cajado Runico',  mastery: 'arcane', range: 4.8, atkCd: 0.85, color: '#c77dff' }
};

// 6 Active Skill Modules (Mk.I -> Mk.V)
export const ACTIVE_MODULES = {
  sk_plasma: {
    id: 'sk_plasma', name: 'Onda Plasma', short: 'ONDA', kind: 'tech', cap: 2, mp: 16, cd: 4.4, reqLv: 1, price: 0,
    desc: mk => `Corte giratorio de plasma em area (${Math.round((1.7 + mk * 0.25) * 100)}% ATK).`
  },
  sk_triple: {
    id: 'sk_triple', name: 'Rajada Tripla', short: 'RAJADA', kind: 'tech', cap: 2, mp: 18, cd: 4.6, reqLv: 1, price: 0,
    desc: mk => `Dispara ${2 + Math.min(3, mk)} tiros fotonicos (${Math.round((1.35 + mk * 0.22) * 100)}% ATK).`
  },
  sk_nova: {
    id: 'sk_nova', name: 'Nova do Vazio', short: 'NOVA', kind: 'arc', cap: 3, mp: 22, cd: 5.0, reqLv: 1, price: 0,
    desc: mk => `Explosao arcana em area no alvo (${Math.round((1.85 + mk * 0.28) * 100)}% ATK).`
  },
  sk_blink: {
    id: 'sk_blink', name: 'Blink Quantico', short: 'BLINK', kind: 'arc', cap: 2, mp: 14, cd: 4.0, reqLv: 7, price: 240,
    desc: mk => `Teleporte curto para o alvo/direcao + explosao (${Math.round((1.3 + mk * 0.25) * 100)}% ATK).`
  },
  sk_pulse: {
    id: 'sk_pulse', name: 'Pulso Bio-Nano', short: 'CURA', kind: 'tech', cap: 2, mp: 20, cd: 6.5, reqLv: 7, price: 280,
    desc: mk => `Restaura ${45 + mk * 22} HP e ativa escudo cinetico (+16 DEF por 4.5s).`
  },
  sk_turret: {
    id: 'sk_turret', name: 'Torreta Drone', short: 'DRONE', kind: 'tech', cap: 3, mp: 26, cd: 9.0, reqLv: 12, price: 580,
    desc: mk => `Invoca drone autonomo por ${8 + mk * 2}s que dispara nos inimigos proximos.`
  }
};

// 8 Passive Chips (Tech) & Runes (Arcane)
export const PASSIVE_MODULES = {
  p_ricochet: {
    id: 'p_ricochet', name: 'Chip Ricochete', kind: 'tech', cap: 2, reqLv: 2, price: 0,
    desc: mk => `Ataques saltam para 1 inimigo proximo (${35 + mk * 12}% dano).`
  },
  p_vamp: {
    id: 'p_vamp', name: 'Runa Sanguessuga', kind: 'arc', cap: 2, reqLv: 2, price: 0,
    desc: mk => `Converte ${8 + mk * 3}% do dano causado em cura de HP.`
  },
  p_cryo: {
    id: 'p_cryo', name: 'Nucleo Criogenico', kind: 'tech', cap: 2, reqLv: 4, price: 180,
    desc: mk => `Aplica gelo (-${30 + mk * 6}% velocidade) e +${5 + mk * 4} ATK.`
  },
  p_siphon: {
    id: 'p_siphon', name: 'Sifao do Vazio', kind: 'arc', cap: 2, reqLv: 5, price: 220,
    desc: mk => `Recupera +${6 + mk * 3} MP por abate e +${10 + mk * 5}% XP ganho.`
  },
  p_thorns: {
    id: 'p_thorns', name: 'Placa Reativa', kind: 'tech', cap: 2, reqLv: 6, price: 260,
    desc: mk => `Ao sofrer dano, liberta choque (${18 + mk * 11} dano) em area.`
  },
  p_crit: {
    id: 'p_crit', name: 'Condensador Critico', kind: 'tech', cap: 3, reqLv: 8, price: 380,
    desc: mk => `+${16 + mk * 5}% Critico e +25% dano critico (gasta 2 MP/golpe).`
  },
  p_echo: {
    id: 'p_echo', name: 'Glifo Eco Arcano', kind: 'arc', cap: 3, reqLv: 9, price: 420,
    desc: mk => `-${12 + mk * 4}% cooldown em skills e +${14 + mk * 6}% dano de skills.`
  },
  p_overload: {
    id: 'p_overload', name: 'Nucleo Relampago', kind: 'arc', cap: 3, reqLv: 12, price: 650,
    desc: mk => `A cada 4 golpes, dispara raio arcano extra (+${55 + mk * 18}% ATK).`
  }
};

// 4 Vertical Gear Tiers (T1 Sucata -> T2 Cristal -> T3 Arcano-Tech -> T4 Fenda)
export const GEAR_DB = {
  // Weapons
  w_t1: { id: 'w_t1', name: 'Lamina Sucata T1',   tier: 1, slot: 'weapon', reqLv: 1,  atk: 8,  def: 1, price: 90,   tint: '#6bd4ff' },
  w_t2: { id: 'w_t2', name: 'Sabre Cristal T2',   tier: 2, slot: 'weapon', reqLv: 6,  atk: 19, def: 3, price: 380,  tint: '#3be08d' },
  w_t3: { id: 'w_t3', name: 'Foice Arcano-Tech T3',tier: 3, slot: 'weapon', reqLv: 11, atk: 36, def: 6, price: 1150, tint: '#c77dff' },
  w_t4: { id: 'w_t4', name: 'Lamina da Fenda T4', tier: 4, slot: 'weapon', reqLv: 16, atk: 62, def: 11,price: 3200, tint: '#ffc845' },
  // Armor
  a_t1: { id: 'a_t1', name: 'Colete Sucata T1',   tier: 1, slot: 'armor',  reqLv: 1,  atk: 0,  def: 6,  hp: 35,  price: 100 },
  a_t2: { id: 'a_t2', name: 'Placa Cristal T2',   tier: 2, slot: 'armor',  reqLv: 6,  atk: 3,  def: 15, hp: 110, price: 420 },
  a_t3: { id: 'a_t3', name: 'Exoesqueleto T3',    tier: 3, slot: 'armor',  reqLv: 11, atk: 8,  def: 28, hp: 240, price: 1300 },
  a_t4: { id: 'a_t4', name: 'Egide da Fenda T4',  tier: 4, slot: 'armor',  reqLv: 16, atk: 16, def: 46, hp: 460, price: 3600 },
  // Chassis Cores (Grant +CAP & +MP!)
  c_t1: { id: 'c_t1', name: 'Nucleo Basico T1',   tier: 1, slot: 'core',   reqLv: 2,  atk: 2,  def: 2,  mp: 20,  cap: 2, price: 140 },
  c_t2: { id: 'c_t2', name: 'Nucleo Cristal T2',  tier: 2, slot: 'core',   reqLv: 6,  atk: 6,  def: 5,  mp: 55,  cap: 4, price: 480 },
  c_t3: { id: 'c_t3', name: 'Orbe Arcano T3',     tier: 3, slot: 'core',   reqLv: 11, atk: 13, def: 10, mp: 110, cap: 6, price: 1450 },
  c_t4: { id: 'c_t4', name: 'Coracao do Vazio T4',tier: 4, slot: 'core',   reqLv: 16, atk: 24, def: 18, mp: 190, cap: 8, price: 3900 },
  // Relics
  r_t1: { id: 'r_t1', name: 'Amuleto Sucata T1',  tier: 1, slot: 'relic',  reqLv: 3,  atk: 4,  def: 3,  hp: 20,  price: 150 },
  r_t2: { id: 'r_t2', name: 'Selo de Aether T2',  tier: 2, slot: 'relic',  reqLv: 7,  atk: 10, def: 7,  hp: 60,  price: 520 },
  r_t3: { id: 'r_t3', name: 'Reliquia Runica T3', tier: 3, slot: 'relic',  reqLv: 12, atk: 20, def: 14, hp: 140, price: 1550 },
  r_t4: { id: 'r_t4', name: 'Fragmento Arconte T4',tier: 4, slot: 'relic', reqLv: 17, atk: 35, def: 24, hp: 280, price: 4200 }
};

export function gearStats(itemObj) {
  if (!itemObj) return { atk: 0, def: 0, hp: 0, mp: 0, cap: 0 };
  const base = GEAR_DB[itemObj.id];
  if (!base) return { atk: 0, def: 0, hp: 0, mp: 0, cap: 0 };
  const plus = itemObj.plus || 0;
  const mult = 1 + plus * 0.16; // +0 to +5 vertical scaling
  return {
    atk: Math.round((base.atk || 0) * mult),
    def: Math.round((base.def || 0) * mult),
    hp: Math.round((base.hp || 0) * mult),
    mp: Math.round((base.mp || 0) * mult),
    cap: base.cap || 0
  };
}

// Enemy Roster Lv 1 -> Lv 19 (with Mini-Boss Lv 5, Zone Bosses Lv 10 & Lv 15, World Boss Lv 19)
export const MOB_TYPES = {
  dummy:       { id: 'dummy',       name: 'Dummy Calibracao',  lv: 1,  hp: 9999, atk: 0,   def: 1,  xp: 0,    cr: [0,0],     fr: [0,0], nc: 0,   spd: 0,   aggro: 0,   ranged: false, col: '#6f859e', acc: '#3ce0ff', sz: 14, isDummy: true, drops: [] },
  slime:       { id: 'slime',       name: 'Slime Quantico',    lv: 1,  hp: 58,   atk: 7,   def: 1,  xp: 30,   cr: [9,16],    fr: [1,2], nc: 0,   spd: 1.7, aggro: 3.6, ranged: false, col: '#22c2d6', acc: '#9ef5ff', sz: 12, drops: ['w_t1', 'a_t1'] },
  drone:       { id: 'drone',       name: 'Drone Corrompido',  lv: 2,  hp: 92,   atk: 11,  def: 3,  xp: 52,   cr: [15,25],   fr: [1,2], nc: 0,   spd: 2.1, aggro: 4.5, ranged: true,  col: '#d97a29', acc: '#ff5268', sz: 13, drops: ['a_t1', 'c_t1'] },
  drone_alpha: { id: 'drone_alpha', name: 'Drone Alfa',        lv: 3,  hp: 155,  atk: 16,  def: 5,  xp: 115,  cr: [32,48],   fr: [3,4], nc: 0.35,spd: 2.2, aggro: 4.8, ranged: true,  col: '#f05a35', acc: '#ffd46b', sz: 15, isMini: true, drops: ['c_t1', 'r_t1'] },
  stalker:     { id: 'stalker',     name: 'Rastreador Aether', lv: 4,  hp: 190,  atk: 21,  def: 6,  xp: 140,  cr: [30,50],   fr: [2,3], nc: 0.1, spd: 2.7, aggro: 5.0, ranged: false, col: '#318ce0', acc: '#9ce6ff', sz: 14, drops: ['r_t1', 'w_t1'] },
  boss_lv5:    { id: 'boss_lv5',    name: 'ALFA-AETHER',       lv: 5,  hp: 460,  atk: 30,  def: 10, xp: 420,  cr: [110,160], fr: [5,8], nc: 1.0, spd: 2.5, aggro: 6.2, ranged: false, col: '#1c7cd6', acc: '#ffd46b', sz: 19, isBoss: true, drops: ['w_t2', 'c_t1'] },

  wolf:        { id: 'wolf',        name: 'Lobo-Aether',       lv: 6,  hp: 310,  atk: 34,  def: 11, xp: 260,  cr: [48,76],   fr: [2,4], nc: 0.12,spd: 2.8, aggro: 5.2, ranged: false, col: '#2d6ea8', acc: '#70e2ff', sz: 14, drops: ['w_t2', 'a_t2'] },
  sentinel:    { id: 'sentinel',    name: 'Sentinela Runica',  lv: 8,  hp: 490,  atk: 48,  def: 17, xp: 440,  cr: [72,115],  fr: [3,5], nc: 0.18,spd: 2.0, aggro: 5.4, ranged: true,  col: '#c48f25', acc: '#5ce3ff', sz: 15, drops: ['a_t2', 'c_t2', 'r_t2'] },
  technomage:  { id: 'technomage',  name: 'Tecnomago',         lv: 9,  hp: 590,  atk: 58,  def: 19, xp: 580,  cr: [90,140],  fr: [4,6], nc: 0.22,spd: 2.2, aggro: 5.6, ranged: true,  col: '#883cc9', acc: '#e2b5ff', sz: 15, drops: ['c_t2', 'r_t2'] },
  boss_lv10:   { id: 'boss_lv10',   name: 'COLOSSO RUNICO',    lv: 10, hp: 1480, atk: 74,  def: 26, xp: 1850, cr: [290,420], fr: [10,15],nc: 1.0, spd: 1.8, aggro: 6.8, ranged: true,  col: '#a8781d', acc: '#ffea80', sz: 22, isBoss: true, drops: ['w_t3', 'a_t2', 'c_t2'] },

  automaton:   { id: 'automaton',   name: 'Automato Plasma',   lv: 12, hp: 960,  atk: 86,  def: 31, xp: 1150, cr: [150,230], fr: [5,8], nc: 0.25,spd: 2.1, aggro: 5.5, ranged: true,  col: '#4a6485', acc: '#46d4ff', sz: 16, drops: ['w_t3', 'a_t3'] },
  golem:       { id: 'golem',       name: 'Golem Obsidiana',   lv: 13, hp: 1280, atk: 102, def: 38, xp: 1550, cr: [195,290], fr: [6,10],nc: 0.3, spd: 1.6, aggro: 5.2, ranged: false, col: '#4a5263', acc: '#ff8a36', sz: 18, drops: ['a_t3', 'c_t3', 'r_t3'] },
  boss_lv15:   { id: 'boss_lv15',   name: 'EXECUTOR OBSIDIANA',lv: 15, hp: 3200, atk: 132, def: 46, xp: 4900, cr: [620,880], fr: [16,24],nc: 1.0, spd: 2.0, aggro: 7.0, ranged: true,  col: '#2d3342', acc: '#ff662e', sz: 24, isBoss: true, drops: ['w_t4', 'a_t3', 'c_t3'] },

  wraith:      { id: 'wraith',      name: 'Espectro do Vazio', lv: 16, hp: 1950, atk: 148, def: 48, xp: 2900, cr: [310,460], fr: [8,13],nc: 0.35,spd: 2.7, aggro: 6.0, ranged: true,  col: '#7d24b8', acc: '#f09cff', sz: 16, drops: ['w_t4', 'a_t4', 'c_t4'] },
  guard:       { id: 'guard',       name: 'Guarda do Arconte', lv: 18, hp: 2750, atk: 185, def: 62, xp: 4600, cr: [440,650], fr: [11,16],nc: 0.45,spd: 2.4, aggro: 6.2, ranged: true,  col: '#4a1873', acc: '#ffc845', sz: 18, drops: ['a_t4', 'c_t4', 'r_t4'] },
  boss_lv19:   { id: 'boss_lv19',   name: 'ARCONTE DO VAZIO',  lv: 19, hp: 7200, atk: 230, def: 74, xp: 15000,cr: [1500,2200],fr:[28,40],nc: 1.0, spd: 2.2, aggro: 7.8, ranged: true,  col: '#59158a', acc: '#ffe073', sz: 26, isBoss: true, drops: ['w_t4', 'a_t4', 'c_t4', 'r_t4'] }
};

export const TUTORIAL_STEPS = [
  { id: 0, title: 'Despertar',      desc: 'Usa o joystick ou toca no chao para chegar a Consola do Posto (centro).' },
  { id: 1, title: 'Calibracao',     desc: 'Toca no Dummy de Treino ou no botao ATK para ativar o Auto-Attack.' },
  { id: 2, title: 'Primeira Caca',  desc: 'Sai pelo portao Norte/Oeste e derrota 4 Slimes Quanticos.' },
  { id: 3, title: 'Exo-Chassi',     desc: 'Abre CHASSI no topo direito e encaixa o teu 1.o Chip (ou Runa).' },
  { id: 4, title: 'Batismo',        desc: 'Derrota o Drone Alfa (Lv 3) na Clareira Norte e cura na Lyra.' }
];

export const BOUNTIES_DB = [
  { id: 'b1', minLv: 1,  title: 'Contrato T1: Clareira',        desc: 'Derrota 8 Slimes ou Drones.',          targets: ['slime','drone','stalker'], req: 8,  xp: 280,   cr: 160,  fr: 5,  nc: 0 },
  { id: 'b2', minLv: 4,  title: 'Contrato T1: Alfa-Aether',     desc: 'Derrota o Mini-Boss Alfa-Aether (Lv 5).',targets: ['boss_lv5'],             req: 1,  xp: 650,   cr: 320,  fr: 10, nc: 1 },
  { id: 'b3', minLv: 6,  title: 'Contrato T2: Ruinas Externas', desc: 'Derrota 10 Lobos, Sentinelas ou Tecnomagos.', targets: ['wolf','sentinel','technomage'], req: 10, xp: 2400, cr: 680, fr: 14, nc: 1 },
  { id: 'b4', minLv: 10, title: 'Contrato T2: Colosso Runico',  desc: 'Derrota o Boss Colosso Runico (Lv 10).',targets: ['boss_lv10'],            req: 1,  xp: 4500,  cr: 1100, fr: 20, nc: 2 },
  { id: 'b5', minLv: 11, title: 'Contrato T3: Ruinas Profundas',desc: 'Derrota 12 Automatos ou Golems.',       targets: ['automaton','golem'],     req: 12, xp: 9800,  cr: 1900, fr: 26, nc: 2 },
  { id: 'b6', minLv: 15, title: 'Contrato T4: Fenda do Vazio',  desc: 'Derrota 10 Espectros ou Guardas.',      targets: ['wraith','guard'],        req: 10, xp: 24000, cr: 4200, fr: 38, nc: 4 },
  { id: 'b7', minLv: 17, title: 'Contrato Final: Arconte Lv 19',desc: 'Derrota o Arconte do Vazio (Lv 19).',   targets: ['boss_lv19'],            req: 1,  xp: 48000, cr: 9000, fr: 60, nc: 8 }
];

export const NPCS = [
  { id: 'console', name: 'Consola Aether', role: 'console', x: 16.5, y: 29.5, col: '#46c8f0' },
  { id: 'lyra',    name: 'Lyra [Cura]',    role: 'heal',    x: 13.5, y: 31.5, col: '#38e08c' },
  { id: 'vex',     name: 'Vex [Loja/Forja]',role: 'shop',   x: 19.5, y: 31.5, col: '#ffd46b' },
  { id: 'kael',    name: 'Kael [Contratos]',role: 'bounty', x: 16.5, y: 34.5, col: '#b794f4' }
];
