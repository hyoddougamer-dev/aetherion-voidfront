// Valkor Online — 60 FPS Chunk-Cached Pixel-Art Terrain & Animated World Props
import { SPRITES } from './sprites.js';
import { getLang } from './i18n.js';

export const TILE = 40;
export const MAP_W = 80;
export const MAP_H = 64;
const CHUNK_TILES = 16; // 16x16 tiles = 640x640px per cached chunk (only 2-4 drawImage calls per frame!)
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
const chunkProps = new Map(); // pre-indexed props per chunk so zero per-frame tile scan!

const FIXED_PROPS = [
  { tx: 15, ty: 26, sprite: 'brazier', sz: 46, light: 'fire' },
  { tx: 18, ty: 26, sprite: 'brazier', sz: 46, light: 'fire' },
  { tx: 15, ty: 38, sprite: 'brazier', sz: 46, light: 'fire' },
  { tx: 18, ty: 38, sprite: 'brazier', sz: 46, light: 'fire' },
  { tx: 10, ty: 30, sprite: 'brazier', sz: 46, light: 'fire' },
  { tx: 23, ty: 30, sprite: 'brazier', sz: 46, light: 'fire' },
  { tx: 12, ty: 31, sprite: 'well',    sz: 62, light: 'ichor' },
  { tx: 21, ty: 31, sprite: 'forge',   sz: 64, light: 'fire' },
  { tx: 12, ty: 36, sprite: 'crates',  sz: 54, light: null },
  { tx: 21, ty: 36, sprite: 'crates',  sz: 54, light: null },
  { tx: 16, ty: 27, sprite: 'obelisk', sz: 58, light: 'ichor' },
  { tx: 13, ty: 20, sprite: 'turbine', sz: 78, light: null },
  { tx: 21, ty: 16, sprite: 'turbine', sz: 78, light: null },
  { tx: 32, ty: 27, sprite: 'turbine', sz: 82, light: null },
  { tx: 56, ty: 27, sprite: 'turbine', sz: 84, light: null }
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
        else if (h % 21 === 0) t = T.PINE;
        else if (h % 29 === 0) t = T.CRYSTAL;
        else if (h % 67 === 0) t = T.TURBINE;
        else t = T.GRASS;
      }
      map[y * MAP_W + x] = t;

      // Pre-index world props into their chunk bucket ONCE at startup!
      let prop = null;
      if (t === T.CRYSTAL) prop = { tx: x, ty: y, sprite: 'crystal', sz: 54, light: 'ichor' };
      else if (t === T.PINE) prop = { tx: x, ty: y, sprite: 'pine', sz: 68, light: null };
      else if (t === T.TURBINE) prop = { tx: x, ty: y, sprite: 'turbine', sz: 74, light: null };
      else if (t === T.PILLAR) {
        const isBraz = ((x * 7 + y * 13) % 5) === 0;
        prop = { tx: x, ty: y, sprite: isBraz ? 'brazier' : 'pillar', sz: isBraz ? 46 : 60, light: isBraz ? 'fire' : null };
      } else if (t === T.OBSIDIAN) {
        const isOb = ((x * 11 + y * 3) % 3) === 0;
        prop = { tx: x, ty: y, sprite: isOb ? 'obelisk' : 'pillar', sz: 62, light: isOb ? 'ichor' : null };
      }
      if (prop) {
        const ck = `${Math.floor(x / CHUNK_TILES)}_${Math.floor(y / CHUNK_TILES)}`;
        if (!chunkProps.has(ck)) chunkProps.set(ck, []);
        chunkProps.get(ck).push(prop);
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

function drawStoneWall(ctx, px, py, isRift) {
  ctx.fillStyle = isRift ? '#15121d' : '#18191e';
  ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = isRift ? '#2a2236' : '#3a3b42';
  ctx.fillRect(px + 1, py + 1, TILE - 2, 17);
  ctx.fillStyle = isRift ? '#493c5e' : '#59585c';
  ctx.fillRect(px + 1, py + 1, TILE - 2, 3);
  ctx.fillStyle = isRift ? '#1e1929' : '#26272d';
  ctx.fillRect(px + 1, py + 18, TILE - 2, 21);
  ctx.fillStyle = '#0d0e12';
  ctx.fillRect(px + 19, py + 2, 2, 15);
  ctx.fillRect(px + 9, py + 19, 2, 19);
  ctx.fillRect(px + 29, py + 19, 2, 19);
  ctx.fillStyle = isRift ? 'rgba(76, 212, 192, 0.5)' : 'rgba(196, 134, 62, 0.28)';
  ctx.fillRect(px + (isRift ? 10 : 4), py + (isRift ? 25 : 16), isRift ? 20 : TILE - 8, 2);
}

function getOrBuildChunk(cx, cy) {
  const key = `${cx}_${cy}`;
  if (chunkCanvases.has(key)) return chunkCanvases.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = CHUNK_PX;
  canvas.height = CHUNK_PX;
  const ctx = canvas.getContext('2d', { alpha: false });

  const mkPat = k => {
    const im = SPRITES.tiles[k];
    return im && im.complete && im.naturalWidth ? ctx.createPattern(im, 'repeat') : null;
  };
  const patCobble = mkPat('cobble');
  const patMoss = mkPat('moss');
  const patHull = mkPat('hull');
  const patIchor = mkPat('ichor_stone');

  const tx0 = cx * CHUNK_TILES, ty0 = cy * CHUNK_TILES;
  const tx1 = Math.min(MAP_W, tx0 + CHUNK_TILES);
  const ty1 = Math.min(MAP_H, ty0 + CHUNK_TILES);

  for (let ty = ty0; ty < ty1; ty++) {
    for (let tx = tx0; tx < tx1; tx++) {
      const t = map[ty * MAP_W + tx];
      const px = (tx - tx0) * TILE, py = (ty - ty0) * TILE;

      if (t === T.GRASS || t === T.CRYSTAL || t === T.PINE || t === T.TURBINE) {
        ctx.fillStyle = patMoss || '#1e241b';
        ctx.fillRect(px, py, TILE, TILE);
      } else if (t === T.PATH || t === T.DECK || t === T.RUNE || t === T.PORTAL) {
        ctx.fillStyle = patCobble || '#262930';
        ctx.fillRect(px, py, TILE, TILE);
        if (t === T.RUNE) {
          ctx.fillStyle = 'rgba(218, 165, 86, 0.11)';
          ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
        } else if (t === T.PORTAL) {
          ctx.fillStyle = 'rgba(76, 212, 192, 0.22)';
          ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
        }
      } else if (t === T.WALL) {
        drawStoneWall(ctx, px, py, false);
      } else if (t === T.RUINS_FLOOR || t === T.PILLAR) {
        ctx.fillStyle = patHull || '#262425';
        ctx.fillRect(px, py, TILE, TILE);
      } else if (t === T.DEEP_FLOOR || t === T.OBSIDIAN) {
        ctx.fillStyle = patHull || '#201f23';
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = 'rgba(14, 12, 18, 0.28)';
        ctx.fillRect(px, py, TILE, TILE);
      } else if (t === T.VOID_FLOOR || t === T.VOID_CRACK) {
        ctx.fillStyle = patIchor || '#171921';
        ctx.fillRect(px, py, TILE, TILE);
        if (t === T.VOID_CRACK) {
          ctx.fillStyle = 'rgba(76, 212, 192, 0.14)';
          ctx.fillRect(px, py, TILE, TILE);
        }
      } else if (t === T.VOID_WALL) {
        drawStoneWall(ctx, px, py, true);
      }
    }
  }

  chunkCanvases.set(key, canvas);
  return canvas;
}

export function renderTilesAndCollectProps(ctx, camX, camY, w, h, zoom, now) {
  const hw = w / (2 * zoom) + TILE * 2;
  const hh = h / (2 * zoom) + TILE * 2;
  const left = camX - hw, right = camX + hw, top = camY - hh, bottom = camY + hh;

  const cx0 = Math.max(0, Math.floor(left / CHUNK_PX));
  const cy0 = Math.max(0, Math.floor(top / CHUNK_PX));
  const cx1 = Math.min(CHUNKS_X - 1, Math.floor(right / CHUNK_PX));
  const cy1 = Math.min(CHUNKS_Y - 1, Math.floor(bottom / CHUNK_PX));

  const props = [];
  for (let cy = cy0; cy <= cy1; cy++) {
    for (let cx = cx0; cx <= cx1; cx++) {
      // Single blazing-fast blit per visible 640x640 chunk!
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

  // Subtle animated Town Center Warp Ring (uses pre-baked ichorGlow!)
  const portalCx = 17 * TILE, portalCy = 32 * TILE;
  if (portalCx >= left && portalCx <= right && portalCy >= top && portalCy <= bottom) {
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.004);
    ctx.drawImage(SPRITES.fx.ichorGlow, portalCx - 44, portalCy - 44, 88, 88);
    ctx.strokeStyle = `rgba(76, 212, 192, ${0.42 + pulse * 0.25})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(portalCx, portalCy, 22 + pulse * 2.5, 0, Math.PI * 2); ctx.stroke();
  }

  return props;
}

export function drawWorldProp(ctx, p, now) {
  const cx = (p.tx + 0.5) * TILE;
  const cy = (p.ty + 0.78) * TILE;
  const sz = p.sz || 56;

  // Blazing fast pre-baked ambient glow (ZERO createRadialGradient!)
  if (p.light === 'fire') {
    const gsz = sz * 2.2;
    ctx.drawImage(SPRITES.fx.fireGlow, Math.round(cx - gsz / 2), Math.round(cy - sz * 0.45 - gsz / 2), gsz, gsz);
  } else if (p.light === 'ichor') {
    const gsz = sz * 2.0;
    ctx.drawImage(SPRITES.fx.ichorGlow, Math.round(cx - gsz / 2), Math.round(cy - sz * 0.4 - gsz / 2), gsz, gsz);
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, sz * 0.35, sz * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Animated 3-frame flickering fire for braziers!
  if (p.sprite === 'brazier') {
    const anim = SPRITES.anim.brazier;
    if (anim && anim.complete && anim.naturalWidth) {
      const frame = Math.floor(now * 0.009 + p.tx * 1.7) % 3;
      ctx.drawImage(anim, frame * 64, 0, 64, 64, Math.round(cx - sz / 2), Math.round(cy - sz * 0.88), sz, sz);
      return;
    }
  }

  const img = SPRITES.props[p.sprite];
  if (img && img.complete && img.naturalWidth) {
    ctx.drawImage(img, Math.round(cx - sz / 2), Math.round(cy - sz * 0.88), sz, sz);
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

  mmCtx.fillStyle = '#21291e'; mmCtx.fillRect(0, 0, w, h);
  mmCtx.fillStyle = '#2a2626'; mmCtx.fillRect(26 * sw, 0, 22 * sw, 46 * sh);
  mmCtx.fillStyle = '#212026'; mmCtx.fillRect(48 * sw, 0, 32 * sw, 46 * sh);
  mmCtx.fillStyle = '#18242a'; mmCtx.fillRect(44 * sw, 46 * sh, 36 * sw, 18 * sh);

  mmCtx.fillStyle = '#3d3c3a';
  mmCtx.fillRect(16 * sw, 6 * sh, 2 * sw, 50 * sh);
  mmCtx.fillRect(4 * sw, 31 * sh, 57 * sw, 2 * sh);

  mmCtx.fillStyle = '#3a3c42'; mmCtx.fillRect(10 * sw, 26 * sh, 14 * sw, 13 * sh);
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
