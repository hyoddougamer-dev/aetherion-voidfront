// Valkor Online — 60 FPS Grounded 32x32 3/4 Top-Down Autotiled World (Zero Levitation!)
import { SPRITES } from './sprites.js';
import { getLang } from './i18n.js';

export const TILE = 32;
export const MAP_W = 80;
export const MAP_H = 64;
const CHUNK_TILES = 16; // 16x16 tiles = 512x512px per cached chunk
const CHUNK_PX = CHUNK_TILES * TILE;
const CHUNKS_X = Math.ceil(MAP_W / CHUNK_TILES);
const CHUNKS_Y = Math.ceil(MAP_H / CHUNK_TILES);

export const T = {
  GRASS: 0, PATH: 1, DECK: 2, RUNE: 3, WALL: 4, CRYSTAL: 5,
  RUINS_FLOOR: 6, PILLAR: 7, DEEP_FLOOR: 8, OBSIDIAN: 9,
  VOID_FLOOR: 10, VOID_CRACK: 11, VOID_WALL: 12, PORTAL: 13,
  PINE: 14, TURBINE: 15
};

const SOLID = new Set([T.WALL, T.CRYSTAL, T.PILLAR, T.OBSIDIAN, T.VOID_WALL, T.PINE, T.TURBINE]);

export const map = new Uint8Array(MAP_W * MAP_H);
const chunkCanvases = new Map();
const chunkProps = new Map();

// Grounded 3/4 Top-Down Landmarks inside Boiler Keep (Burgo da Caldeira)
const FIXED_PROPS = [
  { tx: 15, ty: 26, sprite: 'prop_brazier', w: 32, h: 64, light: 'fire' },
  { tx: 18, ty: 26, sprite: 'prop_brazier', w: 32, h: 64, light: 'fire' },
  { tx: 15, ty: 38, sprite: 'prop_brazier', w: 32, h: 64, light: 'fire' },
  { tx: 18, ty: 38, sprite: 'prop_brazier', w: 32, h: 64, light: 'fire' },
  { tx: 10, ty: 30, sprite: 'prop_brazier', w: 32, h: 64, light: 'fire' },
  { tx: 23, ty: 30, sprite: 'prop_brazier', w: 32, h: 64, light: 'fire' },
  { tx: 12, ty: 31, sprite: 'prop_rune_rock', w: 32, h: 32, light: 'ichor' },
  { tx: 12, ty: 36, sprite: 'prop_crates', w: 64, h: 32, light: null },
  { tx: 20, ty: 36, sprite: 'prop_crates', w: 64, h: 32, light: null },
  { tx: 16, ty: 27, sprite: 'prop_pillar', w: 32, h: 96, light: 'ichor' }
];

export function invalidateTerrainChunks() {
  chunkCanvases.clear();
}

export function isSafeZone(tx, ty) {
  return tx >= 10 && tx <= 23 && ty >= 26 && ty <= 38;
}

export function getZone(x, y) {
  const tx = Math.floor(x), ty = Math.floor(y);
  const en = getLang() === 'en';
  if (isSafeZone(tx, ty)) return { id: 'outpost', name: en ? 'BOILER KEEP' : 'BURGO DA CALDEIRA', safe: true, minLv: 1 };
  if (y >= 46 && x >= 44) return { id: 'void', name: en ? 'CORE RIFT [16-19]' : 'FENDA NUCLEO [16-19]', safe: false, minLv: 16 };
  if (x >= 48 && y < 46) return { id: 'deep', name: en ? 'TURBINE CRYPT [11-15]' : 'CRIPTA TURB. [11-15]', safe: false, minLv: 11 };
  if (x >= 26 && y < 46) return { id: 'ruins', name: en ? 'HULL TRENCHES [6-10]' : 'VALAS CASCO [6-10]', safe: false, minLv: 6 };
  return { id: 'glade', name: en ? 'GIRDER WOODS [1-5]' : 'MATO VIGAS [1-5]', safe: false, minLv: 1 };
}

function tileAt(tx, ty) {
  if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return T.WALL;
  return map[ty * MAP_W + tx];
}

