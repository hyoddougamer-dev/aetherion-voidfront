// Valkor Online 3D — Sci-Fi + Fantasy Data (Lv 1 -> Lv 20, 4 Classes, 4 Sectors, Modular Gear)

export const MAX_LEVEL = 20;

export function xpForLevel(lv) {
  // Heavy Tibia/Rucoy vertical grind curve (snappy early levels, weighty Lv 10 -> 20)
  return Math.floor(85 * Math.pow(lv, 1.72));
}

export const OUTFITS = {
  male: [
    { id: 'spacesuit', file: 'modular_men_Spacesuit.glb', name: { pt: 'Exo-Orbital', en: 'Exo-Spacesuit' } },
    { id: 'swat',      file: 'modular_men_Swat.glb',      name: { pt: 'Tatico SWAT', en: 'Tactical Exo' } },
    { id: 'punk',      file: 'modular_men_Punk.glb',      name: { pt: 'Andarilho Neon', en: 'Neon Drifter' } },
  ],
  female: [
    { id: 'scifi',   file: 'modular_women_SciFi.glb',   name: { pt: 'Ciber-Agente', en: 'Cyber-Agent' } },
    { id: 'witch',   file: 'modular_women_Witch.glb',   name: { pt: 'Arcanista Vazio', en: 'Void Arcanist' } },
    { id: 'soldier', file: 'modular_women_Soldier.glb', name: { pt: 'Vanguarda Aco', en: 'Steel Vanguard' } },
  ],
};

export const ARMOR_TINTS = [
  { id: 'default', hex: '#ffffff', name: { pt: 'Original', en: 'Original' } },
  { id: 'slate',   hex: '#92adc8', name: { pt: 'Titanio', en: 'Titanium' } },
  { id: 'crimson', hex: '#d87878', name: { pt: 'Carmesim', en: 'Crimson' } },
  { id: 'cyan',    hex: '#78d8e8', name: { pt: 'Ciano', en: 'Cyan' } },
  { id: 'violet',  hex: '#b88cf0', name: { pt: 'Vazio', en: 'Void' } },
  { id: 'emerald', hex: '#7ce0b4', name: { pt: 'Esmeralda', en: 'Emerald' } },
  { id: 'gold',    hex: '#e8c474', name: { pt: 'Ouro Solar', en: 'Solar Gold' } },
  { id: 'obsidian',hex: '#6a7284', name: { pt: 'Obsidiana', en: 'Obsidian' } },
];

export const ENERGY_COLORS = [
  { id: 'ember',   hex: '#ff8a30' },
  { id: 'cyan',    hex: '#22eeff' },
  { id: 'violet',  hex: '#b868ff' },
  { id: 'emerald', hex: '#38f0b8' },
  { id: 'crimson', hex: '#ff3c5c' },
  { id: 'gold',    hex: '#ffd254' },
];

