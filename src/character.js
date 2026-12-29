// Valkor Online — Native 4-Direction Universal LPC Paper-Doll Hero, NPC & Monster Renderer (Zero Levitation, 60 FPS!)
import { SPRITES, getComposedCharacterSheets } from './sprites.js';
import { GEAR_DB } from './data.js';
import { TILE } from './world.js';
import { loc, t } from './i18n.js';

const DIR_ROW = { up: 0, left: 1, down: 2, right: 3 };

export function drawModularCharacter(g, cfg, x, y, opts = {}) {
  const scale = opts.scale || 1;
  const dir = opts.dir || 'down';
  const moving = !!opts.moving;
  const walkPhase = opts.walkPhase || 0;
  const time = opts.time || 0;
  const weaponMode = opts.weaponMode || null;
  const equipArmorId = opts.equipArmorId || null;
  const animState = opts.animState || 'idle';
  const animProg = opts.animProg || 0;
  const synergy = opts.synergy || null;
  const shieldOn = !!opts.shieldOn;
  const hurtFlash = !!opts.hurtFlash;

  const armorTier = equipArmorId && GEAR_DB[equipArmorId] ? GEAR_DB[equipArmorId].tier : 0;
  const sheets = getComposedCharacterSheets(cfg, armorTier, true);

  const row = DIR_ROW[dir] ?? 2;
  const isMeleeAtk = animState === 'attack' && weaponMode === 'melee';
  const isRangedAtk = animState === 'attack' && weaponMode === 'ranged';
  const isCast = animState === 'cast';

  // Pick exact native LPC animation sheet & frame column!
  let animKey = 'walk';
  let col = 0;
  if (isMeleeAtk) {
    animKey = 'slash';
    col = Math.min(5, Math.floor(animProg * 6));
  } else if (isRangedAtk || isCast) {
    animKey = 'thrust';
    col = Math.min(7, Math.floor(animProg * 8));
  } else if (moving) {
    animKey = 'walk';
    col = 1 + (Math.floor(walkPhase) % 8); // Full 8-frame LPC stride cycle!
  }

  g.save();
  g.translate(Math.round(x), Math.round(y));
  if (scale !== 1) g.scale(scale, scale);

  // Casting Ichor Rune Ring under feet
  if (isCast) {
    const r = 14 + Math.sin(animProg * Math.PI) * 5;
    g.strokeStyle = '#4cd4c0';
    g.lineWidth = 1.6;
    g.beginPath();
    g.ellipse(0, 1, r, r * 0.42, 0, 0, Math.PI * 2);
    g.stroke();
  }

  // Boiler Aegis Shield Dome
  if (shieldOn) {
    g.strokeStyle = 'rgba(240, 178, 72, 0.78)';
    g.fillStyle = 'rgba(240, 178, 72, 0.09)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(0, -18, 22, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }

  // Draw LPC sprites anchored flush to feet at (0, 0)! (LPC feet rest around y=60 in 64x64 cell)
  const ox = -32, oy = -58;
  const L = SPRITES.lpc;

  // Background weapon layer (when facing up or swinging behind torso)
  if (weaponMode === 'melee' && isMeleeAtk && L.wpn_sword_slash_bg?.naturalWidth) {
    g.drawImage(L.wpn_sword_slash_bg, col * 192, row * 192, 192, 192, ox - 64, oy - 64, 192, 192);
  } else if (weaponMode === 'arcane') {
    const bgImg = isCast ? L.wpn_staff_thrust_bg : L.wpn_staff_walk_bg;
    if (bgImg?.naturalWidth) {
      if (isCast) g.drawImage(bgImg, col * 192, row * 192, 192, 192, ox - 64, oy - 64, 192, 192);
      else g.drawImage(bgImg, col * 64, row * 64, 64, 64, ox, oy, 64, 64);
    }
  }

  // Main Composed Paper-Doll Body (Shadow + Cape + Skin + Face + Eyes + Pants + Boots + Armor T0..T4 + Hair)
  const sheet = sheets?.[animKey];
  if (sheet) {
    g.drawImage(sheet, col * 64, row * 64, 64, 64, ox, oy, 64, 64);
  } else {
    g.fillStyle = '#4e5663';
    g.fillRect(-8, -32, 16, 32);
  }

  // Foreground synced weapon layer!
  if (weaponMode === 'melee') {
    if (isMeleeAtk && L.wpn_sword_slash?.naturalWidth) {
      g.drawImage(L.wpn_sword_slash, col * 192, row * 192, 192, 192, ox - 64, oy - 64, 192, 192);
    } else if (L.wpn_sword_walk?.naturalWidth) {
      g.drawImage(L.wpn_sword_walk, col * 64, row * 64, 64, 64, ox, oy, 64, 64);
    }
  } else if (weaponMode === 'ranged') {
    const xImg = isRangedAtk ? L.wpn_xbow_thrust : L.wpn_xbow_walk;
    if (xImg?.naturalWidth) g.drawImage(xImg, col * 64, row * 64, 64, 64, ox, oy, 64, 64);
  } else if (weaponMode === 'arcane') {
    const fgImg = isCast ? L.wpn_staff_thrust : L.wpn_staff_walk;
    if (fgImg?.naturalWidth) {
      if (isCast) g.drawImage(fgImg, col * 192, row * 192, 192, 192, ox - 64, oy - 64, 192, 192);
      else g.drawImage(fgImg, col * 64, row * 64, 64, 64, ox, oy, 64, 64);
    }
  }

  // Subtle grounded hurt flash (tiny flash under feet — never a giant ugly circle!)
  if (hurtFlash) {
    g.fillStyle = 'rgba(232, 68, 72, 0.38)';
    g.beginPath();
    g.ellipse(0, 0, 14, 6, 0, 0, Math.PI * 2);
    g.fill();
  }

  // Active Synergy Orbiting Mote
  if (synergy && (synergy.magitek || synergy.overclock || synergy.resonance)) {
    const ang = time * 0.004;
    const mx = Math.cos(ang) * 18, my = -22 + Math.sin(ang) * 5;
    g.fillStyle = '#090a0d'; g.beginPath(); g.arc(mx, my, 3, 0, Math.PI * 2); g.fill();
    g.fillStyle = synergy.magitek ? '#f0cf65' : synergy.overclock ? '#f08e35' : '#4cd4c0';
    g.beginPath(); g.arc(mx, my, 2, 0, Math.PI * 2); g.fill();
  }

  g.restore();
}

export function drawHeroPortrait(ctx, cfg, equipArmorId = null) {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 4, w * 0.5, h * 0.5, w * 0.72);
  grad.addColorStop(0, '#2c251f');
  grad.addColorStop(1, '#100e0d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const armorTier = equipArmorId && GEAR_DB[equipArmorId] ? GEAR_DB[equipArmorId].tier : 0;
  const sheets = getComposedCharacterSheets(cfg, armorTier, true);
  if (sheets?.walk) {
    // Crisp head-and-shoulders crop from Row 2 (DOWN), Col 0 of the 64x64 LPC character!
    ctx.drawImage(sheets.walk, 16, 128 + 10, 32, 32, 0, 0, w, h);
  }
}

export function drawEnemy(g, m, isTarget, now) {
  const px = Math.round(m.x * TILE + m.kbX + m.lungeX);
  const py = Math.round(m.y * TILE + m.kbY + m.lungeY);
  const cell = m.def.cell || 64;
  const drawSz = Math.round((m.def.drawSz || 54) * (m.isElite ? 1.15 : 1));
  const half = Math.round(drawSz / 2);

  // Boss Telegraph Circle
  if (m.telegraph) {
    const prog = 1 - m.telegraph.timer / m.telegraph.maxTimer;
    const tx = m.telegraph.x * TILE, ty = m.telegraph.y * TILE, rad = m.telegraph.r * TILE;
    g.fillStyle = `rgba(220, 72, 48, ${0.14 + prog * 0.24})`;
    g.beginPath(); g.arc(tx, ty, rad, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ff965a'; g.lineWidth = 1.8;
    g.beginPath(); g.arc(tx, ty, rad * prog, 0, Math.PI * 2); g.stroke();
  }

  // Golden Elite Ground Ring
  if (m.isElite) {
    g.strokeStyle = 'rgba(240, 198, 72, 0.8)';
    g.lineWidth = 1.8;
    g.beginPath(); g.ellipse(px, py, half * 0.56, half * 0.24, 0, 0, Math.PI * 2); g.stroke();
  }

  // Red Target Lock Ground Ring
  if (isTarget) {
    g.strokeStyle = '#e8434f';
    g.lineWidth = 1.8;
    g.beginPath(); g.ellipse(px, py, half * 0.6, half * 0.26, 0, 0, Math.PI * 2); g.stroke();
  }

  // Chilled Frost Ground Ring
  if (m.chillTimer > 0) {
    g.strokeStyle = 'rgba(110, 224, 245, 0.85)';
    g.lineWidth = 1.6;
    g.beginPath(); g.ellipse(px, py, half * 0.46, half * 0.2, 0, 0, Math.PI * 2); g.stroke();
  }

  // Ground Contact Shadow right under creature feet
  g.fillStyle = 'rgba(0, 0, 0, 0.36)';
  g.beginPath();
  g.ellipse(px, py + 1, half * 0.44, half * 0.18, 0, 0, Math.PI * 2);
  g.fill();

  // Native 4-Direction x 4-Frame Monster Sheet (UP=0, LEFT=1, DOWN=2, RIGHT=3)
  const row = DIR_ROW[m.dir || 'down'] ?? 2;
  const col = m.def.isDummy ? (m.hitFlash > 0 ? (Math.floor(now * 0.03) & 3) : 0) : (Math.floor(m.animFrame) & 3);
  const sheet = SPRITES.mobs[m.def.sprite];

  if (sheet && sheet.complete && sheet.naturalWidth) {
    g.drawImage(sheet, col * cell, row * cell, cell, cell, px - half, py - drawSz + 4, drawSz, drawSz);
  }

  // Fast crisp impact cross on hit
  if (m.hitFlash > 0) {
    g.strokeStyle = 'rgba(255, 240, 195, 0.88)';
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(px - 8, py - half * 0.9); g.lineTo(px + 8, py - half * 0.35);
    g.moveTo(px + 8, py - half * 0.9); g.lineTo(px - 8, py - half * 0.35);
    g.stroke();
  }

  // Nameplate + HP Bar
  const topY = py - Math.round(drawSz * 0.82);
  const label = m.def.isDummy ? t('dummyLabel') : `${m.isElite ? t('elitePrefix') : ''}${loc(m.def.name)} [${m.def.lv}]`;
  const lblCol = m.def.isBoss || m.isElite ? '#f5cf78' : '#f0d8c8';
  g.font = '700 9.5px "Inter", system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillStyle = 'rgba(0,0,0,0.88)'; g.fillText(label, px + 1, topY - 4);
  g.fillStyle = lblCol; g.fillText(label, px, topY - 5);

  if (!m.def.isDummy) {
    const bw = m.def.isBoss ? 52 : 34;
    g.fillStyle = '#090a0d'; g.fillRect(px - bw / 2 - 1, topY - 1, bw + 2, 5);
    g.fillStyle = '#2b1215'; g.fillRect(px - bw / 2, topY, bw, 3);
    g.fillStyle = m.def.isBoss ? '#e88b35' : '#cf303d';
    g.fillRect(px - bw / 2, topY, Math.round(bw * (m.hp / m.maxHp)), 3);
  }
}

export function drawNpc(g, npc, now) {
  const px = Math.round(npc.x * TILE), py = Math.round(npc.y * TILE);
  const sheets = getComposedCharacterSheets(npc.look, npc.armorTier || 0, npc.cape !== false);
  if (sheets?.walk) {
    // Draw facing DOWN (row 2), idle stance (col 0), anchored flush to feet!
    g.drawImage(sheets.walk, 0, 128, 64, 64, px - 32, py - 58, 64, 64);
  }

  const name = loc(npc.name);
  g.font = '700 9.5px "Inter", system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillStyle = 'rgba(0,0,0,0.9)'; g.fillText(name, px + 1, py - 50);
  g.fillStyle = npc.col; g.fillText(name, px, py - 51);
}