export function buildWorldMap() {
  chunkCanvases.clear();
  chunkProps.clear();

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      let t = T.GRASS;
      const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;

      if (x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1) {
        t = (y >= 46 && x >= 44) ? T.VOID_WALL : T.WALL;
      } else if (x >= 10 && x <= 23 && y >= 26 && y <= 38) {
        const border = x === 10 || x === 23 || y === 26 || y === 38;
        const gate = (x >= 16 && x <= 17) || (y >= 31 && y <= 32);
        if (border && !gate) t = T.WALL;
        else if ((x === 16 || x === 17) && (y === 31 || y === 32)) t = T.PORTAL;
        else if (x === 16 || x === 17 || y === 31 || y === 32) t = T.RUNE;
        else t = T.DECK;
      } else if (y >= 46 && x >= 44) {
        const distBoss = Math.hypot(x - 66, y - 56);
        if (distBoss < 6) t = (h % 5 === 0) ? T.VOID_CRACK : T.VOID_FLOOR;
        else if (h % 19 === 0 && Math.abs(x - 60) > 2) t = T.VOID_WALL;
        else if (h % 6 === 0) t = T.VOID_CRACK;
        else t = T.VOID_FLOOR;
      } else if (x >= 48) {
        if (Math.abs(y - 31.5) <= 1.2 || (x >= 59 && x <= 61 && y >= 31)) t = T.PATH;
        else if (h % 17 === 0) t = T.OBSIDIAN;
        else t = T.DEEP_FLOOR;
      } else if (x >= 26) {
        if (Math.abs(y - 31.5) <= 1.2) t = T.PATH;
        else if (h % 17 === 0) t = T.PILLAR;
        else t = T.RUINS_FLOOR;
      } else {
        if ((x >= 16 && x <= 17 && y >= 6 && y <= 55) || (y >= 31 && y <= 32 && x >= 4 && x <= 26)) t = T.PATH;
        else if (h % 19 === 0) t = T.PINE;
        else if (h % 29 === 0) t = T.CRYSTAL;
        else if (h % 47 === 0) t = T.TURBINE;
        else t = T.GRASS;
      }
      map[y * MAP_W + x] = t;

      const ck = `${Math.floor(x / CHUNK_TILES)}_${Math.floor(y / CHUNK_TILES)}`;
      const pushProp = p => {
        if (!chunkProps.has(ck)) chunkProps.set(ck, []);
        chunkProps.get(ck).push(p);
      };

      // Walls & grounded 3/4 props placed in Y-sort list for true RPG depth occlusion!
      if (t === T.WALL || t === T.VOID_WALL) {
        pushProp({ tx: x, ty: y, sprite: t === T.VOID_WALL ? 'wall_crypt' : 'wall_keep', w: 32, h: 64, isWall: true, light: null });
      } else if (t === T.PINE) {
        pushProp({ tx: x, ty: y, sprite: 'prop_tree', w: 64, h: 96, light: null });
      } else if (t === T.TURBINE) {
        pushProp({ tx: x, ty: y, sprite: 'prop_dead_tree', w: 64, h: 96, light: null });
      } else if (t === T.CRYSTAL) {
        pushProp({ tx: x, ty: y, sprite: (h % 2 === 0) ? 'prop_rune_rock' : 'prop_rock', w: 32, h: 32, light: (h % 2 === 0) ? 'ichor' : null });
      } else if (t === T.PILLAR) {
        const isBraz = ((x * 7 + y * 13) % 5) === 0;
        pushProp({ tx: x, ty: y, sprite: isBraz ? 'prop_brazier' : 'prop_pillar', w: 32, h: isBraz ? 64 : 96, light: isBraz ? 'fire' : null });
      } else if (t === T.OBSIDIAN) {
        const isBraz = ((x * 11 + y * 3) % 4) === 0;
        pushProp({ tx: x, ty: y, sprite: isBraz ? 'prop_brazier' : 'prop_pillar', w: 32, h: isBraz ? 64 : 96, light: isBraz ? 'ichor' : null });
      }
    }
  }

  for (const fp of FIXED_PROPS) {
    const ck = `${Math.floor(fp.tx / CHUNK_TILES)}_${Math.floor(fp.ty / CHUNK_TILES)}`;
    if (!chunkProps.has(ck)) chunkProps.set(ck, []);
    chunkProps.get(ck).push(fp);
  }
}

export function isWalkable(x, y) {
  const tx = Math.floor(x), ty = Math.floor(y);
  if (tx < 1 || ty < 1 || tx >= MAP_W - 1 || ty >= MAP_H - 1) return false;
  return !SOLID.has(map[ty * MAP_W + tx]);
}

function draw9Slice(ctx, blobImg, tx, ty, px, py, sameFn) {
  if (!blobImg || !blobImg.complete || !blobImg.naturalWidth) return false;
  const n = sameFn(tx, ty - 1), s = sameFn(tx, ty + 1);
  const w = sameFn(tx - 1, ty), e = sameFn(tx + 1, ty);
  const col = !w ? 0 : (!e ? 2 : 1);
  const row = !n ? 0 : (!s ? 2 : 1);
  ctx.drawImage(blobImg, col * 32, row * 32, 32, 32, px, py, TILE, TILE);
  return true;
}

