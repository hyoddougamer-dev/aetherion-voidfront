// 80x64 Connected 5-Zone Vertical Progression World (Posto Aether-01 -> Fenda do Vazio)

export const TILE = 40;
export const MAP_W = 80;
export const MAP_H = 64;

export const T = {
  GRASS: 0,
  PATH: 1,
  DECK: 2,
  RUNE: 3,
  WALL: 4,
  CRYSTAL: 5,
  RUINS_FLOOR: 6,
  PILLAR: 7,
  DEEP_FLOOR: 8,
  OBSIDIAN: 9,
  VOID_FLOOR: 10,
  VOID_CRACK: 11,
  VOID_WALL: 12,
  PORTAL: 13
};

const SOLID = new Set([T.WALL, T.CRYSTAL, T.PILLAR, T.OBSIDIAN, T.VOID_WALL]);

export const map = new Uint8Array(MAP_W * MAP_H);

export function isSafeZone(tx, ty) {
  return tx >= 10 && tx <= 23 && ty >= 26 && ty <= 38;
}

export function getZone(x, y) {
  const tx = Math.floor(x), ty = Math.floor(y);
  if (isSafeZone(tx, ty)) return { id: 'outpost', name: 'POSTO AETHER-01', safe: true, minLv: 1 };
  if (y >= 46 && x >= 44) return { id: 'void', name: 'FENDA DO VAZIO [16-19]', safe: false, minLv: 16 };
  if (x >= 48 && y < 46) return { id: 'deep', name: 'RUINAS PROFUNDAS [11-15]', safe: false, minLv: 11 };
  if (x >= 26 && y < 46) return { id: 'ruins', name: 'RUINAS EXTERIORES [6-10]', safe: false, minLv: 6 };
  return { id: 'glade', name: 'CLAREIRA CRISTAL [1-5]', safe: false, minLv: 1 };
}

export function buildWorldMap() {
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      let t = T.GRASS;
      const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;

      if (x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1) {
        t = (y >= 46 && x >= 44) ? T.VOID_WALL : T.WALL;
      } else if (x >= 10 && x <= 23 && y >= 26 && y <= 38) {
        // Posto Aether-01 (Safe Hub)
        const border = x === 10 || x === 23 || y === 26 || y === 38;
        const gate = (x >= 16 && x <= 17) || (y >= 31 && y <= 32);
        if (border && !gate) t = T.WALL;
        else if ((x === 16 || x === 17) && (y === 31 || y === 32)) t = T.PORTAL;
        else if (x === 16 || x === 17 || y === 31 || y === 32) t = T.RUNE;
        else t = T.DECK;
      } else if (y >= 46 && x >= 44) {
        // Zone 5: Fenda do Vazio (Lv 16-19)
        const distBoss = Math.hypot(x - 66, y - 56);
        if (distBoss < 6) t = (h % 5 === 0) ? T.VOID_CRACK : T.VOID_FLOOR;
        else if (h % 19 === 0 && Math.abs(x - 60) > 2) t = T.VOID_WALL;
        else if (h % 6 === 0) t = T.VOID_CRACK;
        else t = T.VOID_FLOOR;
      } else if (x >= 48) {
        // Zone 4: Ruinas Profundas (Lv 11-15)
        if (Math.abs(y - 31.5) <= 1.2 || (x >= 59 && x <= 61 && y >= 31)) t = T.PATH;
        else if (h % 17 === 0) t = T.OBSIDIAN;
        else t = T.DEEP_FLOOR;
      } else if (x >= 26) {
        // Zone 3: Ruinas Exteriores (Lv 6-10)
        if (Math.abs(y - 31.5) <= 1.2) t = T.PATH;
        else if (h % 17 === 0) t = T.PILLAR;
        else t = T.RUINS_FLOOR;
      } else {
        // Zone 2: Clareira de Cristal (Lv 1-5)
        if ((x >= 16 && x <= 17 && y >= 6 && y <= 55) || (y >= 31 && y <= 32 && x >= 4 && x <= 26)) t = T.PATH;
        else if (h % 19 === 0) t = T.CRYSTAL;
        else t = T.GRASS;
      }
      map[y * MAP_W + x] = t;
    }
  }
}