export const CLASSES = {
  vanguard: {
    id: 'vanguard',
    name: { pt: 'EXO-VANGUARDA', en: 'EXO-VANGUARD' },
    short: { pt: 'VANGUARDA', en: 'VANGUARD' },
    role: { pt: 'Paladino Orbital · Tank / Melee Plasma', en: 'Orbital Paladin · Tank / Plasma Melee' },
    accent: '#ff8a30',
    defaultOutfit: { male: 'spacesuit', female: 'soldier' },
    weapon: 'claymore',
    offhand: 'shield',
    range: 3.1,
    atkCd: 0.85,
    animIdle: 'Idle_Sword',
    animAtk: 'Sword_Slash',
    base: { hp: 170, mp: 75, atk: 18, def: 11, crit: 0.12, spd: 6.2 },
    perLv: { hp: 28, mp: 9, atk: 4.5, def: 2.6 },
    specs: [
      { id: 'bastion', name: { pt: 'Bastiao', en: 'Bastion' }, desc: { pt: '+25% DEF, +15% HP Max e escudo mais forte', en: '+25% DEF, +15% Max HP and stronger shield' } },
      { id: 'executioner', name: { pt: 'Carrasco', en: 'Executioner' }, desc: { pt: '+22% ATK, +10% Critico e golpes queimam', en: '+22% ATK, +10% Crit and strikes burn' } },
    ],
    skills: [
      { id: 'v_slash',  unlockLv: 1,  cd: 3.5, mp: 14, icon: 'sk_plasma.png', name: { pt: 'CORTE', en: 'CLEAVE' }, mult: 1.9, aoe: 3.6, color: '#ff8a30' },
      { id: 'v_aegis',  unlockLv: 6,  cd: 9.0, mp: 22, icon: 'sk_pulse.png',  name: { pt: 'EGIDE', en: 'AEGIS' },  shield: 0.42, dur: 5.5, color: '#22eeff' },
      { id: 'v_leap',   unlockLv: 12, cd: 7.5, mp: 24, icon: 'sk_turret.png', name: { pt: 'SALTO', en: 'SLAM' },   mult: 2.5, aoe: 4.8, stun: 1.4, color: '#ff6430' },
      { id: 'v_ult',    unlockLv: 18, cd: 16,  mp: 40, icon: 'sk_nova.png',   name: { pt: 'ULT',   en: 'ULT' },    mult: 4.1, aoe: 6.5, shield: 0.5, dur: 5, color: '#ffd254', isUlt: true },
    ],
  },
  hunter: {
    id: 'hunter',
    name: { pt: 'CACADOR NEON', en: 'NEON HUNTER' },
    short: { pt: 'CACADOR', en: 'HUNTER' },
    role: { pt: 'Sniper Cibernetico · Ranged / Critico', en: 'Cyber Sniper · Ranged / Crit' },
    accent: '#22eeff',
    defaultOutfit: { male: 'punk', female: 'scifi' },
    weapon: 'rifle',
    offhand: null,
    range: 7.6,
    atkCd: 0.72,
    animIdle: 'Idle_Gun_Pointing',
    animAtk: 'Gun_Shoot',
    base: { hp: 132, mp: 90, atk: 20, def: 7, crit: 0.22, spd: 6.9 },
    perLv: { hp: 20, mp: 11, atk: 5.2, def: 1.6 },
    specs: [
      { id: 'marksman', name: { pt: 'Atirador', en: 'Marksman' }, desc: { pt: '+18% Critico, +20% Alcance e dano perfurante', en: '+18% Crit, +20% Range and piercing rounds' } },
      { id: 'phantom',  name: { pt: 'Fantasma', en: 'Phantom' },  desc: { pt: '+18% Velocidade e tiros abrandam inimigos', en: '+18% Move Speed and shots slow targets' } },
    ],
    skills: [
      { id: 'h_burst', unlockLv: 1,  cd: 3.2, mp: 15, icon: 'sk_plasma.png', name: { pt: 'RAJADA', en: 'BURST' },  mult: 2.1, range: 8.5, beam: true, color: '#22eeff' },
      { id: 'h_stasis',unlockLv: 6,  cd: 7.0, mp: 20, icon: 'sk_pulse.png',  name: { pt: 'ESTASE', en: 'STASIS' }, mult: 1.6, aoe: 4.5, stun: 2.0, color: '#48d8ff' },
      { id: 'h_snipe', unlockLv: 12, cd: 8.0, mp: 26, icon: 'sk_turret.png', name: { pt: 'RAIL',   en: 'RAIL' },   mult: 3.3, range: 10.5, beam: true, color: '#88f8ff' },
      { id: 'h_ult',   unlockLv: 18, cd: 16,  mp: 42, icon: 'sk_nova.png',   name: { pt: 'ULT',    en: 'ULT' },    mult: 4.4, aoe: 7.2, color: '#ffd254', isUlt: true },
    ],
  },
  arcanist: {
    id: 'arcanist',
    name: { pt: 'ARCANISTA VAZIO', en: 'VOID ARCANIST' },
    short: { pt: 'ARCANISTA', en: 'ARCANIST' },
    role: { pt: 'Mago Astral · Cristais & Magia em Area', en: 'Astral Mage · Crystals & AoE Burst' },
    accent: '#c078ff',
    defaultOutfit: { male: 'punk', female: 'witch' },
    weapon: 'spear',
    offhand: null,
    hasCrystals: true,
    range: 6.8,
    atkCd: 0.88,
    animIdle: 'Idle_Neutral',
    animAtk: 'Gun_Shoot',
    base: { hp: 125, mp: 135, atk: 22, def: 6, crit: 0.16, spd: 6.4 },
    perLv: { hp: 18, mp: 17, atk: 5.6, def: 1.5 },
    specs: [
      { id: 'rupture', name: { pt: 'Ruptura', en: 'Rupture' }, desc: { pt: '+26% Dano de Skills e -20% Cooldown', en: '+26% Skill Damage and -20% Cooldown' } },
      { id: 'siphon',  name: { pt: 'Sifao',   en: 'Siphon' },  desc: { pt: 'Skills curam 18% do dano causado e +30% Mana', en: 'Skills heal 18% of damage dealt and +30% Mana' } },
    ],
    skills: [
      { id: 'a_nova',  unlockLv: 1,  cd: 3.8, mp: 18, icon: 'sk_nova.png',   name: { pt: 'NOVA',   en: 'NOVA' },   mult: 2.2, aoe: 4.8, color: '#c078ff' },
      { id: 'a_drain', unlockLv: 6,  cd: 7.5, mp: 22, icon: 'sk_pulse.png',  name: { pt: 'SIFAO',  en: 'SIPHON' }, mult: 2.0, range: 7.5, healPct: 0.32, beam: true, color: '#d888ff' },
      { id: 'a_rift',  unlockLv: 12, cd: 8.5, mp: 30, icon: 'sk_plasma.png', name: { pt: 'FENDA',  en: 'RIFT' },   mult: 3.2, aoe: 5.5, stun: 1.3, color: '#8860ff' },
      { id: 'a_ult',   unlockLv: 18, cd: 16,  mp: 48, icon: 'sk_turret.png', name: { pt: 'ULT',    en: 'ULT' },    mult: 4.8, aoe: 7.8, healPct: 0.25, color: '#ffd254', isUlt: true },
    ],
  },
  technomancer: {
    id: 'technomancer',
    name: { pt: 'TECNOMANTE', en: 'TECHNOMANCER' },
    short: { pt: 'TECNOMANTE', en: 'TECHNO' },
    role: { pt: 'Artifice do Nucleo · Foice + Drone IA', en: 'Core Artificer · Scythe + AI Drone' },
    accent: '#38f0b8',
    defaultOutfit: { male: 'swat', female: 'soldier' },
    weapon: 'scythe',
    offhand: null,
    hasDrone: true,
    range: 3.6,
    atkCd: 0.78,
    animIdle: 'Idle_Sword',
    animAtk: 'Sword_Slash',
    base: { hp: 152, mp: 105, atk: 19, def: 9, crit: 0.16, spd: 6.5 },
    perLv: { hp: 24, mp: 13, atk: 4.8, def: 2.1 },
    specs: [
      { id: 'swarm',     name: { pt: 'Enxame',      en: 'Swarm' },     desc: { pt: 'Drone IA ataca 2x mais rapido e regenera HP', en: 'AI Drone fires 2x faster and regens HP' } },
      { id: 'overclock', name: { pt: 'Sobretensao', en: 'Overclock' }, desc: { pt: '+25% Vel. Ataque e Golpes EMP em area', en: '+25% Attack Speed and AoE EMP strikes' } },
    ],
    skills: [
      { id: 't_arc',  unlockLv: 1,  cd: 3.4, mp: 15, icon: 'sk_plasma.png', name: { pt: 'VOLT',   en: 'VOLT' },   mult: 2.0, aoe: 4.0, color: '#38f0b8' },
      { id: 't_emp',  unlockLv: 6,  cd: 8.0, mp: 22, icon: 'sk_pulse.png',  name: { pt: 'EMP',    en: 'EMP' },    mult: 1.9, aoe: 5.2, stun: 1.8, color: '#48ffd0' },
      { id: 't_over', unlockLv: 12, cd: 9.0, mp: 24, icon: 'sk_turret.png', name: { pt: 'DRONE',  en: 'DRONE' },  mult: 2.9, range: 8.0, beam: true, healPct: 0.2, color: '#22eeff' },
      { id: 't_ult',  unlockLv: 18, cd: 16,  mp: 44, icon: 'sk_nova.png',   name: { pt: 'ULT',    en: 'ULT' },    mult: 4.3, aoe: 7.0, shield: 0.35, dur: 5, color: '#ffd254', isUlt: true },
    ],
  },
};

