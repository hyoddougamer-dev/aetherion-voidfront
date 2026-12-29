// Bilingual Localization Engine for Valkor Online 3D (PT-BR & EN)

const LANG_KEY = 'valkor_lang_v2';

function detectInitialLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'en' || saved === 'pt') return saved;
  } catch (_) {}
  const nav = (navigator.language || 'pt').toLowerCase();
  return nav.startsWith('pt') ? 'pt' : 'en';
}

let currentLang = detectInitialLang();

export function getLang() { return currentLang; }

export function setLang(lang) {
  currentLang = lang === 'en' ? 'en' : 'pt';
  try { localStorage.setItem(LANG_KEY, currentLang); } catch (_) {}
  return currentLang;
}

export function loc(entry) {
  if (entry == null) return '';
  if (typeof entry === 'string') return entry;
  return entry[currentLang] ?? entry.pt ?? entry.en ?? '';
}

const STRINGS = {
  pt: {
    subtitle: 'SCI-FI FANTASY 3D MMORPG // LV 1-20',
    badgeAlpha: 'CEL-SHADED 3D // LV 1-20',
    btnFullscreen: 'TELA CHEIA',
    btnContinue: 'CONTINUAR',
    btnNewChar: 'CRIAR PERSONAGEM',
    savedPrefix: 'SALVO',
    male: 'MASCULINO',
    female: 'FEMININO',
    back: 'VOLTAR',
    play: 'ENTRAR NO MUNDO',
    random: 'ALEATORIO',
    createTitle: 'FORJAR SONDADOR 3D',
    createSub: 'CORPOS MODULARES MALE & FEMALE · 4 CLASSES',
    nameLabel: 'NOME',
    classLabel: 'CLASSE',
    bodyLabel: 'CORPO BASE',
    outfitLabel: 'ARMADURA / TRAJE',
    armorTintLabel: 'COR DA ARMADURA',
    energyLabel: 'ENERGIA / PLASMA',
    testAttack: 'TESTAR GOLPE',
    autoOn: 'ON',
    autoOff: 'AUTO',
    stanceOff: 'OFENS.',
    stanceDef: 'GUARD.',
    dashLbl: 'DASH',
    warpCitadel: 'VOLTAR A CIDADELA',
    safeZone: 'ZONA SEGURA',
    drawerHarness: 'ARNES & CLASSE',
    drawerBag: 'MOCHILA & FORJA',
    drawerQuests: 'MISSOES & SETORES',
    drawerSystem: 'SISTEMA',
    tabEquip: 'EQUIPADO',
    tabReforge: 'REFORJA',
    tabShop: 'LOJA',
    equip: 'EQUIPAR',
    equipped: 'EQUIPADO',
    sell: 'VENDER',
    buy: 'COMPRAR',
    reforgeBtn: 'REFORJAR +1',
    maxReforge: 'MAX +5',
    unlockAt: 'DESBLOQUEIA LV',
    chooseSpec: 'ESPECIALIZACAO LV 8',
    specActive: 'ATIVO',
    selectSpec: 'ATIVAR RAMO',
    chatPlaceholder: 'Mensagem no setor...',
    send: 'OK',
    langLabel: 'Idioma / Language',
    outlineLabel: 'Contorno Cel-Shaded (Ink)',
    soundLabel: 'Efeitos Sonoros',
    resetSave: 'APAGAR SAVE',
    confirmReset: 'Apagar progresso e voltar ao menu?',
    creditsTitle: 'Creditos 3D CC0 (100% Gratuito)',
    creditsBody: 'Modelos 3D CC0 por Quaternius (Modular Men/Women, Sci-Fi, Cyberpunk, Weapons). Motor WebGL Three.js.',
    deathMsg: 'CAISTE EM COMBATE! (-8% XP) · Teleporte para a Cidadela Orbital.',
    lvlUp: 'NIVEL',
    noTarget: 'Sem inimigos ao alcance.',
    noMana: 'Energia insuficiente!',
    hpRestored: '+HP',
    mpRestored: '+MP',
    questDone: 'MISSAO CONCLUIDA!',
    claim: 'RESGATAR',
    claimed: 'CONCLUIDA',
    warpBtn: 'IR',
    rotateHint: 'Arrasta para girar 360°',
  },
  en: {
    subtitle: 'SCI-FI FANTASY 3D MMORPG // LV 1-20',
    badgeAlpha: 'CEL-SHADED 3D // LV 1-20',
    btnFullscreen: 'FULLSCREEN',
    btnContinue: 'CONTINUE',
    btnNewChar: 'CREATE CHARACTER',
    savedPrefix: 'SAVED',
    male: 'MALE',
    female: 'FEMALE',
    back: 'BACK',
    play: 'ENTER WORLD',
    random: 'RANDOM',
    createTitle: 'FORGE DRIFTER 3D',
    createSub: 'MODULAR MALE & FEMALE RIGS · 4 CLASSES',
    nameLabel: 'NAME',
    classLabel: 'CLASS',
    bodyLabel: 'BASE BODY',
    outfitLabel: 'ARMOR / SUIT',
    armorTintLabel: 'ARMOR TINT',
    energyLabel: 'PLASMA / ENERGY',
    testAttack: 'TEST STRIKE',
    autoOn: 'ON',
    autoOff: 'AUTO',
    stanceOff: 'ASSAULT',
    stanceDef: 'GUARD',
    dashLbl: 'DASH',
    warpCitadel: 'WARP TO CITADEL',
    safeZone: 'SAFE ZONE',
    drawerHarness: 'HARNESS & CLASS',
    drawerBag: 'BAG & FORGE',
    drawerQuests: 'QUESTS & SECTORS',
    drawerSystem: 'SYSTEM',
    tabEquip: 'EQUIPPED',
    tabReforge: 'REFORGE',
    tabShop: 'SHOP',
    equip: 'EQUIP',
    equipped: 'EQUIPPED',
    sell: 'SELL',
    buy: 'BUY',
    reforgeBtn: 'REFORGE +1',
    maxReforge: 'MAX +5',
    unlockAt: 'UNLOCKS LV',
    chooseSpec: 'LV 8 SPECIALIZATION',
    specActive: 'ACTIVE',
    selectSpec: 'SELECT PATH',
    chatPlaceholder: 'Sector message...',
    send: 'OK',
    langLabel: 'Language / Idioma',
    outlineLabel: 'Cel-Shaded Ink Outlines',
    soundLabel: 'Sound Effects',
    resetSave: 'RESET SAVE',
    confirmReset: 'Delete saved progress and return to title?',
    creditsTitle: '3D CC0 Credits (100% Free)',
    creditsBody: 'CC0 3D models by Quaternius (Modular Men/Women, Sci-Fi, Cyberpunk, Weapons). WebGL engine by Three.js.',
    deathMsg: 'DEFEATED IN COMBAT! (-8% XP) · Warped back to Orbital Citadel.',
    lvlUp: 'LEVEL',
    noTarget: 'No hostiles in range.',
    noMana: 'Not enough energy!',
    hpRestored: '+HP',
    mpRestored: '+MP',
    questDone: 'QUEST COMPLETE!',
    claim: 'CLAIM',
    claimed: 'CLAIMED',
    warpBtn: 'WARP',
    rotateHint: 'Drag to rotate 360°',
  }
};

export function t(key) {
  return STRINGS[currentLang]?.[key] ?? STRINGS.pt[key] ?? key;
}