export function isWalkable(x, y) {
  const tx = Math.floor(x), ty = Math.floor(y);
  if (tx < 1 || ty < 1 || tx >= MAP_W - 1 || ty >= MAP_H - 1) return false;
  return !SOLID.has(map[ty * MAP_W + tx]);
}

export function renderTilesAndCollectProps(ctx, camX, camY, w, h, zoom, now) {
  const hw = w / (2 * zoom) + TILE;
  const hh = h / (2 * zoom) + TILE;
  const x0 = Math.max(0, Math.floor((camX - hw) / TILE));
  const y0 = Math.max(0, Math.floor((camY - hh) / TILE));
  const x1 = Math.min(MAP_W - 1, Math.ceil((camX + hw) / TILE));
  const y1 = Math.min(MAP_H - 1, Math.ceil((camY + hh) / TILE));

  const pulse = 0.5 + 0.5 * Math.sin(now * 0.004);
  const props = [];

  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const t = map[ty * MAP_W + tx];
      const px = tx * TILE, py = ty * TILE;

      if (t === T.GRASS || t === T.CRYSTAL) {
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#112627' : '#132b2c';
        ctx.fillRect(px, py, TILE, TILE);
        if (((tx * 17 + ty * 31) % 7) === 0) {
          ctx.fillStyle = '#1b3e3f';
          ctx.fillRect(px + 9, py + 11, 3, 6);
          ctx.fillRect(px + 24, py + 24, 3, 5);
        }
        if (t === T.CRYSTAL) props.push({ tx, ty, t });
      } else if (t === T.PATH) {
        ctx.fillStyle = '#242936';
        ctx.fillRect(px, py, TILE, TILE);
        ctx.strokeStyle = '#1a1f2b'; ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
      } else if (t === T.DECK) {
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#182130' : '#1a2434';
        ctx.fillRect(px, py, TILE, TILE);
        ctx.strokeStyle = 'rgba(65, 90, 125, 0.25)'; ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
      } else if (t === T.RUNE) {
        ctx.fillStyle = '#182232';
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = `rgba(60, 224, 255, ${0.09 + pulse * 0.08})`;
        ctx.fillRect(px + 18, py, 4, TILE);
        ctx.fillRect(px, py + 18, TILE, 4);
      } else if (t === T.PORTAL) {
        ctx.fillStyle = '#152236';
        ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = `rgba(70, 200, 240, ${0.22 + pulse * 0.18})`;
        ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
      } else if (t === T.WALL) {
        ctx.fillStyle = '#0d131d'; ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = '#33435c'; ctx.fillRect(px + 1, py + 1, TILE - 2, 16);
        ctx.fillStyle = '#475c7d'; ctx.fillRect(px + 1, py + 1, TILE - 2, 3);
        ctx.fillStyle = '#1d2738'; ctx.fillRect(px + 1, py + 17, TILE - 2, 21);
        ctx.fillStyle = 'rgba(60, 224, 255, 0.45)'; ctx.fillRect(px + 8, py + 24, TILE - 16, 2);
      } else if (t === T.RUINS_FLOOR || t === T.PILLAR) {
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#201e2e' : '#242233';
        ctx.fillRect(px, py, TILE, TILE);
        ctx.strokeStyle = '#171521'; ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
        if (t === T.PILLAR) props.push({ tx, ty, t });
      } else if (t === T.DEEP_FLOOR || t === T.OBSIDIAN) {
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#1b1a24' : '#201f2b';
        ctx.fillRect(px, py, TILE, TILE);
        if (((tx * 13 + ty * 29) % 11) === 0) {
          ctx.fillStyle = 'rgba(255, 138, 54, 0.25)';
          ctx.fillRect(px + 12, py + 18, 14, 2);
        }
        if (t === T.OBSIDIAN) props.push({ tx, ty, t });
      } else if (t === T.VOID_FLOOR || t === T.VOID_CRACK) {
        ctx.fillStyle = '#160d21';
        ctx.fillRect(px, py, TILE, TILE);
        if (t === T.VOID_CRACK) {
          ctx.strokeStyle = `rgba(199, 125, 255, ${0.42 + pulse * 0.35})`;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(px + 6, py + 34); ctx.lineTo(px + 18, py + 18); ctx.lineTo(px + 32, py + 8); ctx.stroke();
        }
      } else if (t === T.VOID_WALL) {
        ctx.fillStyle = '#0a0512'; ctx.fillRect(px, py, TILE, TILE);
        ctx.fillStyle = '#4c1d75'; ctx.fillRect(px + 3, py + 3, TILE - 6, 16);
        ctx.fillStyle = '#2d1047'; ctx.fillRect(px + 3, py + 19, TILE - 6, 17);
        ctx.fillStyle = '#e078ff'; ctx.fillRect(px + 12, py + 22, 16, 4);
      }
    }
  }

  // Animated Outpost Portal Ring
  const portalCx = 17 * TILE, portalCy = 32 * TILE;
  ctx.strokeStyle = `rgba(70, 200, 240, ${0.48 + pulse * 0.35})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(portalCx, portalCy, 24 + pulse * 4, 0, Math.PI * 2); ctx.stroke();
  ctx.save(); ctx.translate(portalCx, portalCy); ctx.rotate(now * 0.0014);
  ctx.strokeStyle = 'rgba(183, 125, 255, 0.6)'; ctx.strokeRect(-14, -14, 28, 28); ctx.restore();

  return props;
}

export function drawWorldProp(ctx, p, pulse) {
  const cx = (p.tx + 0.5) * TILE, cy = (p.ty + 0.5) * TILE;
  if (p.t === T.CRYSTAL) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(cx, cy + 12, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(60, 224, 255, ${0.14 + pulse * 0.1})`; ctx.beginPath(); ctx.arc(cx, cy, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#189ec7'; ctx.strokeStyle = '#08121a'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(cx, cy - 18); ctx.lineTo(cx + 11, cy + 10); ctx.lineTo(cx - 11, cy + 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8ef4ff'; ctx.beginPath(); ctx.moveTo(cx, cy - 14); ctx.lineTo(cx + 4, cy + 6); ctx.lineTo(cx - 4, cy + 6); ctx.closePath(); ctx.fill();
  } else if (p.t === T.PILLAR) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(cx - 13, cy + 8, 26, 8);
    ctx.fillStyle = '#403d59'; ctx.strokeStyle = '#090b12'; ctx.lineWidth = 1.6;
    ctx.fillRect(cx - 11, cy - 18, 22, 30); ctx.strokeRect(cx - 11, cy - 18, 22, 30);
    ctx.fillStyle = '#5e5a80'; ctx.fillRect(cx - 11, cy - 18, 22, 6);
    ctx.fillStyle = '#e0a938'; ctx.fillRect(cx - 2, cy - 8, 4, 15);
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(cx - 14, cy + 8, 28, 8);
    ctx.fillStyle = '#2d3140'; ctx.strokeStyle = '#080a10'; ctx.lineWidth = 1.6;
    ctx.fillRect(cx - 12, cy - 16, 24, 28); ctx.strokeRect(cx - 12, cy - 16, 24, 28);
    ctx.fillStyle = '#ff7b36'; ctx.fillRect(cx - 3, cy - 7, 6, 12);
  }
}

