// Valkor Online — Pixel-Art Hero (Modular Male/Female), Enemy & NPC Renderer
import { SPRITES, getTintedHeroSprite } from './sprites.js';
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

  const facingBack = dir === 'up';
  const flipX = dir === 'left';
  const sprite = getTintedHeroSprite(cfg.body, facingBack, cfg);

  const bob = moving ? -Math.abs(Math.sin(walkPhase)) * 3.4 : Math.sin(time * 0.0036) * 0.9;
  const tilt = moving ? Math.sin(walkPhase) * 0.055 : 0;
  const isAttacking = animState === 'attack';
  const isCasting = animState === 'cast';
  const lunge = isAttacking ? Math.sin(animProg * Math.PI) * 5.5 : 0;

  g.save();
  g.translate(x, y);
  g.scale(scale, scale);

  // Soft Ground Shadow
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
    g.strokeStyle = 'rgba(240, 178, 72, 0.8)';
    g.fillStyle = 'rgba(240, 178, 72, 0.1)';
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(0, -6, 25, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }

  g.save();
  if (flipX) g.scale(-1, 1);
  g.translate(lunge, bob);
  g.rotate(tilt);

  if (hurtFlash) g.filter = 'brightness(2.2) sepia(0.5)';

  // Draw crisp 16-bit Pixel-Art Hero Sprite
  const drawSz = 56;
  if (sprite) {
    g.drawImage(sprite, -drawSz / 2, -drawSz + 17, drawSz, drawSz);
  } else {
    g.fillStyle = '#4a5568';
    g.fillRect(-10, -24, 20, 36);
  }

  // Draw actual pixel-art Equipped Weapon in Hand with Attack/Cast motion!
  if (weaponMode) {
    const wDef = WEAPONS[weaponMode] || WEAPONS.melee;
    const wImg = SPRITES.icons[wDef.icon];
    if (wImg && wImg.complete && wImg.naturalWidth) {
      g.save();
      g.translate(facingBack ? -12 : 14, -5);
      if (weaponMode === 'melee') {
        const rot = isAttacking
          ? (animProg < 0.25 ? -1.15 * (animProg / 0.25) : -1.15 + 2.75 * ((animProg - 0.25) / 0.75))
          : -0.25 + Math.sin(time * 0.004) * 0.07;
        g.rotate(rot);
        g.drawImage(wImg, -6, -24, 28, 28);
      } else if (weaponMode === 'ranged') {
        const recoil = isAttacking ? -Math.sin(animProg * Math.PI) * 5 : 0;
        g.translate(recoil, 0);
        g.rotate(0.18);
        g.drawImage(wImg, -8, -14, 26, 26);
      } else {
        const lift = isCasting ? -Math.sin(animProg * Math.PI) * 8 : Math.sin(time * 0.004) * 1.5;
        g.translate(0, lift);
        g.rotate(-0.18);
        g.drawImage(wImg, -6, -24, 28, 28);
      }
      g.restore();
    }
  }

  g.filter = 'none';
  g.restore();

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
  grad.addColorStop(0, '#2a241e');
  grad.addColorStop(1, '#100e0d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const sprite = getTintedHeroSprite(cfg.body, false, cfg);
  if (sprite) {
    // Tight head-and-shoulders portrait crop from top half of 96x96 hero sprite
    const sw = sprite.width, sh = sprite.height;
    ctx.drawImage(sprite, sw * 0.14, sh * 0.02, sw * 0.72, sh * 0.58, 0, 0, w, h);
  }
}

export function drawEnemy(g, m, isTarget, now) {
  const px = Math.round(m.x * 40 + m.kbX + m.lungeX);
  const py = Math.round(m.y * 40 + m.kbY + m.lungeY);
  const drawSz = Math.round((m.def.drawSz || 48) * (m.isElite ? 1.16 : 1));
  const half = drawSz * 0.5;
  const hop = m.def.isDummy ? 0 : Math.round(Math.abs(Math.sin(m.movePhase)) * -3.5);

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
    g.strokeStyle = `rgba(240, 198, 72, ${0.55 + 0.35 * Math.sin(now * 0.008)})`;
    g.lineWidth = 2;
    g.beginPath(); g.ellipse(px, py + 12, half * 0.65, half * 0.28, 0, 0, Math.PI * 2); g.stroke();
  }

  // Sleek Red Target Lock Ground Ring & Corner Brackets
  if (isTarget) {
    const r = half * 0.68;
    g.strokeStyle = '#e8434f';
    g.lineWidth = 2;
    g.beginPath(); g.ellipse(px, py + 12, r, r * 0.42, 0, 0, Math.PI * 2); g.stroke();
  }

  // Ground Shadow
  g.fillStyle = 'rgba(0, 0, 0, 0.48)';
  g.beginPath();
  g.ellipse(px, py + 13, half * 0.56, half * 0.24, 0, 0, Math.PI * 2);
  g.fill();

  // Sprite Render with directional facing & effects
  g.save();
  g.translate(px, py + 14 + hop);
  if (m.facingLeft) g.scale(-1, 1);

  if (m.hitFlash > 0) g.filter = 'brightness(2.3)';
  else if (m.chillTimer > 0) g.filter = 'hue-rotate(140deg) brightness(1.18)';
  else if (m.def.tintFilter) g.filter = m.def.tintFilter;

  const img = SPRITES.mobs[m.def.sprite];
  if (img && img.complete && img.naturalWidth) {
    g.drawImage(img, -half, -drawSz + 4, drawSz, drawSz);
  } else {
    g.fillStyle = '#55606e';
    g.fillRect(-12, -24, 24, 24);
  }
  g.filter = 'none';
  g.restore();

  // Clean RPG Nameplate + Forged HP Bar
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