export const SECTORS = [
  { id: 'citadel',  name: { pt: 'CIDADELA ORBITAL', en: 'ORBITAL CITADEL' }, lvRange: 'SAFE', safe: true,  cx: 0,   cz: 0,   radius: 15, spawn: { x: 0, z: 3 },   color: '#38e8ff' },
  { id: 'circuits', name: { pt: 'SETOR CIRCUITOS',  en: 'CIRCUIT SECTOR'  }, lvRange: '1-5',  safe: false, cx: 28,  cz: 0,   radius: 18, spawn: { x: 18, z: 0 },  color: '#48f0b8' },
  { id: 'rift',     name: { pt: 'FENDA BASALTO',    en: 'BASALT RIFT'     }, lvRange: '6-12', safe: false, cx: -28, cz: 0,   radius: 19, spawn: { x: -18, z: 0 }, color: '#c078ff' },
  { id: 'voidcore', name: { pt: 'NUCLEO DO VAZIO',  en: 'VOID CORE'       }, lvRange: '13-20',safe: false, cx: 0,   cz: -30, radius: 19, spawn: { x: 0, z: -18 }, color: '#ff6450' },
];

export const ENEMY_TEMPLATES = {
  scout_drone: {
    id: 'scout_drone', sector: 'circuits', lv: 1, model: 'cyberpunk_pack_Enemy_Flying_Gun.glb', scale: 0.48, yOff: 1.35,
    name: { pt: 'Drone Batedor', en: 'Scout Drone' },
    hp: 68, atk: 9, def: 2, xp: 34, gold: 14, ichor: 2, speed: 3.3, range: 4.5, ranged: true, tint: '#6ce8ff',
  },
  circuit_bot: {
    id: 'circuit_bot', sector: 'circuits', lv: 3, model: 'cyberpunk_pack_Enemy_2Legs_Gun.glb', scale: 0.65, yOff: 0,
    name: { pt: 'Sentinela Circuito', en: 'Circuit Sentinel' },
    hp: 135, atk: 16, def: 5, xp: 68, gold: 28, ichor: 4, speed: 3.6, range: 2.6, ranged: false, tint: '#48f0b8',
  },
  alpha_drone: {
    id: 'alpha_drone', sector: 'circuits', lv: 5, boss: true, model: 'cyberpunk_pack_Enemy_Large_Gun.glb', scale: 0.88, yOff: 0,
    name: { pt: 'BOSS: Matriz Alfa', en: 'BOSS: Alpha Matrix' },
    hp: 420, atk: 28, def: 9, xp: 240, gold: 120, ichor: 18, seals: 1, speed: 3.2, range: 3.2, tint: '#ffb848',
  },
  rift_walker: {
    id: 'rift_walker', sector: 'rift', lv: 7, model: 'cyberpunk_pack_Enemy_2Legs_Gun.glb', scale: 0.72, yOff: 0,
    name: { pt: 'Caminhante Fenda', en: 'Rift Walker' },
    hp: 290, atk: 32, def: 12, xp: 145, gold: 56, ichor: 8, speed: 3.9, range: 2.8, tint: '#b878ff',
  },
  void_wisp: {
    id: 'void_wisp', sector: 'rift', lv: 9, model: 'cyberpunk_pack_Enemy_Flying_Gun.glb', scale: 0.58, yOff: 1.45,
    name: { pt: 'Orbe do Vazio', en: 'Void Drone' },
    hp: 360, atk: 40, def: 14, xp: 195, gold: 74, ichor: 11, speed: 4.1, range: 5.5, ranged: true, tint: '#d470ff',
  },
  mech_colossus: {
    id: 'mech_colossus', sector: 'rift', lv: 12, boss: true, model: 'cyberpunk_pack_Enemy_Large_Gun.glb', scale: 1.08, yOff: 0,
    name: { pt: 'BOSS: Mecha Colosso', en: 'BOSS: Mech Colossus' },
    hp: 1150, atk: 58, def: 20, xp: 620, gold: 280, ichor: 35, seals: 2, speed: 3.3, range: 3.6, tint: '#ff5270',
  },
  orbital_exec: {
    id: 'orbital_exec', sector: 'voidcore', lv: 15, model: 'cyberpunk_pack_Enemy_2Legs_Gun.glb', scale: 0.80, yOff: 0,
    name: { pt: 'Executor Orbital', en: 'Orbital Executor' },
    hp: 780, atk: 74, def: 28, xp: 410, gold: 145, ichor: 22, speed: 4.3, range: 3.0, tint: '#ff8040',
  },
  core_titan: {
    id: 'core_titan', sector: 'voidcore', lv: 20, boss: true, model: 'cyberpunk_pack_Enemy_Large_Gun.glb', scale: 1.32, yOff: 0,
    name: { pt: 'WORLD BOSS: Nucleo Colosso', en: 'WORLD BOSS: Core Colossus' },
    hp: 3200, atk: 115, def: 42, xp: 1900, gold: 850, ichor: 95, seals: 5, speed: 3.5, range: 4.0, tint: '#ff3448',
  },
};

