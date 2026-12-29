// Valkor Online — True Multi-Frame Animated Sprite Renderer (ZERO ctx.filter — 60 FPS Mobile!)
import { SPRITES, getTintedHeroSheet } from './sprites.js';
import { WEAPONS } from './data.js';
import { loc, t } from './i18n.js';

export function drawModularCharacter(g, cfg, x, y, opts = {}) {
  const scale = opts.scale || 1;
  const dir = opts.dir || 'down';
  const moving = !!opts.moving;
  const walkPhase = opts.walkPhase || 0;
  const time = opts.time || 0;
  const weaponMode = opts.weaponMode || null;
  const animState = opts.animState || 'idle';
  const animProg = opts.animProg || 0;
  const synergy = opts.synergy || null;
  const shieldOn = !!opts.shieldOn;
  const hurtFlash = !!opts.hurtFlash;

  const sheet = getTintedHeroSheet(cfg.body, cfg);
  const isMeleeAttack = animState === 'attack' && weaponMode === 'melee';
  const isCasting = animState === 'cast';
  const isRangedAtk = animState === 'attack' && weaponMode === 'ranged';

  // Pick exact row & frame column from our 4x3 (320x240, 80x80 cells) animated sprite sheet!
  let row = dir === 'up' ? 1 : 0;
  let col = 0;
  if (isMeleeAttack) {
    row = 2; // Real 4-frame glowing sword slash animation!
    col = Math.min(3, Math.floor(animProg * 4));
  } else if (moving) {
    col = Math.floor(walkPhase) % 4; // True 4-frame walk stride cycle!
  }

  const flipX = dir === 'left';
  const idleBreath = moving || isMeleeAttack ? 0 : Math.sin(time * 0.0038) * 0.8;

  g.save();
  g.translate(Math.round(x), Math.round(y));
  if (scale !== 1) g.scale(scale, scale);

  // Ground Shadow
  g.fillStyle = 'rgba(0, 0, 0, 0.48)';
  g.beginPath();
  g.ellipse(0, 14, 15, 6, 0, 0, Math.PI * 2);
  g.fill();

  // Casting Ichor Rune Ring under feet
  if (isCasting) {
    const r = 16 + Math.sin(animProg * Math.PI) * 6;
    g.strokeStyle = '#4cd4c0';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(0, 13, r, r * 0.42, 0, 0, Math.PI * 2);
    g.stroke();
  }

  // Boiler Aegis Shield Dome
  if (shieldOn) {
    g.strokeStyle = 'rgba(240, 178, 72, 0.82)';
    g.fillStyle = 'rgba(240, 178, 72, 0.1)';
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(0, -6, 26, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }

  g.save();
  if (flipX) g.scale(-1, 1);

  const drawSz = isMeleeAttack ? 68 : 60;
  if (sheet) {
    g.drawImage(sheet, col * 80, row * 80, 80, 80, Math.round(-drawSz / 2), Math.round(-drawSz + 17 + idleBreath), drawSz, drawSz);
  } else {
    g.fillStyle = '#525e6e';
    g.fillRect(-10, -24, 20, 36);
  }

  // Draw equipped weapon icon ONLY when not already holding the baked animated sword in Row 2!
  if (weaponMode && !isMeleeAttack) {
    const wDef = WEAPONS[weaponMode] || WEAPONS.melee;
    const wImg = SPRITES.icons[wDef.icon];
    if (wImg && wImg.complete && wImg.naturalWidth) {
      g.save();
      const handX = row === 1 ? -13 : 13;
      const handY = -6 + idleBreath;
      g.translate(handX, handY);
      if (weaponMode === 'melee') {
        g.rotate(-0.28 + Math.sin(time * 0.004) * 0.06);
        g.drawImage(wImg, -6, -22, 26, 26);
      } else if (weaponMode === 'ranged') {
        const recoil = isRangedAtk ? -Math.sin(animProg * Math.PI) * 5 : 0;
        g.translate(recoil, 0);
        g.rotate(0.15);
        g.drawImage(wImg, -8, -14, 25, 25);
      } else {
        const lift = isCasting ? -Math.sin(animProg * Math.PI) * 8 : Math.sin(time * 0.004) * 1.4;
        g.translate(0, lift);
        g.rotate(-0.18);
        g.drawImage(wImg, -6, -22, 26, 26);
      }
      g.restore();
    }
  }

  g.restore();

  // Fast hurt indicator ring (ZERO ctx.filter!)
  if (hurtFlash) {
    g.strokeStyle = 'rgba(255, 86, 86, 0.85)';
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(0, -10, 22, 0, Math.PI * 2);
    g.stroke();
  }

  // Active Synergy Orbiting Ember/Ichor Mote
  if (synergy && (synergy.magitek || synergy.overclock || synergy.resonance)) {
    const ang = time * 0.0038;
    const ox = Math.cos(ang) * 20, oy = -8 + Math.sin(ang) * 7;
    g.fillStyle = '#090a0d';
    g.beginPath(); g.arc(ox, oy, 3.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = synergy.magitek ? '#f0cf65' : synergy.overclock ? '#f08e35' : '#4cd4c0';
    g.beginPath(); g.arc(ox, oy, 2.4, 0, Math.PI * 2); g.fill();
  }

  g.restore();
}

export function drawHeroPortrait(ctx, cfg) {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 4, w * 0.5, h * 0.5, w * 0.72);
  grad.addColorStop(0, '#2c251f');
  grad.addColorStop(1, '#100e0d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const sheet = getTintedHeroSheet(cfg.body, cfg);
  if (sheet) {
    // Tight head-and-shoulders crop from Frame (0,0) (80x80 cell) of our animated sheet
    ctx.drawImage(sheet, 14, 4, 52, 46, 0, 0, w, h);
  }
}

export function drawEnemy(g, m, isTarget, now) {
  const px = Math.round(m.x * 40 + m.kbX + m.lungeX);
  const py = Math.round(m.y * 40 + m.kbY + m.lungeY);
  const drawSz = Math.round((m.def.drawSz || 50) * (m.isElite ? 1.15 : 1));
  const half = drawSz * 0.5;

  // Boss Telegraph Circle
  if (m.telegraph) {
    const prog = 1 - m.telegraph.timer / m.telegraph.maxTimer;
    const tx = m.telegraph.x * 40, ty = m.telegraph.y * 40, rad = m.telegraph.r * 40;
    g.fillStyle = `rgba(220, 72, 48, ${0.14 + prog * 0.25})`;
    g.beginPath(); g.arc(tx, ty, rad, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ff965a'; g.lineWidth = 2;
    g.beginPath(); g.arc(tx, ty, rad * prog, 0, Math.PI * 2); g.stroke();
  }

  // Golden Elite Ground Ring
  if (m.isElite) {
    g.strokeStyle = 'rgba(240, 198, 72, 0.78)';
    g.lineWidth = 2;
    g.beginPath(); g.ellipse(px, py + 12, half * 0.65, half * 0.28, 0, 0, Math.PI * 2); g.stroke();
  }

  // Red Target Lock Ground Ring
  if (isTarget) {
    const r = half * 0.68;
    g.strokeStyle = '#e8434f';
    g.lineWidth = 2;
    g.beginPath(); g.ellipse(px, py + 12, r, r * 0.42, 0, 0, Math.PI * 2); g.stroke();
  }

  // Chilled Frost Ring (replaces expensive ctx.filter hue-rotate!)
  if (m.chillTimer > 0) {
    g.strokeStyle = 'rgba(110, 224, 245, 0.85)';
    g.lineWidth = 2;
    g.beginPath(); g.ellipse(px, py + 12, half * 0.52, half * 0.22, 0, 0, Math.PI * 2); g.stroke();
  }

  // Ground Shadow
  g.fillStyle = 'rgba(0, 0, 0, 0.46)';
  g.beginPath();
  g.ellipse(px, py + 13, half * 0.54, half * 0.23, 0, 0, Math.PI * 2);
  g.fill();

  // Draw real 4-frame animated creature cell (256x64 strip -> 64x64 cell, ZERO ctx.filter!)
  const frame = m.def.isDummy ? (m.hitFlash > 0 ? (Math.floor(now * 0.03) % 4) : 0) : (Math.floor(m.animFrame) & 3);
  const strip = SPRITES.anim['mob_' + m.def.sprite];

  g.save();
  g.translate(px, py + 14);
  if (m.facingLeft) g.scale(-1, 1);
  if (strip && strip.complete && strip.naturalWidth) {
    g.drawImage(strip, frame * 64, 0, 64, 64, Math.round(-half), Math.round(-drawSz + 4), drawSz, drawSz);
  } else {
    g.fillStyle = '#55606e';
    g.fillRect(-12, -24, 24, 24);
  }
  g.restore();

  // Crisp fast hit impact burst (ZERO ctx.filter!)
  if (m.hitFlash > 0) {
    g.strokeStyle = 'rgba(255, 240, 195, 0.85)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(px - 10, py - half * 0.8); g.lineTo(px + 10, py - half * 0.2);
    g.moveTo(px + 10, py - half * 0.8); g.lineTo(px - 10, py - half * 0.2);
    g.stroke();
  }

  // Nameplate + HP Bar
  const topY = py - drawSz + 10;
  const label = m.def.isDummy ? t('dummyLabel') : `${m.isElite ? t('elitePrefix') : ''}${loc(m.def.name)} [${m.def.lv}]`;
  const lblCol = m.def.isBoss || m.isElite ? '#f5cf78' : '#f0d8c8';
  g.font = '700 10px "Inter", system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillStyle = 'rgba(0,0,0,0.88)'; g.fillText(label, px + 1, topY - 4);
  g.fillStyle = lblCol; g.fillText(label, px, topY - 5);

  if (!m.def.isDummy) {
    const bw = m.def.isBoss ? 56 : 36;
    g.fillStyle = '#090a0d'; g.fillRect(px - bw / 2 - 1, topY - 1, bw + 2, 5);
    g.fillStyle = '#2b1215'; g.fillRect(px - bw / 2, topY, bw, 3);
    g.fillStyle = m.def.isBoss ? '#e88b35' : '#cf303d';
    g.fillRect(px - bw / 2, topY, Math.round(bw * (m.hp / m.maxHp)), 3);
  }
}

export function drawNpc(g, npc, now) {
  const px = Math.round(npc.x * 40), py = Math.round(npc.y * 40);
  const bob = Math.sin(now * 0.0036 + px) * 1.1;

  g.fillStyle = 'rgba(0, 0, 0, 0.45)';
  g.beginPath(); g.ellipse(px, py + 14, 15, 6, 0, 0, Math.PI * 2); g.fill();

  const img = SPRITES.npcs[npc.sprite];
  const sz = 54;
  if (img && img.complete && img.naturalWidth) {
    g.drawImage(img, Math.round(px - sz / 2), Math.round(py - sz + 17 + bob), sz, sz);
  }

  const name = loc(npc.name);
  g.font = '700 10px "Inter", system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillStyle = 'rgba(0,0,0,0.9)'; g.fillText(name, px + 1, py - 39);
  g.fillStyle = npc.col; g.fillText(name, px, py - 40);
}