function getOrBuildChunk(cx, cy) {
  const key = `${cx}_${cy}`;
  if (chunkCanvases.has(key)) return chunkCanvases.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = CHUNK_PX;
  canvas.height = CHUNK_PX;
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = false;

  const W = SPRITES.world;
  const tx0 = cx * CHUNK_TILES, ty0 = cy * CHUNK_TILES;
  const tx1 = Math.min(MAP_W, tx0 + CHUNK_TILES);
  const ty1 = Math.min(MAP_H, ty0 + CHUNK_TILES);

  const isPathLike = (x, y) => {
    const v = tileAt(x, y);
    return v === T.PATH || v === T.RUNE || v === T.PORTAL || v === T.DECK;
  };
  const isRuinsLike = (x, y) => {
    const v = tileAt(x, y);
    return v === T.RUINS_FLOOR || v === T.PILLAR || v === T.DEEP_FLOOR || v === T.OBSIDIAN;
  };

  for (let ty = ty0; ty < ty1; ty++) {
    for (let tx = tx0; tx < tx1; tx++) {
      const t = map[ty * MAP_W + tx];
      const px = (tx - tx0) * TILE, py = (ty - ty0) * TILE;

      // Always paint base mossy grass first so transparent autotile corners blend smoothly!
      if (W.ground_moss?.naturalWidth) ctx.drawImage(W.ground_moss, px, py, TILE, TILE);
      else { ctx.fillStyle = '#1c2618'; ctx.fillRect(px, py, TILE, TILE); }

      if (t === T.PATH) {
        if (!draw9Slice(ctx, W.autotile_dirt, tx, ty, px, py, isPathLike)) {
          ctx.fillStyle = '#3b3328'; ctx.fillRect(px, py, TILE, TILE);
        }
      } else if (t === T.DECK || t === T.RUNE || t === T.PORTAL) {
        if (W.ground_keep?.naturalWidth) ctx.drawImage(W.ground_keep, px, py, TILE, TILE);
        else { ctx.fillStyle = '#2d3138'; ctx.fillRect(px, py, TILE, TILE); }
        if (t === T.RUNE) {
          ctx.fillStyle = 'rgba(218, 165, 86, 0.14)';
          ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
        } else if (t === T.PORTAL) {
          ctx.fillStyle = 'rgba(72, 215, 200, 0.24)';
          ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
        }
      } else if (t === T.RUINS_FLOOR || t === T.PILLAR) {
        // Rounded cobblestone border along the edge between Girder Woods & Hull Trenches (no straight cut!)
        if (!draw9Slice(ctx, W.autotile_cobble, tx, ty, px, py, isRuinsLike)) {
          if (W.ground_ruins?.naturalWidth) ctx.drawImage(W.ground_ruins, px, py, TILE, TILE);
        }
      } else if (t === T.DEEP_FLOOR || t === T.OBSIDIAN) {
        if (W.ground_ruins?.naturalWidth) ctx.drawImage(W.ground_ruins, px, py, TILE, TILE);
        else { ctx.fillStyle = '#23262d'; ctx.fillRect(px, py, TILE, TILE); }
        ctx.fillStyle = 'rgba(10, 12, 18, 0.24)';
        ctx.fillRect(px, py, TILE, TILE);
      } else if (t === T.VOID_FLOOR || t === T.VOID_CRACK) {
        const img = t === T.VOID_CRACK ? W.ground_rift_crack : W.ground_rift;
        if (img?.naturalWidth) ctx.drawImage(img, px, py, TILE, TILE);
        else { ctx.fillStyle = '#141924'; ctx.fillRect(px, py, TILE, TILE); }
      } else if (t === T.WALL || t === T.VOID_WALL) {
        ctx.fillStyle = '#181b20';
        ctx.fillRect(px, py, TILE, TILE);
      }

      // Grounded cast shadow right below any south-facing stone wall!
      const north = tileAt(tx, ty - 1);
      if ((north === T.WALL || north === T.VOID_WALL) && t !== T.WALL && t !== T.VOID_WALL) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
        ctx.fillRect(px, py, TILE, 6);
      }
    }
  }

  chunkCanvases.set(key, canvas);
  return canvas;
}