export const ITEMS_CATALOG = [
  // Weapons (scale ATK + Crit)
  { id: 'w_t1', slot: 'weapon', tier: 1, reqLv: 1,  atk: 8,  crit: 0.02, price: 80,   icon: 'sword.png',   name: { pt: 'Lamina de Sucata Mk.I', en: 'Scrap Blade Mk.I' } },
  { id: 'w_t2', slot: 'weapon', tier: 2, reqLv: 5,  atk: 19, crit: 0.04, price: 260,  icon: 'sword.png',   name: { pt: 'Foco de Circuito Mk.II', en: 'Circuit Focus Mk.II' } },
  { id: 'w_t3', slot: 'weapon', tier: 3, reqLv: 10, atk: 36, crit: 0.07, price: 680,  icon: 'sk_plasma.png', name: { pt: 'Arma de Plasma Fenda Mk.III', en: 'Rift Plasma Arm Mk.III' } },
  { id: 'w_t4', slot: 'weapon', tier: 4, reqLv: 15, atk: 62, crit: 0.11, price: 1500, icon: 'sk_nova.png', name: { pt: 'Reliquia do Nucleo Mk.IV', en: 'Core Relic Arm Mk.IV' } },
  // Armors (scale DEF + HP + visual tint upgrade)
  { id: 'a_t1', slot: 'armor', tier: 1, reqLv: 1,  def: 6,  hp: 40,  price: 75,   icon: 'harness.png', name: { pt: 'Placas de Recruta T1', en: 'Recruit Plating T1' } },
  { id: 'a_t2', slot: 'armor', tier: 2, reqLv: 5,  def: 15, hp: 110, price: 240,  icon: 'harness.png', name: { pt: 'Exo-Malha Orbital T2', en: 'Orbital Exo-Mesh T2' } },
  { id: 'a_t3', slot: 'armor', tier: 3, reqLv: 10, def: 28, hp: 230, price: 640,  icon: 'harness.png', name: { pt: 'Blindagem da Fenda T3', en: 'Rift Carapace T3' } },
  { id: 'a_t4', slot: 'armor', tier: 4, reqLv: 15, def: 48, hp: 410, price: 1450, icon: 'harness.png', name: { pt: 'Armadura Ascendida T4', en: 'Ascended Exo-Plate T4' } },
  // Relic Cores (Arnes Module slot)
  { id: 'c_t1', slot: 'core', tier: 1, reqLv: 1,  atk: 4,  mp: 25, price: 90,   icon: 'ichor.png', name: { pt: 'Celula de Icor T1', en: 'Ichor Cell T1' } },
  { id: 'c_t2', slot: 'core', tier: 2, reqLv: 6,  atk: 12, mp: 55, crit: 0.05, price: 320, icon: 'ichor.png', name: { pt: 'Nucleo de Sobrecarga T2', en: 'Overdrive Core T2' } },
  { id: 'c_t3', slot: 'core', tier: 3, reqLv: 12, atk: 24, mp: 95, crit: 0.09, price: 820, icon: 'seal.png',  name: { pt: 'Prisma Singular T3', en: 'Singularity Prism T3' } },
];

