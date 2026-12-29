// Valkor Online — High-Performance Pixel-Art Animation Loader & Cached Palette Recolorer (Zero per-frame filters!)
import { SKIN_TONES, SUIT_COLORS, ENERGY_COLORS } from './data.js';

const V = '?v=5';

export const ICON_URLS = {
  harness: `./assets/icons/harness.png${V}`,
  bag: `./assets/icons/bag.png${V}`,
  scroll: `./assets/icons/scroll.png${V}`,
  gear: `./assets/icons/gear.png${V}`,
  sword: `./assets/icons/sword.png${V}`,
  crossbow: `./assets/icons/crossbow.png${V}`,
  staff: `./assets/icons/staff.png${V}`,
  hp_flask: `./assets/icons/hp_flask.png${V}`,
  mp_flask: `./assets/icons/mp_flask.png${V}`,
  sk_plasma: `./assets/icons/sk_plasma.png${V}`,
  sk_triple: `./assets/icons/sk_triple.png${V}`,
  sk_nova: `./assets/icons/sk_nova.png${V}`,
  sk_blink: `./assets/icons/sk_blink.png${V}`,
  sk_pulse: `./assets/icons/sk_pulse.png${V}`,
  sk_turret: `./assets/icons/sk_turret.png${V}`,
  chat: `./assets/icons/chat.png${V}`,
  coin: `./assets/icons/coin.png${V}`,
  ichor: `./assets/icons/ichor.png${V}`,
  seal: `./assets/icons/seal.png${V}`,
  auto_atk: `./assets/icons/auto_atk.png${V}`,
  warp: `./assets/icons/warp.png${V}`,
  fullscreen: `./assets/icons/fullscreen.png${V}`
};

const MANIFEST = {
  icons: ICON_URLS,
  anim: {
    hero_male: `./assets/anim/hero_male_sheet.png${V}`,
    hero_female: `./assets/anim/hero_female_sheet.png${V}`,
    mob_dummy: `./assets/anim/mob_dummy.png${V}`,
    mob_slime: `./assets/anim/mob_slime.png${V}`,
    mob_probe: `./assets/anim/mob_probe.png${V}`,
    mob_spider: `./assets/anim/mob_spider.png${V}`,
    mob_hound: `./assets/anim/mob_hound.png${V}`,
    mob_boar_boss: `./assets/anim/mob_boar_boss.png${V}`,
    mob_hollow: `./assets/anim/mob_hollow.png${V}`,
    mob_golem: `./assets/anim/mob_golem.png${V}`,
    mob_heart_boss: `./assets/anim/mob_heart_boss.png${V}`,
    brazier: `./assets/anim/prop_brazier_anim.png${V}`
  },
  props: {
    brazier: `./assets/props/brazier.png${V}`,
    turbine: `./assets/props/turbine.png${V}`,
    pillar: `./assets/props/pillar.png${V}`,
    crystal: `./assets/props/crystal.png${V}`,
    pine: `./assets/props/pine.png${V}`,
    forge: `./assets/props/forge.png${V}`,
    well: `./assets/props/well.png${V}`,
    crates: `./assets/props/crates.png${V}`,
    obelisk: `./assets/props/obelisk.png${V}`
  },
  npcs: {
    guide: `./assets/npcs/guide.png${V}`,
    smith: `./assets/npcs/smith.png${V}`,
    healer: `./assets/npcs/healer.png${V}`,
    captain: `./assets/npcs/captain.png${V}`
  },
  tiles: {
    cobble: `./assets/tiles/cobble.png${V}`,
    moss: `./assets/tiles/moss.png${V}`,
    hull: `./assets/tiles/hull.png${V}`,
    ichor_stone: `./assets/tiles/ichor_stone.png${V}`
  }
};

export const SPRITES = {
  icons: {},
  anim: {},
  props: {},
  npcs: {},
  tiles: {},
  fx: {},
  loaded: false
};

// Pre-bake lightweight radial glow canvases ONCE (replaces expensive per-frame createRadialGradient!)
function bakeGlow(r, g, b, maxAlpha) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, `rgba(${r},${g},${b},${maxAlpha})`);
  grad.addColorStop(0.55, `rgba(${r},${g},${b},${(maxAlpha * 0.4).toFixed(2)})`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return c;
}

SPRITES.fx.fireGlow = bakeGlow(255, 160, 52, 0.36);
SPRITES.fx.ichorGlow = bakeGlow(76, 212, 192, 0.28);

const heroSheetCache = new Map();

function hexToRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function clearHeroSpriteCache() {
  heroSheetCache.clear();
}