export function renderMinimap(mmCtx, mmCanvas, player, mobs) {
  const sw = mmCanvas.width / MAP_W, sh = mmCanvas.height / MAP_H;
  mmCtx.fillStyle = '#112627'; mmCtx.fillRect(0, 0, mmCanvas.width, mmCanvas.height);
  mmCtx.fillStyle = '#222030'; mmCtx.fillRect(26 * sw, 0, 22 * sw, 46 * sh);
  mmCtx.fillStyle = '#1c1b26'; mmCtx.fillRect(48 * sw, 0, 32 * sw, 46 * sh);
  mmCtx.fillStyle = '#221036'; mmCtx.fillRect(44 * sw, 46 * sh, 36 * sw, 18 * sh);
  mmCtx.fillStyle = '#1d3652'; mmCtx.fillRect(10 * sw, 26 * sh, 14 * sw, 13 * sh);
  mmCtx.strokeStyle = '#46c8f0'; mmCtx.lineWidth = 1; mmCtx.strokeRect(10 * sw, 26 * sh, 14 * sw, 13 * sh);

  for (const m of mobs) {
    if (!m.dead && m.def.isBoss) {
      mmCtx.fillStyle = '#ffd46b';
      mmCtx.fillRect(m.x * sw - 2, m.y * sh - 2, 4, 4);
    }
  }
  mmCtx.fillStyle = '#ffffff';
  mmCtx.fillRect(player.x * sw - 2, player.y * sh - 2, 4, 4);
}