export const QUESTS = [
  { id: 'q1', reqLv: 1,  target: 'scout_drone',  need: 4, gold: 120, xp: 140, ichor: 12, name: { pt: 'Limpar Drones Batedores', en: 'Clear Scout Drones' } },
  { id: 'q2', reqLv: 3,  target: 'circuit_bot',  need: 5, gold: 240, xp: 280, ichor: 22, name: { pt: 'Derrubar Sentinelas', en: 'Destroy Circuit Sentinels' } },
  { id: 'q3', reqLv: 5,  target: 'alpha_drone',  need: 1, gold: 450, xp: 520, ichor: 40, name: { pt: 'Boss: Matriz Alfa [5]', en: 'Boss: Alpha Matrix [5]' } },
  { id: 'q4', reqLv: 7,  target: 'rift_walker',  need: 5, gold: 560, xp: 680, ichor: 45, name: { pt: 'Cacar Caminhantes da Fenda', en: 'Hunt Rift Walkers' } },
  { id: 'q5', reqLv: 10, target: 'mech_colossus',need: 1, gold: 1100,xp: 1400,ichor: 85, name: { pt: 'Boss: Mecha Colosso [12]', en: 'Boss: Mech Colossus [12]' } },
  { id: 'q6', reqLv: 14, target: 'core_titan',   need: 1, gold: 2500,xp: 3500,ichor: 180,name: { pt: 'World Boss: Nucleo Colosso [20]', en: 'World Boss: Core Colossus [20]' } },
];
