import { SKIN_TONES, EYE_COLORS, HAIR_COLORS, SUIT_COLORS, ENERGY_COLORS, WEAPONS, GEAR_DB } from './data.js';

function drawRoundedRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.lineTo(x + w - r, y);
  g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r);
  g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r);
  g.quadraticCurveTo(x, y, x + r, y);
  g.closePath();
}

export function drawModularCharacter(g, cfg, x, y, opts = {}) {
  const scale = opts.scale || 1;
  const dir = opts.dir || 'down';
  const moving = !!opts.moving;
  const walkPhase = opts.walkPhase || 0;
  const time = opts.time || 0;
  const weaponMode = opts.weaponMode || null;
  const equipWeaponId = opts.equipWeaponId || null;
  const animState = opts.animState || 'idle';
  const animProg = opts.animProg || 0; // 0..1
  const synergy = opts.synergy || null;
  const shieldOn = !!opts.shieldOn;
  const hurtFlash = !!opts.hurtFlash;

  const isFemale = cfg.body === 'female';
  const skin = SKIN_TONES[cfg.skin] || SKIN_TONES[0];
  const eyeCol = EYE_COLORS[cfg.eye] || EYE_COLORS[0];
  const hairCol = HAIR_COLORS[cfg.hairColor] || HAIR_COLORS[0];
  const suit = SUIT_COLORS[cfg.suitColor] || SUIT_COLORS[0];
  const energy = ENERGY_COLORS[cfg.energy] || ENERGY_COLORS[0];
  const isSide = dir === 'left' || dir === 'right';

  const stride = moving ? Math.sin(walkPhase) : 0;
  const strideOpp = -stride;
  const bob = moving ? -Math.abs(Math.cos(walkPhase)) * 2.4 : Math.sin(time * 0.0038) * 0.85;
  const sway = moving ? -stride * 2.2 : Math.sin(time * 0.0028) * 0.7;
  const blink = (time % 4200) > 4060;

  const shoulderW = isFemale ? 13 : 16.5;
  const waistW = isFemale ? 10 : 14;
  const hipW = isFemale ? 13.5 : 14;
  const torsoH = isFemale ? 14 : 15;
  const headR = isFemale ? 7.6 : 8.0;
  const legSep = isFemale ? 3.2 : 3.9;
  const legW = isFemale ? 4.2 : 4.8;
  const armW = isFemale ? 3.6 : 4.4;

  const isAttacking = animState === 'attack';
  const isCasting = animState === 'cast';

  g.save();
  g.translate(x, y);
  g.scale(scale, scale);

  // Ground shadow
  g.fillStyle = 'rgba(0, 0, 0, 0.44)';
  g.beginPath(); g.ellipse(0, 17, isFemale ? 10.5 : 12, 4.6, 0, 0, Math.PI * 2); g.fill();

  // Casting rune ring under feet
  if (isCasting) {
    const r = 13 + Math.sin(animProg * Math.PI) * 5;
    g.strokeStyle = '#c77dff';
    g.lineWidth = 1.6;
    g.beginPath(); g.ellipse(0, 15, r, r * 0.42, 0, 0, Math.PI * 2); g.stroke();
  }

  // Kinetic shield dome
  if (shieldOn) {
    g.strokeStyle = 'rgba(59, 224, 141, 0.72)';
    g.lineWidth = 1.6;
    g.beginPath(); g.arc(0, -2, 20, 0, Math.PI * 2); g.stroke();
  }

  if (hurtFlash) g.filter = 'brightness(2.2)';

  g.save();
  if (dir === 'left') g.scale(-1, 1);

  // Back hair layer
  if (dir !== 'up' && (cfg.hairStyle === 'long' || cfg.hairStyle === 'ponytail')) {
    g.fillStyle = hairCol.base; g.strokeStyle = '#090d14'; g.lineWidth = 1.4;
    if (cfg.hairStyle === 'long') {
      const bx = isSide ? -6 : -headR - 1.2;
      const bw = isSide ? 8 : (headR + 1.2) * 2;
      drawRoundedRect(g, bx + sway * 0.45, -18 + bob, bw, 22, 4);
      g.fill(); g.stroke();
    } else {
      g.beginPath();
      const px = isSide ? -7 : 0;
      g.moveTo(px, -16 + bob);
      g.quadraticCurveTo(px - 6 + sway, -10 + bob, px - 4 + sway * 1.4, -1 + bob);
      g.quadraticCurveTo(px + 2 + sway * 0.6, -6 + bob, px + 1, -15 + bob);
      g.closePath(); g.fill(); g.stroke();
    }
  }

  // Arcane cape back
  if (dir !== 'up' && cfg.suitStyle === 'arcane') {
    g.fillStyle = suit.shade; g.strokeStyle = '#090d14'; g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(-shoulderW * 0.55, -7 + bob);
    g.lineTo(shoulderW * 0.55, -7 + bob);
    g.lineTo(shoulderW * 0.7 + sway * 0.8, 12 + bob);
    g.lineTo(-shoulderW * 0.7 + sway * 0.8, 12 + bob);
    g.closePath(); g.fill(); g.stroke();
  }

  const drawArm = (ax, ay, swingAmt, isBack) => {
    g.save();
    g.translate(ax, ay);
    g.rotate(swingAmt * 0.35);
    g.fillStyle = isBack ? suit.shade : suit.base;
    g.strokeStyle = '#090d14'; g.lineWidth = 1.3;
    drawRoundedRect(g, -armW / 2, 0, armW, 11, 2);
    g.fill(); g.stroke();
    g.fillStyle = skin.base;
    g.beginPath(); g.arc(0, 11.2, armW * 0.45, 0, Math.PI * 2); g.fill(); g.stroke();
    g.restore();
  };
  if (isSide) drawArm(1.5, -5.5 + bob, strideOpp, true);

  const drawLeg = (lx, swing) => {
    const lift = moving ? Math.max(0, -swing) * 2.5 : 0;
    const offsetX = isSide ? swing * 4.5 : 0;
    const offsetY = isSide ? -lift : swing * 2.8;
    g.fillStyle = '#19212e'; g.strokeStyle = '#090d14'; g.lineWidth = 1.3;
    drawRoundedRect(g, lx - legW / 2 + offsetX, 5 + offsetY, legW, 11 - lift * 0.35, 1.8);
    g.fill(); g.stroke();
    g.fillStyle = suit.shade;
    g.fillRect(lx - legW / 2 + 0.7 + offsetX, 11.5 + offsetY, legW - 1.4, 3.2);
    g.fillStyle = energy;
    g.fillRect(lx - legW / 2 + 1 + offsetX, 11.5 + offsetY, legW - 2, 1.1);
  };
  if (isSide) { drawLeg(-0.5, strideOpp); drawLeg(0.5, stride); }
  else { drawLeg(-legSep, stride); drawLeg(legSep, strideOpp); }

  // Torso
  const lunge = isAttacking ? Math.sin(animProg * Math.PI) * 2.8 : 0;
  const ty = -7 + bob;
  g.save();
  g.translate(lunge, 0);
  g.fillStyle = suit.base; g.strokeStyle = '#090d14'; g.lineWidth = 1.5;
  if (isSide) {
    const sideW = isFemale ? 9.5 : 11.5;
    drawRoundedRect(g, -sideW / 2, ty, sideW, torsoH, 3);
    g.fill(); g.stroke();
  } else {
    g.beginPath();
    g.moveTo(-shoulderW / 2, ty + 1);
    g.lineTo(shoulderW / 2, ty + 1);
    g.lineTo(waistW / 2, ty + torsoH * 0.6);
    g.lineTo(hipW / 2, ty + torsoH);
    g.lineTo(-hipW / 2, ty + torsoH);
    g.lineTo(-waistW / 2, ty + torsoH * 0.6);
    g.closePath(); g.fill(); g.stroke();
  }

  if (cfg.suitStyle === 'exo') {
    g.fillStyle = suit.hi;
    if (!isSide) {
      drawRoundedRect(g, -shoulderW / 2 - 2, ty, 5.5, 5.5, 2); g.fill(); g.stroke();
      drawRoundedRect(g, shoulderW / 2 - 3.5, ty, 5.5, 5.5, 2); g.fill(); g.stroke();
    } else {
      drawRoundedRect(g, -3.5, ty, 7, 5.5, 2); g.fill(); g.stroke();
    }
    g.fillStyle = '#090d14'; g.fillRect(isSide ? 1 : -3, ty + 3.5, isSide ? 3 : 6, 4.5);
    g.fillStyle = energy; g.fillRect(isSide ? 1.8 : -2, ty + 4.3, isSide ? 1.5 : 4, 2.8);
  } else if (cfg.suitStyle === 'explorer') {
    g.fillStyle = suit.hi;
    g.fillRect(isSide ? -4 : -waistW / 2 + 1, ty + torsoH - 4.5, isSide ? 8 : waistW - 2, 2.5);
    g.fillStyle = energy;
    g.fillRect(isSide ? 1 : -1.8, ty + torsoH - 4.8, 3.6, 3);
    if (dir === 'down') {
      g.strokeStyle = suit.shade; g.lineWidth = 2;
      g.beginPath(); g.moveTo(-shoulderW * 0.35, ty + 1.5); g.lineTo(waistW * 0.3, ty + torsoH - 4); g.stroke();
    }
  } else {
    g.fillStyle = energy;
    g.fillRect(isSide ? 2 : -1.2, ty + 2, 2.4, torsoH - 4);
    if (dir === 'down') { g.fillStyle = suit.hi; g.fillRect(-shoulderW * 0.38, ty + 1.5, shoulderW * 0.76, 2.2); }
  }

  if (dir === 'up' && cfg.suitStyle === 'arcane') {
    g.fillStyle = suit.shade; g.strokeStyle = '#090d14'; g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(-shoulderW * 0.5, ty + 1); g.lineTo(shoulderW * 0.5, ty + 1);
    g.lineTo(shoulderW * 0.65 + sway, ty + torsoH + 5); g.lineTo(-shoulderW * 0.65 + sway, ty + torsoH + 5);
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = energy; g.fillRect(-2 + sway * 0.3, ty + 5, 4, 2);
  }

  if (isSide) drawArm(-1.2, -5.5 + bob, stride, false);
  else { drawArm(-shoulderW / 2 - 1.2, -5.5 + bob, strideOpp, false); drawArm(shoulderW / 2 + 1.2, -5.5 + bob, stride, false); }

  // Head
  const hy = -15.5 + bob;
  g.fillStyle = skin.shade; g.fillRect(-2.2, ty - 2, 4.4, 3);
  g.fillStyle = skin.base; g.strokeStyle = '#090d14'; g.lineWidth = 1.5;
  g.beginPath(); g.arc(0, hy, headR, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = skin.hi; g.beginPath(); g.arc(isSide ? 2 : -2, hy - 2.5, 2.3, 0, Math.PI * 2); g.fill();

  // Eyes
  if (dir === 'down') {
    const eyeY = hy + 0.8;
    if (blink) {
      g.fillStyle = '#0c111a'; g.fillRect(-4.2, eyeY + 0.5, 2.8, 1); g.fillRect(1.4, eyeY + 0.5, 2.8, 1);
    } else {
      g.fillStyle = '#0c111a'; g.fillRect(-4.3, eyeY - 1, 3, 2.8); g.fillRect(1.3, eyeY - 1, 3, 2.8);
      g.fillStyle = eyeCol; g.fillRect(-3.6, eyeY - 0.5, 1.8, 1.9); g.fillRect(1.9, eyeY - 0.5, 1.8, 1.9);
      g.fillStyle = '#ffffff'; g.fillRect(-3.6, eyeY - 0.5, 0.9, 0.9); g.fillRect(1.9, eyeY - 0.5, 0.9, 0.9);
      if (isFemale) { g.fillStyle = '#090d14'; g.fillRect(-4.8, eyeY - 1.2, 3.6, 0.8); g.fillRect(1.2, eyeY - 1.2, 3.6, 0.8); }
    }
  } else if (isSide) {
    const eyeY = hy + 0.8;
    if (blink) { g.fillStyle = '#0c111a'; g.fillRect(2.4, eyeY + 0.5, 2.6, 1); }
    else {
      g.fillStyle = '#0c111a'; g.fillRect(2.4, eyeY - 1, 2.8, 2.8);
      g.fillStyle = eyeCol; g.fillRect(3.1, eyeY - 0.5, 1.8, 1.9);
      g.fillStyle = '#ffffff'; g.fillRect(3.3, eyeY - 0.5, 0.8, 0.8);
    }
  }

  // Hair
  g.fillStyle = hairCol.base; g.strokeStyle = '#090d14'; g.lineWidth = 1.4;
  if (cfg.hairStyle === 'shaved') {
    g.beginPath(); g.arc(0, hy - 0.8, headR + 0.2, Math.PI * 1.1, Math.PI * 1.9); g.closePath(); g.fill();
    g.fillStyle = energy;
    if (isSide) g.fillRect(-3, hy - 2, 4, 1.3);
    else if (dir === 'up') g.fillRect(-2, hy - 1, 4, 1.5);
  } else if (dir === 'up') {
    g.beginPath(); g.arc(0, hy, headR + 0.9, 0, Math.PI * 2); g.fill(); g.stroke();
    if (cfg.hairStyle === 'long') { drawRoundedRect(g, -headR - 0.8 + sway * 0.4, hy + 1, (headR + 0.8) * 2, 16, 4); g.fill(); g.stroke(); }
    else if (cfg.hairStyle === 'ponytail') { drawRoundedRect(g, -3 + sway * 0.6, hy + 1, 6, 13, 3); g.fill(); g.stroke(); g.fillStyle = energy; g.fillRect(-2.5, hy + 1, 5, 2); }
    else if (cfg.hairStyle === 'spiky') {
      g.beginPath(); g.moveTo(-7, hy - 4); g.lineTo(-9, hy - 10); g.lineTo(-3, hy - 7); g.lineTo(0, hy - 12); g.lineTo(3, hy - 7); g.lineTo(9, hy - 10); g.lineTo(7, hy - 4); g.closePath(); g.fill(); g.stroke();
    }
  } else {
    g.beginPath();
    g.arc(0, hy - 1.2, headR + 0.9, Math.PI * 0.95, Math.PI * 2.05);
    if (isSide) { g.lineTo(headR + 0.6, hy - 2.5); g.lineTo(1.5, hy - 3); g.lineTo(-1, hy + 2.5); g.lineTo(-headR - 0.8, hy + 2.5); }
    else { g.lineTo(headR + 0.8, hy - 1); g.lineTo(3, hy - 3.5); g.lineTo(-3, hy - 2.2); g.lineTo(-headR - 0.8, hy - 1); }
    g.closePath(); g.fill(); g.stroke();
    if (cfg.hairStyle === 'spiky') {
      g.beginPath(); g.moveTo(-7, hy - 5); g.lineTo(-9, hy - 11.5); g.lineTo(-3.5, hy - 8); g.lineTo(0, hy - 13); g.lineTo(3.5, hy - 8); g.lineTo(9, hy - 11); g.lineTo(7, hy - 5); g.closePath(); g.fill(); g.stroke();
    } else if (cfg.hairStyle === 'bob') {
      if (isSide) { drawRoundedRect(g, -headR - 1, hy - 3, 7, 11, 2.5); g.fill(); g.stroke(); }
      else { drawRoundedRect(g, -headR - 1.4, hy - 3, 4.2, 11, 2); g.fill(); g.stroke(); drawRoundedRect(g, headR - 2.8, hy - 3, 4.2, 11, 2); g.fill(); g.stroke(); }
    } else if (cfg.hairStyle === 'long' && !isSide) {
      drawRoundedRect(g, -headR - 1.6, hy - 2, 3.6, 13, 1.8); g.fill(); g.stroke();
      drawRoundedRect(g, headR - 2.0, hy - 2, 3.6, 13, 1.8); g.fill(); g.stroke();
    }
    g.fillStyle = hairCol.hi; g.fillRect(-4, hy - headR + 1.5, 6, 1.8);
  }

  // Visible Weapon + 3-Phase Attack / Cast Animation
  if (weaponMode) {
    const wDef = WEAPONS[weaponMode] || WEAPONS.melee;
    const wColor = (equipWeaponId && GEAR_DB[equipWeaponId]?.tint) || wDef.color;
    g.save();
    g.translate(shoulderW * 0.5 + 2.5, ty + 6);
    if (weaponMode === 'melee') {
      const rot = isAttacking
        ? (animProg < 0.25 ? -1.1 * (animProg / 0.25) : -1.1 + 2.7 * ((animProg - 0.25) / 0.75))
        : Math.sin(time * 0.004) * 0.08;
      g.rotate(rot);
      g.fillStyle = '#080b10'; g.fillRect(-2, -17, 5, 20);
      g.fillStyle = '#dba228'; g.fillRect(-3.5, -2, 8, 3);
      g.fillStyle = wColor; g.fillRect(-1, -16, 3, 14);
      g.fillStyle = '#ffffff'; g.fillRect(0, -15, 1, 11);
    } else if (weaponMode === 'ranged') {
      const recoil = isAttacking ? -Math.sin(animProg * Math.PI) * 4.5 : 0;
      g.translate(recoil, 0);
      g.fillStyle = '#080b10'; g.fillRect(-3, -3, 16, 6);
      g.fillStyle = '#6f829c'; g.fillRect(-2, -2, 14, 4);
      g.fillStyle = wColor; g.fillRect(4, -1, 7, 2);
      if (isAttacking && animProg < 0.35) {
        g.fillStyle = '#ffffff'; g.fillRect(13, -3, 4, 6);
        g.fillStyle = wColor; g.fillRect(15, -2, 4, 4);
      }
    } else {
      const lift = isCasting ? -Math.sin(animProg * Math.PI) * 6 : 0;
      g.translate(0, lift);
      g.fillStyle = '#080b10'; g.fillRect(-2, -16, 4, 21);
      g.fillStyle = '#7d522d'; g.fillRect(-1, -11, 2, 15);
      g.fillStyle = wColor; g.beginPath(); g.arc(0, -15, 4.2, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, -15, 1.8, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }

  g.restore(); // lunge
  g.restore(); // flip
  g.filter = 'none';

  // Active Synergy Orbiting Mote
  if (synergy && (synergy.magitek || synergy.overclock || synergy.resonance)) {
    const ang = time * 0.004;
    const ox = Math.cos(ang) * 16, oy = -4 + Math.sin(ang) * 6;
    g.fillStyle = '#070a10'; g.beginPath(); g.arc(ox, oy, 3.2, 0, Math.PI * 2); g.fill();
    g.fillStyle = synergy.magitek ? '#ffd46b' : synergy.overclock ? '#3ce0ff' : '#c77dff';
    g.beginPath(); g.arc(ox, oy, 2.2, 0, Math.PI * 2); g.fill();
  }

  g.restore();
}

export function drawEnemy(g, m, isTarget, now) {
  const px = Math.round(m.x * 40 + m.kbX + m.lungeX);
  const py = Math.round(m.y * 40 + m.kbY + m.lungeY);
  const sz = m.def.sz * (m.isElite ? 1.18 : 1);
  const hop = m.def.isDummy ? 0 : Math.round(Math.abs(Math.sin(m.movePhase)) * -3);

  // Boss Telegraph Circle
  if (m.telegraph) {
    const prog = 1 - m.telegraph.timer / m.telegraph.maxTimer;
    const tx = m.telegraph.x * 40, ty = m.telegraph.y * 40, rad = m.telegraph.r * 40;
    g.fillStyle = `rgba(180, 42, 224, ${0.16 + prog * 0.28})`;
    g.beginPath(); g.arc(tx, ty, rad, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#f0a6ff'; g.lineWidth = 2;
    g.beginPath(); g.arc(tx, ty, rad * prog, 0, Math.PI * 2); g.stroke();
  }

  // Golden Elite Aura
  if (m.isElite) {
    g.strokeStyle = `rgba(255, 208, 64, ${0.55 + 0.35 * Math.sin(now * 0.008)})`;
    g.lineWidth = 2;
    g.beginPath(); g.ellipse(px, py + sz * 0.7, sz + 5, sz * 0.48, 0, 0, Math.PI * 2); g.stroke();
  }

  // Classic Rucoy/Tibia Red Target Lock Frame
  if (isTarget) {
    g.strokeStyle = '#ff384c';
    g.lineWidth = 2;
    g.strokeRect(px - sz - 4, py - sz - 5, (sz + 4) * 2, (sz + 4) * 2);
  }

  // Shadow
  g.fillStyle = 'rgba(0,0,0,0.44)';
  g.beginPath(); g.ellipse(px, py + sz * 0.75, sz * 0.9, sz * 0.4, 0, 0, Math.PI * 2); g.fill();

  if (m.hitFlash > 0) g.filter = 'brightness(2.4)';
  else if (m.chillTimer > 0) g.filter = 'hue-rotate(155deg) brightness(1.2)';

  g.strokeStyle = '#080b10'; g.lineWidth = 1.8;
  g.fillStyle = m.def.col;

  if (m.def.isDummy) {
    g.fillRect(px - 6, py - 14, 12, 22); g.strokeRect(px - 6, py - 14, 12, 22);
    g.fillStyle = '#3ce0ff'; g.fillRect(px - 10, py - 6, 20, 5); g.strokeRect(px - 10, py - 6, 20, 5);
  } else if (m.def.isBoss) {
    g.beginPath(); g.arc(px, py - 2 + hop, sz, 0, Math.PI * 2); g.fill(); g.stroke();
    g.strokeStyle = m.def.acc; g.lineWidth = 2.4;
    g.beginPath(); g.arc(px, py - 2 + hop, sz + 4, 0, Math.PI * 2); g.stroke();
    g.fillStyle = m.def.acc;
    g.fillRect(px - 8, py - 7 + hop, 5, 5);
    g.fillRect(px + 3, py - 7 + hop, 5, 5);
  } else {
    drawRoundedRect(g, px - sz * 0.85, py - sz * 0.85 + hop, sz * 1.7, sz * 1.6, 5);
    g.fill(); g.stroke();
    g.fillStyle = m.def.acc;
    g.fillRect(px - sz * 0.42, py - sz * 0.25 + hop, 3.5, 3.5);
    g.fillRect(px + sz * 0.14, py - sz * 0.25 + hop, 3.5, 3.5);
  }
  g.filter = 'none';

  // Nameplate + HP Bar
  const label = m.def.isDummy ? 'Dummy [Treino]' : `${m.isElite ? 'ELITE ' : ''}${m.def.name} [${m.def.lv}]`;
  const lblCol = m.def.isBoss || m.isElite ? '#ffd46b' : '#ffa3b0';
  g.font = '700 10px "Courier New", monospace';
  g.textAlign = 'center';
  g.fillStyle = '#05070b'; g.fillText(label, px + 1, py - sz - 10);
  g.fillStyle = lblCol; g.fillText(label, px, py - sz - 11);

  if (!m.def.isDummy) {
    const bw = m.def.isBoss ? 52 : 34;
    g.fillStyle = '#05070b'; g.fillRect(px - bw / 2 - 1, py - sz - 8, bw + 2, 5);
    g.fillStyle = '#241016'; g.fillRect(px - bw / 2, py - sz - 7, bw, 3);
    g.fillStyle = m.def.isBoss ? '#c77dff' : '#e03b4c';
    g.fillRect(px - bw / 2, py - sz - 7, Math.round(bw * (m.hp / m.maxHp)), 3);
  }
}

export function drawNpc(g, npc, now) {
  const px = Math.round(npc.x * 40), py = Math.round(npc.y * 40);
  const bob = Math.sin(now * 0.004 + px) * 1.2;

  g.fillStyle = 'rgba(0,0,0,0.42)';
  g.beginPath(); g.ellipse(px, py + 14, 12, 5, 0, 0, Math.PI * 2); g.fill();

  g.strokeStyle = '#080b10'; g.lineWidth = 1.6;
  if (npc.role === 'console') {
    g.fillStyle = '#26344a'; g.fillRect(px - 12, py - 12, 24, 24); g.strokeRect(px - 12, py - 12, 24, 24);
    g.fillStyle = '#3ce0ff'; g.fillRect(px - 7, py - 7, 14, 9);
  } else {
    g.fillStyle = '#1b2638'; drawRoundedRect(g, px - 8, py - 6 + bob, 16, 17, 3); g.fill(); g.stroke();
    g.fillStyle = npc.col; g.fillRect(px - 6, py - 3 + bob, 12, 5);
    g.fillStyle = '#ebd0b7'; g.beginPath(); g.arc(px, py - 13 + bob, 7.2, 0, Math.PI * 2); g.fill(); g.stroke();
  }

  g.font = '700 10px "Courier New", monospace';
  g.textAlign = 'center';
  g.fillStyle = '#05070b'; g.fillText(npc.name, px + 1, py - 24);
  g.fillStyle = npc.col; g.fillText(npc.name, px, py - 25);
}
