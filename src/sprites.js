// Pixel-Art Asset Preloader & Real-Time Modular Hero Palette Recolorer (Valkor Online)
import { SKIN_TONES, SUIT_COLORS, ENERGY_COLORS } from './data.js';

const V = '?v=4';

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
  mobs: {
    dummy: `./assets/mobs/dummy.png${V}`,
    slime: `./assets/mobs/slime.png${V}`,
    probe: `./assets/mobs/probe.png${V}`,
    spider: `./assets/mobs/spider.png${V}`,
    hound: `./assets/mobs/hound.png${V}`,
    boar_boss: `./assets/mobs/boar_boss.png${V}`,
    hollow: `./assets/mobs/hollow.png${V}`,
    golem: `./assets/mobs/golem.png${V}`,
    heart_boss: `./assets/mobs/heart_boss.png${V}`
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
  hero: {
    male_front: `./assets/hero/male_front.png${V}`,
    male_back: `./assets/hero/male_back.png${V}`,
    female_front: `./assets/hero/female_front.png${V}`,
    female_back: `./assets/hero/female_back.png${V}`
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
  mobs: {},
  props: {},
  npcs: {},
  hero: {},
  tiles: {},
  loaded: false
};

const heroCache = new Map();

function hexToRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function clearHeroSpriteCache() {
  heroCache.clear();
}

export function preloadSprites(onComplete) {
  let pending = 0;
  for (const [group, entries] of Object.entries(MANIFEST)) {
    for (const [key, src] of Object.entries(entries)) {
      pending++;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        SPRITES[group][key] = img;
        if (group === 'hero') heroCache.clear();
        if (--pending === 0) {
          SPRITES.loaded = true;
          if (onComplete) onComplete();
        }
      };
      img.onerror = () => {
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
 * Dynamically palette-swaps our 16-bit Male/Female hero sprites for Cloak, Ichor Core, and Skin Tone
 * using a fast cached offscreen canvas (classic Tibia outfit-tint style!).
 */
export function getTintedHeroSprite(body, facingBack, cfg) {
  const baseKey = `${body === 'female' ? 'female' : 'male'}_${facingBack ? 'back' : 'front'}`;
  const baseImg = SPRITES.hero[baseKey];
  if (!baseImg || !baseImg.complete || !baseImg.naturalWidth) return null;

  const skinIdx = cfg.skin ?? 1;
  const suitIdx = cfg.suitColor ?? 0;
  const energyIdx = cfg.energy ?? 0;
  const cacheKey = `${baseKey}_${skinIdx}_${suitIdx}_${energyIdx}`;
  if (heroCache.has(cacheKey)) return heroCache.get(cacheKey);

  const w = baseImg.naturalWidth;
  const h = baseImg.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(baseImg, 0, 0);

  // Skip pixel pass if default natural palette (suit 0 = crimson-brown, energy 0 = turquoise, skin 1 = warm)
  if (suitIdx === 0 && energyIdx === 0 && skinIdx === 1) {
    heroCache.set(cacheKey, canvas);
    return canvas;
  }

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  const targetEnergy = hexToRgb(ENERGY_COLORS[energyIdx] || ENERGY_COLORS[0]);
  const targetSuit = hexToRgb((SUIT_COLORS[suitIdx] || SUIT_COLORS[0]).base);
  const targetSkin = hexToRgb((SKIN_TONES[skinIdx] || SKIN_TONES[1]).base);
  const baseSkinRef = [212, 152, 114];

  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    if (a < 20) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const py = Math.floor((i / 4) / w);

    // 1. Glowing turquoise chest/spine ichor core -> targetEnergy
    if (energyIdx !== 0 && g > 105 && b > 105 && (g - r) > 22 && (b - r) > 22) {
      const lum = Math.min(1.28, (r * 0.25 + g * 0.5 + b * 0.5) / 185);
      d[i]     = Math.min(255, Math.round(targetEnergy[0] * lum));
      d[i + 1] = Math.min(255, Math.round(targetEnergy[1] * lum));
      d[i + 2] = Math.min(255, Math.round(targetEnergy[2] * lum));
      continue;
    }

    // 2. Crimson-brown cloak / scarf / hood -> targetSuit
    if (suitIdx !== 0 && r > 52 && r > g * 1.24 && r > b * 1.32 && (r - b) > 18) {
      // Protect face/skin region on front sprite (head is roughly y 8..34)
      const isFaceSkin = !facingBack && py >= 10 && py <= 34 && r > 145 && g > 92 && (r - g) < 75;
      if (!isFaceSkin) {
        const lum = Math.min(1.35, (r * 0.52 + g * 0.32 + b * 0.16) / 108);
        d[i]     = Math.min(255, Math.round(targetSuit[0] * lum));
        d[i + 1] = Math.min(255, Math.round(targetSuit[1] * lum));
        d[i + 2] = Math.min(255, Math.round(targetSuit[2] * lum));
        continue;
      }
    }

    // 3. Skin tone (warm peach pixels in face/arms) -> targetSkin
    if (skinIdx !== 1 && r > 138 && g > 84 && b > 52 && r > g && g > b && (r - b) > 28 && (r - b) < 120) {
      const lum = (r * 0.45 + g * 0.38 + b * 0.17) / (baseSkinRef[0] * 0.45 + baseSkinRef[1] * 0.38 + baseSkinRef[2] * 0.17);
      d[i]     = Math.min(255, Math.round(targetSkin[0] * lum));
      d[i + 1] = Math.min(255, Math.round(targetSkin[1] * lum));
      d[i + 2] = Math.min(255, Math.round(targetSkin[2] * lum));
    }
  }

  ctx.putImageData(imgData, 0, 0);
  if (heroCache.size > 24) heroCache.clear();
  heroCache.set(cacheKey, canvas);
  return canvas;
}
