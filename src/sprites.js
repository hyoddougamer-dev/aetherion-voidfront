// Valkor Online — Universal LPC Modular Paper-Doll Composer (Cached Offscreen, 60 FPS!) + 32x32 World & 4-Dir Mob Loader
import { SKIN_TONES, HAIR_COLORS, SUIT_COLORS } from './data.js';

const V = '?v=6';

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

const LPC_FILES = [];
const ANIMS = ['walk', 'slash', 'thrust'];
for (const body of ['male', 'female']) {
  for (const a of ANIMS) {
    for (const part of ['body', 'head', 'tunic', 'armor_t1', 'armor_t2', 'armor_t3', 'armor_t4', 'pants', 'boots']) {
      LPC_FILES.push(`${part}_${body}_${a}`);
    }
  }
}
for (const a of ANIMS) {
  LPC_FILES.push(`eyes_${a}`, `shadow_${a}`, `cape_bg_${a}`, `cape_fg_${a}`);
  for (const h of ['bedhead', 'bangslong', 'bob', 'buzzcut']) {
    LPC_FILES.push(`hair_${h}_${a}`);
  }
}
LPC_FILES.push(
  'wpn_sword_walk', 'wpn_sword_slash', 'wpn_sword_slash_bg',
  'wpn_xbow_walk', 'wpn_xbow_thrust',
  'wpn_staff_walk', 'wpn_staff_walk_bg', 'wpn_staff_thrust', 'wpn_staff_thrust_bg'
);

const lpcManifest = {};
for (const k of LPC_FILES) lpcManifest[k] = `./assets/lpc/${k}.png${V}`;

const MANIFEST = {
  icons: ICON_URLS,
  lpc: lpcManifest,
  mobs: {
    dummy: `./assets/mobs_lpc/dummy.png${V}`,
    slime: `./assets/mobs_lpc/slime.png${V}`,
    probe: `./assets/mobs_lpc/probe.png${V}`,
    spider: `./assets/mobs_lpc/spider.png${V}`,
    hound: `./assets/mobs_lpc/hound.png${V}`,
    boar_boss: `./assets/mobs_lpc/boar_boss.png${V}`,
    hollow: `./assets/mobs_lpc/hollow.png${V}`,
    golem: `./assets/mobs_lpc/golem.png${V}`,
    golem_dark: `./assets/mobs_lpc/golem_dark.png${V}`,
    wraith: `./assets/mobs_lpc/wraith.png${V}`,
    heart_boss: `./assets/mobs_lpc/heart_boss.png${V}`
  },
  world: {
    ground_moss: `./assets/world_32/ground_moss.png${V}`,
    autotile_dirt: `./assets/world_32/autotile_dirt.png${V}`,
    autotile_cobble: `./assets/world_32/autotile_cobble.png${V}`,
    ground_keep: `./assets/world_32/ground_keep.png${V}`,
    ground_ruins: `./assets/world_32/ground_ruins.png${V}`,
    ground_rift: `./assets/world_32/ground_rift.png${V}`,
    ground_rift_crack: `./assets/world_32/ground_rift_crack.png${V}`,
    wall_keep: `./assets/world_32/wall_keep.png${V}`,
    wall_crypt: `./assets/world_32/wall_crypt.png${V}`,
    prop_tree: `./assets/world_32/prop_tree.png${V}`,
    prop_dead_tree: `./assets/world_32/prop_dead_tree.png${V}`,
    prop_rock: `./assets/world_32/prop_rock.png${V}`,
    prop_rune_rock: `./assets/world_32/prop_rune_rock.png${V}`,
    prop_pillar: `./assets/world_32/prop_pillar.png${V}`,
    prop_brazier: `./assets/world_32/prop_brazier.png${V}`,
    prop_crates: `./assets/world_32/prop_crates.png${V}`
  }
};

export const SPRITES = {
  icons: {},
  lpc: {},
  mobs: {},
  world: {},
  fx: {},
  loaded: false
};

function bakeGlow(r, g, b, maxAlpha) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, `rgba(${r},${g},${b},${maxAlpha})`);
  grad.addColorStop(0.55, `rgba(${r},${g},${b},${(maxAlpha * 0.35).toFixed(2)})`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return c;
}

SPRITES.fx.fireGlow = bakeGlow(255, 168, 62, 0.36);
SPRITES.fx.ichorGlow = bakeGlow(72, 215, 200, 0.28);

const composedCache = new Map();
const tintScratch = document.createElement('canvas');
const tintCtx = tintScratch.getContext('2d', { willReadFrequently: true });

export function clearCharacterCache() {
  composedCache.clear();
}

export function preloadSprites(onComplete, onWorldReady) {
  let pending = 0;
  let worldPending = Object.keys(MANIFEST.world).length;
  for (const [group, entries] of Object.entries(MANIFEST)) {
    for (const [key, src] of Object.entries(entries)) {
      pending++;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        SPRITES[group][key] = img;
        if (group === 'lpc') composedCache.clear();
        if (group === 'world' && --worldPending === 0 && onWorldReady) onWorldReady();
        if (--pending === 0) {
          SPRITES.loaded = true;
          composedCache.clear();
          if (onComplete) onComplete();
        }
      };
      img.onerror = () => {
        if (group === 'world' && --worldPending === 0 && onWorldReady) onWorldReady();
        if (--pending === 0) {
          SPRITES.loaded = true;
          if (onComplete) onComplete();
        }
      };
      img.src = src;
    }
  }
}

function hexToRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Cleanly dyes a neutral greyscale (or skin base) LPC layer to targetHex while preserving pixel shading & dark outlines.
 */
function drawTintedLayer(targetCtx, img, targetHex, isSkin = false) {
  if (!img || !img.complete || !img.naturalWidth) return;
  if (!targetHex) {
    targetCtx.drawImage(img, 0, 0);
    return;
  }
  const w = img.naturalWidth, h = img.naturalHeight;
  if (tintScratch.width !== w || tintScratch.height !== h) {
    tintScratch.width = w;
    tintScratch.height = h;
  }
  tintCtx.clearRect(0, 0, w, h);
  tintCtx.drawImage(img, 0, 0);

  const [tr, tg, tb] = hexToRgb(targetHex);
  const imgData = tintCtx.getImageData(0, 0, w, h);
  const d = imgData.data;

  if (isSkin) {
    // LPC base skin reference is fair warm peach (~232, 186, 152)
    const mr = tr / 232, mg = tg / 186, mb = tb / 152;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 20) continue;
      // Preserve very dark outlines
      if (d[i] < 45 && d[i + 1] < 45 && d[i + 2] < 45) continue;
      d[i]     = Math.min(255, Math.round(d[i] * mr));
      d[i + 1] = Math.min(255, Math.round(d[i + 1] * mg));
      d[i + 2] = Math.min(255, Math.round(d[i + 2] * mb));
    }
  } else {
    // Multiplicative dye on normalized greyscale preserving outlines and highlights
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 20) continue;
      const lum = d[i] / 255;
      if (lum < 0.14) continue; // keep crisp dark pixel outlines
      d[i]     = Math.min(255, Math.round(tr * lum * 1.18));
      d[i + 1] = Math.min(255, Math.round(tg * lum * 1.18));
      d[i + 2] = Math.min(255, Math.round(tb * lum * 1.18));
    }
  }
  tintCtx.putImageData(imgData, 0, 0);
  targetCtx.drawImage(tintScratch, 0, 0);
}

/**
 * Composites ALL modular LPC layers (shadow + cape + body + head + eyes + pants + boots + T0..T4 armor + hair)
 * into 3 cached offscreen sprite sheets (walk, slash, thrust) so gameplay rendering is a SINGLE drawImage call!
 */
export function getComposedCharacterSheets(cfg, armorTier = 0, showCape = true) {
  const body = cfg.body === 'female' ? 'female' : 'male';
  const skinIdx = cfg.skin ?? 1;
  const hairStyle = ['bedhead', 'bangslong', 'bob', 'buzzcut'].includes(cfg.hairStyle) ? cfg.hairStyle : 'bedhead';
  const hairColorIdx = cfg.hairColor ?? 1;
  const suitIdx = cfg.suitColor ?? 0;

  // Verify core body sheet is loaded before caching
  if (!SPRITES.lpc[`body_${body}_walk`]?.naturalWidth) return null;

  const key = `${body}_${skinIdx}_${hairStyle}_${hairColorIdx}_${suitIdx}_${armorTier}_${showCape ? 1 : 0}`;
  if (composedCache.has(key)) return composedCache.get(key);

  const skinHex = (SKIN_TONES[skinIdx] || SKIN_TONES[1]).base;
  const hairHex = (HAIR_COLORS[hairColorIdx] || HAIR_COLORS[1]).base;
  const suitHex = (SUIT_COLORS[suitIdx] || SUIT_COLORS[0]).base;
  const pantsHex = '#383430';
  const bootsHex = '#4a3626';

  const result = {};
  const animSizes = { walk: [576, 256], slash: [384, 256], thrust: [512, 256] };

  for (const a of ANIMS) {
    const [w, h] = animSizes[a];
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const L = SPRITES.lpc;
    // 1. Grounded contact shadow (built-in LPC shadow!)
    if (L[`shadow_${a}`]) ctx.drawImage(L[`shadow_${a}`], 0, 0);
    // 2. Back tattered cape
    if (showCape) drawTintedLayer(ctx, L[`cape_bg_${a}`], suitHex);
    // 3. Base Body & Head (tinted to Skin Tone)
    drawTintedLayer(ctx, L[`body_${body}_${a}`], skinHex, true);
    drawTintedLayer(ctx, L[`head_${body}_${a}`], skinHex, true);
    // 4. Eyes
    if (L[`eyes_${a}`]) ctx.drawImage(L[`eyes_${a}`], 0, 0);
    // 5. Pants & Boots
    drawTintedLayer(ctx, L[`pants_${body}_${a}`], pantsHex);
    drawTintedLayer(ctx, L[`boots_${body}_${a}`], bootsHex);
    // 6. Base Tunic (under armor, dyed to suit color)
    drawTintedLayer(ctx, L[`tunic_${body}_${a}`], suitHex);
    // 7. Visible Modular Armor Tier T1 -> T4!
    if (armorTier >= 1 && armorTier <= 4) {
      const armorImg = L[`armor_t${armorTier}_${body}_${a}`];
      if (armorImg && armorImg.naturalWidth) ctx.drawImage(armorImg, 0, 0);
    }
    // 8. Hairstyle (dyed to hair color)
    drawTintedLayer(ctx, L[`hair_${hairStyle}_${a}`], hairHex);
    // 9. Front cape clasp
    if (showCape) drawTintedLayer(ctx, L[`cape_fg_${a}`], suitHex);

    result[a] = canvas;
  }

  if (composedCache.size > 20) composedCache.clear();
  composedCache.set(key, result);
  return result;
}