export function renderTilesAndCollectProps(ctx, camX, camY, w, h, zoom, now) {
  const hw = w / (2 * zoom) + TILE * 3;
  const hh = h / (2 * zoom) + TILE * 3;
  const left = camX - hw, right = camX + hw, top = camY - hh, bottom = camY + hh;

  const cx0 = Math.max(0, Math.floor(left / CHUNK_PX));
  const cy0 = Math.max(0, Math.floor(top / CHUNK_PX));
  const cx1 = Math.min(CHUNKS_X - 1, Math.floor(right / CHUNK_PX));
  const cy1 = Math.min(CHUNKS_Y - 1, Math.floor(bottom / CHUNK_PX));

  const props = [];
  for (let cy = cy0; cy <= cy1; cy++) {
    for (let cx = cx0; cx <= cx1; cx++) {
      const chunk = getOrBuildChunk(cx, cy);
      ctx.drawImage(chunk, cx * CHUNK_PX, cy * CHUNK_PX);

      const bucket = chunkProps.get(`${cx}_${cy}`);
      if (bucket) {
        for (let i = 0; i < bucket.length; i++) {
          const p = bucket[i];
          const px = (p.tx + 0.5) * TILE, py = (p.ty + 0.5) * TILE;
          if (px >= left && px <= right && py >= top && py <= bottom) props.push(p);
        }
      }
    }
  }

  // Subtle Grounded Keep Warp Circle
  const portalCx = 17 * TILE, portalCy = 32 * TILE;
  if (portalCx >= left && portalCx <= right && portalCy >= top && portalCy <= bottom) {
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.004);
    ctx.drawImage(SPRITES.fx.ichorGlow, portalCx - 38, portalCy - 38, 76, 76);
    ctx.strokeStyle = `rgba(76, 212, 192, ${0.42 + pulse * 0.25})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(portalCx, portalCy, 19 + pulse * 2, 0, Math.PI * 2); ctx.stroke();
  }

  return props;
}

export function drawWorldProp(ctx, p, now) {
  const pw = p.w || 32, ph = p.h || 32;
  const cx = (p.tx + 0.5) * TILE;
  const baseY = (p.ty + 1) * TILE;

  if (p.light === 'fire') {
    const flk = 68 + Math.sin(now * 0.012 + p.tx) * 6;
    ctx.drawImage(SPRITES.fx.fireGlow, Math.round(cx - flk / 2), Math.round(baseY - ph * 0.65 - flk / 2), flk, flk);
  } else if (p.light === 'ichor') {
    ctx.drawImage(SPRITES.fx.ichorGlow, Math.round(cx - 32), Math.round(baseY - ph * 0.5 - 32), 64, 64);
  }

  const img = SPRITES.world[p.sprite];
  if (img && img.complete && img.naturalWidth) {
    ctx.drawImage(img, Math.round(cx - pw / 2), Math.round(baseY - ph), pw, ph);
  }
}

export function renderMinimap(mmCtx, mmCanvas, player, mobs) {
  const w = mmCanvas.width, h = mmCanvas.height;
  const sw = w / MAP_W, sh = h / MAP_H;

  mmCtx.clearRect(0, 0, w, h);
  mmCtx.save();
  mmCtx.beginPath();
  mmCtx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
  mmCtx.clip();

  mmCtx.fillStyle = '#1d291a'; mmCtx.fillRect(0, 0, w, h);
  mmCtx.fillStyle = '#292c33'; mmCtx.fillRect(26 * sw, 0, 22 * sw, 46 * sh);
  mmCtx.fillStyle = '#1f2229'; mmCtx.fillRect(48 * sw, 0, 32 * sw, 46 * sh);
  mmCtx.fillStyle = '#141e29'; mmCtx.fillRect(44 * sw, 46 * sh, 36 * sw, 18 * sh);

  mmCtx.fillStyle = '#473e33';
  mmCtx.fillRect(16 * sw, 6 * sh, 2 * sw, 50 * sh);
  mmCtx.fillRect(4 * sw, 31 * sh, 57 * sw, 2 * sh);

  mmCtx.fillStyle = '#383d47'; mmCtx.fillRect(10 * sw, 26 * sh, 14 * sw, 13 * sh);
  mmCtx.strokeStyle = '#c49a52'; mmCtx.lineWidth = 1.2; mmCtx.strokeRect(10 * sw, 26 * sh, 14 * sw, 13 * sh);

  for (let i = 0; i < mobs.length; i++) {
    const m = mobs[i];
    if (!m.dead && m.def.isBoss) {
      mmCtx.fillStyle = '#f0b848';
      mmCtx.beginPath(); mmCtx.arc(m.x * sw, m.y * sh, 2.4, 0, Math.PI * 2); mmCtx.fill();
    }
  }

  mmCtx.fillStyle = '#ffffff';
  mmCtx.beginPath(); mmCtx.arc(player.x * sw, player.y * sh, 2.8, 0, Math.PI * 2); mmCtx.fill();
  mmCtx.strokeStyle = '#4cd4c0'; mmCtx.lineWidth = 1;
  mmCtx.beginPath(); mmCtx.arc(player.x * sw, player.y * sh, 4, 0, Math.PI * 2); mmCtx.stroke();

  mmCtx.restore();
}