export function preloadSprites(onComplete, onTilesReady) {
  let pending = 0;
  let tilesPending = Object.keys(MANIFEST.tiles).length;
  for (const [group, entries] of Object.entries(MANIFEST)) {
    for (const [key, src] of Object.entries(entries)) {
      pending++;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        SPRITES[group][key] = img;
        if (group === 'anim' && key.startsWith('hero_')) heroSheetCache.clear();
        if (group === 'tiles' && --tilesPending === 0 && onTilesReady) onTilesReady();
        if (--pending === 0) {
          SPRITES.loaded = true;
          if (onComplete) onComplete();
        }
      };
      img.onerror = () => {
        if (group === 'tiles' && --tilesPending === 0 && onTilesReady) onTilesReady();
        if (--pending === 0) {
          SPRITES.loaded = true;
          if (onComplete) onComplete();
        }
      };
      img.src = src;
    }
  }
}

/**
 * Recolors the entire 4x3 Hero animation sheet (320x240) ONCE per palette choice and caches it!
 * Zero per-frame filter or pixel overhead during gameplay.
 */
export function getTintedHeroSheet(body, cfg) {
  const baseKey = body === 'female' ? 'hero_female' : 'hero_male';
  const baseImg = SPRITES.anim[baseKey];
  if (!baseImg || !baseImg.complete || !baseImg.naturalWidth) return null;

  const skinIdx = cfg.skin ?? 1;
  const suitIdx = cfg.suitColor ?? 0;
  const energyIdx = cfg.energy ?? 0;

  // Fast path: default palette needs zero canvas copy!
  if (suitIdx === 0 && energyIdx === 0 && skinIdx === 1) return baseImg;

  const cacheKey = `${baseKey}_${skinIdx}_${suitIdx}_${energyIdx}`;
  if (heroSheetCache.has(cacheKey)) return heroSheetCache.get(cacheKey);

  const w = baseImg.naturalWidth, h = baseImg.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(baseImg, 0, 0);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  const targetEnergy = hexToRgb(ENERGY_COLORS[energyIdx] || ENERGY_COLORS[0]);
  const targetSuit = hexToRgb((SUIT_COLORS[suitIdx] || SUIT_COLORS[0]).base);
  const targetSkin = hexToRgb((SKIN_TONES[skinIdx] || SKIN_TONES[1]).base);
  const baseSkinLum = 212 * 0.45 + 152 * 0.38 + 114 * 0.17;
  const cellH = Math.floor(h / 3);

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 20) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const py = Math.floor((i / 4) / w);
    const localY = py % cellH;
    const row = Math.floor(py / cellH);

    // 1. Turquoise ichor core -> targetEnergy
    if (energyIdx !== 0 && g > 105 && b > 105 && (g - r) > 22 && (b - r) > 22) {
      const lum = Math.min(1.28, (r * 0.25 + g * 0.5 + b * 0.5) / 185);
      d[i]     = Math.min(255, Math.round(targetEnergy[0] * lum));
      d[i + 1] = Math.min(255, Math.round(targetEnergy[1] * lum));
      d[i + 2] = Math.min(255, Math.round(targetEnergy[2] * lum));
      continue;
    }

    // 2. Crimson-brown cloak -> targetSuit (preserve bright orange fire sword in Row 2!)
    if (suitIdx !== 0 && r > 52 && r > g * 1.24 && r > b * 1.32 && (r - b) > 18) {
      const isSwordFire = row === 2 && r > 185 && g > 85;
      const isFaceSkin = row !== 1 && localY >= 8 && localY <= 30 && r > 145 && g > 92 && (r - g) < 75;
      if (!isSwordFire && !isFaceSkin) {
        const lum = Math.min(1.35, (r * 0.52 + g * 0.32 + b * 0.16) / 108);
        d[i]     = Math.min(255, Math.round(targetSuit[0] * lum));
        d[i + 1] = Math.min(255, Math.round(targetSuit[1] * lum));
        d[i + 2] = Math.min(255, Math.round(targetSuit[2] * lum));
        continue;
      }
    }

    // 3. Skin tone -> targetSkin
    if (skinIdx !== 1 && r > 138 && g > 84 && b > 52 && r > g && g > b && (r - b) > 28 && (r - b) < 120) {
      const lum = (r * 0.45 + g * 0.38 + b * 0.17) / baseSkinLum;
      d[i]     = Math.min(255, Math.round(targetSkin[0] * lum));
      d[i + 1] = Math.min(255, Math.round(targetSkin[1] * lum));
      d[i + 2] = Math.min(255, Math.round(targetSkin[2] * lum));
    }
  }

  ctx.putImageData(imgData, 0, 0);
  if (heroSheetCache.size > 12) heroSheetCache.clear();
  heroSheetCache.set(cacheKey, canvas);
  return canvas;
}
