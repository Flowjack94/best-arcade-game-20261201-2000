// All drawing for SPARKDRIFT. Sprites are vector shapes drawn in code — no
// image assets — with a neon glow style: bright core, dark space, and the
// nearest threat in the warmest colour. The HUD is drawn on the same canvas
// so every screenshot of the game shows it: score across the top, the wave
// number top-left, lives counted top-right, and the game-over screen carrying
// the final score.

import { CONFIG, PALETTE } from './config.js';

function makeStars(rng) {
  const stars = [];
  for (let i = 0; i < CONFIG.starCount; i++) {
    stars.push({
      x: rng.range(0, CONFIG.width),
      y: rng.range(0, CONFIG.height),
      depth: rng.range(0.25, 1),
      size: rng.range(0.6, 2.2),
      twinkle: rng.range(0, Math.PI * 2),
    });
  }
  return stars;
}

export class Renderer {
  constructor(canvas, rng) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = makeStars(rng);
  }

  clear() {
    const ctx = this.ctx;
    const grad = ctx.createLinearGradient(0, 0, 0, CONFIG.height);
    grad.addColorStop(0, PALETTE.bgTop);
    grad.addColorStop(1, PALETTE.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  }

  drawBackground(time) {
    const ctx = this.ctx;
    this.clear();
    // Parallax starfield: dim stars drift slowly downward with the game.
    for (const star of this.stars) {
      const y = (star.y + time * 6 * star.depth) % CONFIG.height;
      const alpha = 0.25 + 0.55 * star.depth * (0.6 + 0.4 * Math.sin(time * 2 + star.twinkle));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#cfe9ff';
      ctx.fillRect(star.x, y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
    // Faint grid, for speed and depth.
    ctx.strokeStyle = PALETTE.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= CONFIG.width; x += 80) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CONFIG.height);
    }
    for (let y = 0; y <= CONFIG.height; y += 80) {
      ctx.moveTo(0, y);
      ctx.lineTo(CONFIG.width, y);
    }
    ctx.stroke();
  }

  // A soft radial glow behind bright objects, cheaper than shadowBlur.
  glow(x, y, radius, color, alpha) {
    const ctx = this.ctx;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  drawPlayer(player, time) {
    const ctx = this.ctx;
    if (!player.alive) return;
    const blink = player.invuln > 0 && Math.floor(time * 14) % 2 === 0;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);
    this.glow(0, 0, 42, '#4fe3ff', blink ? 0.10 : 0.28);
    ctx.globalAlpha = blink ? 0.35 : 1;
    // The kite: a dart with swept wings and a bright core.
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, -11);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-12, 11);
    ctx.closePath();
    ctx.fillStyle = '#bff6ff';
    ctx.fill();
    ctx.strokeStyle = '#4fe3ff';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Cockpit core.
    ctx.beginPath();
    ctx.arc(4, 0, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    // Engine flame while thrusting.
    if (player.thrust > 0.1) {
      const flame = 10 + Math.sin(time * 40) * 4 + player.thrust * 8;
      ctx.beginPath();
      ctx.moveTo(-12, -4);
      ctx.lineTo(-12 - flame, 0);
      ctx.lineTo(-12, 4);
      ctx.closePath();
      ctx.fillStyle = '#ffb02e';
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    // Shield ring.
    if (player.shield) {
      ctx.save();
      ctx.strokeStyle = 'rgba(89, 255, 122, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(player.x, player.y, 24 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // Dash cooldown pip under the ship.
    if (player.dashCd > 0) {
      const w = 30;
      const frac = 1 - player.dashCd / CONFIG.dashCooldown;
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(player.x - w / 2, player.y + 24, w, 3);
      ctx.fillStyle = '#4fe3ff';
      ctx.fillRect(player.x - w / 2, player.y + 24, w * frac, 3);
    }
  }

  drawEnemy(enemy, time) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    const flash = enemy.flash > 0;
    const body = flash ? '#ffffff' : enemy.color;
    if (enemy.kind === 'drifter') {
      ctx.rotate(enemy.angle);
      this.glow(0, 0, 34, enemy.color, 0.22);
      ctx.beginPath();
      ctx.moveTo(17, 0);
      ctx.lineTo(-10, -12);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-10, 12);
      ctx.closePath();
      ctx.fillStyle = body;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (enemy.kind === 'spinner') {
      ctx.rotate(enemy.angle);
      this.glow(0, 0, 36, enemy.color, 0.22);
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(14, 0);
      ctx.lineTo(0, 18);
      ctx.lineTo(-14, 0);
      ctx.closePath();
      ctx.fillStyle = body;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#1a0d00';
      ctx.fill();
    } else if (enemy.kind === 'splitter' || enemy.kind === 'mini') {
      ctx.rotate(enemy.angle);
      const r = enemy.radius + 3;
      this.glow(0, 0, r + 16, enemy.color, 0.22);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = body;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#06230d';
      ctx.fill();
    } else if (enemy.kind === 'comet') {
      ctx.rotate(enemy.angle);
      this.glow(0, 0, 30, enemy.color, 0.25);
      ctx.strokeStyle = body;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.lineTo(10, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(10, 0, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(10, 0, 5, 0, Math.PI * 2);
      ctx.fillStyle = body;
      ctx.fill();
    } else if (enemy.kind === 'warden') {
      ctx.rotate(enemy.angle);
      this.glow(0, 0, 110, enemy.color, 0.3);
      // Outer ring.
      ctx.beginPath();
      ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
      ctx.strokeStyle = body;
      ctx.lineWidth = 5;
      ctx.stroke();
      // Rotating teeth.
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (enemy.radius - 4), Math.sin(a) * (enemy.radius - 4));
        ctx.lineTo(Math.cos(a) * (enemy.radius + 12), Math.sin(a) * (enemy.radius + 12));
        ctx.strokeStyle = body;
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      // Core eye.
      ctx.beginPath();
      ctx.arc(0, 0, enemy.radius * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = flash ? '#ffffff' : '#2b0208';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, enemy.radius * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = body;
      ctx.fill();
    }
    ctx.restore();
    // Warden health bar, floating above the boss.
    if (enemy.kind === 'warden' && enemy.maxHp > 0) {
      const w = 90;
      const frac = Math.max(0, enemy.hp / enemy.maxHp);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(enemy.x - w / 2, enemy.y - enemy.radius - 18, w, 6);
      ctx.fillStyle = '#ff3b5c';
      ctx.fillRect(enemy.x - w / 2, enemy.y - enemy.radius - 18, w * frac, 6);
    }
  }

  drawBullet(bullet) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(bullet.x, bullet.y);
    ctx.rotate(Math.atan2(bullet.vy, bullet.vx));
    this.glow(0, 0, 16, '#4fe3ff', 0.35);
    ctx.fillStyle = '#dffaff';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawOrb(orb, time) {
    const ctx = this.ctx;
    const pulse = 1 + Math.sin(time * 10 + orb.x) * 0.15;
    this.glow(orb.x, orb.y, 18 * pulse, '#ff9d2e', 0.4);
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.radius * pulse, 0, Math.PI * 2);
    ctx.fillStyle = '#ffb02e';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.radius * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3d6';
    ctx.fill();
  }

  drawParticle(particle) {
    const ctx = this.ctx;
    const frac = Math.max(0, particle.life / particle.maxLife);
    ctx.globalAlpha = frac;
    ctx.fillStyle = particle.color;
    ctx.fillRect(
      particle.x - particle.size / 2,
      particle.y - particle.size / 2,
      particle.size,
      particle.size,
    );
    ctx.globalAlpha = 1;
  }

  drawPickup(pickup, time) {
    const ctx = this.ctx;
    const bob = Math.sin(pickup.t * 3) * 3;
    const blink = pickup.life < 3 && Math.floor(time * 6) % 2 === 0;
    if (blink) return;
    const y = pickup.y + bob;
    ctx.save();
    ctx.translate(pickup.x, y);
    if (pickup.kind === 'core') {
      this.glow(0, 0, 26, '#ffe14f', 0.35);
      ctx.rotate(pickup.t);
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 11);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fillStyle = '#ffe14f';
      ctx.fill();
      ctx.strokeStyle = '#fff6bf';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (pickup.kind === 'shield') {
      this.glow(0, 0, 26, '#59ff7a', 0.35);
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(89,255,122,0.25)';
      ctx.fill();
      ctx.strokeStyle = '#59ff7a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#59ff7a';
      ctx.fill();
    } else {
      this.glow(0, 0, 26, '#4fe3ff', 0.35);
      ctx.beginPath();
      ctx.moveTo(-4, -12);
      ctx.lineTo(4, -12);
      ctx.lineTo(8, 2);
      ctx.lineTo(0, 12);
      ctx.lineTo(-8, 2);
      ctx.closePath();
      ctx.fillStyle = '#4fe3ff';
      ctx.fill();
      ctx.strokeStyle = '#dffaff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  drawFloater(floater) {
    const ctx = this.ctx;
    const frac = Math.max(0, floater.life / floater.maxLife);
    ctx.globalAlpha = frac;
    ctx.font = 'bold 15px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x, floater.y);
    ctx.globalAlpha = 1;
  }

  // --- HUD: score across the top, wave top-left, lives top-right. ---
  drawHud(state) {
    const ctx = this.ctx;
    const W = CONFIG.width;
    ctx.textBaseline = 'alphabetic';
    // Top bar backing so the HUD reads over any background.
    ctx.fillStyle = 'rgba(3, 6, 18, 0.55)';
    ctx.fillRect(0, 0, W, 64);
    ctx.fillStyle = 'rgba(79, 227, 255, 0.35)';
    ctx.fillRect(0, 64, W, 1);

    // Wave, top-left.
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px "Courier New", monospace';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('WAVE', 18, 26);
    ctx.font = 'bold 26px "Courier New", monospace';
    ctx.fillStyle = PALETTE.hud;
    ctx.fillText(String(state.wave).padStart(2, '0'), 18, 52);

    // Score, top-centre.
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px "Courier New", monospace';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('SCORE', W / 2, 24);
    ctx.font = 'bold 30px "Courier New", monospace';
    ctx.fillStyle = PALETTE.hud;
    ctx.fillText(String(state.score).padStart(6, '0'), W / 2, 52);

    // Combo meter under the score.
    if (state.combo > 1) {
      const mult = state.combo.toFixed(2).replace(/0$/, '');
      ctx.font = 'bold 15px "Courier New", monospace';
      ctx.fillStyle = PALETTE.combo;
      ctx.fillText(`COMBO x${mult}`, W / 2, 78);
      const barW = 120;
      const frac = Math.max(0, state.comboTimer / CONFIG.comboWindow);
      ctx.fillStyle = 'rgba(255,225,79,0.25)';
      ctx.fillRect(W / 2 - barW / 2, 84, barW, 4);
      ctx.fillStyle = PALETTE.combo;
      ctx.fillRect(W / 2 - barW / 2, 84, barW * frac, 4);
    }

    // Lives, top-right: little kites counted in the corner.
    ctx.textAlign = 'right';
    ctx.font = 'bold 15px "Courier New", monospace';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('LIVES', W - 18, 26);
    for (let i = 0; i < state.lives; i++) {
      const x = W - 26 - i * 26;
      const y = 46;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-7, -6);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-7, 6);
      ctx.closePath();
      ctx.fillStyle = '#bff6ff';
      ctx.fill();
      ctx.strokeStyle = '#4fe3ff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
    ctx.textAlign = 'right';
    ctx.font = 'bold 15px "Courier New", monospace';
    ctx.fillStyle = PALETTE.hud;
    ctx.fillText(`x${state.lives}`, W - 18 - state.lives * 26 - 8, 52);

    // Dash hint, bottom-left.
    ctx.textAlign = 'left';
    ctx.font = '12px "Courier New", monospace';
    ctx.fillStyle = 'rgba(127,168,201,0.8)';
    ctx.fillText('SHIFT / RIGHT-CLICK — DASH', 18, CONFIG.height - 16);
    ctx.textAlign = 'right';
    ctx.fillText('M — SOUND  •  P — PAUSE', W - 18, CONFIG.height - 16);
  }

  drawBanner(text, sub, alpha) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = 'bold 54px "Courier New", monospace';
    ctx.fillStyle = '#e8fbff';
    ctx.shadowColor = '#4fe3ff';
    ctx.shadowBlur = 24;
    ctx.fillText(text, CONFIG.width / 2, CONFIG.height / 2 - 30);
    ctx.shadowBlur = 0;
    if (sub) {
      ctx.font = 'bold 18px "Courier New", monospace';
      ctx.fillStyle = PALETTE.accentWarm;
      ctx.fillText(sub, CONFIG.width / 2, CONFIG.height / 2 + 8);
    }
    ctx.restore();
  }

  drawTitle(best) {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    ctx.font = 'bold 84px "Courier New", monospace';
    ctx.fillStyle = '#e8fbff';
    ctx.shadowColor = '#4fe3ff';
    ctx.shadowBlur = 32;
    ctx.fillText('SPARKDRIFT', CONFIG.width / 2, 218);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 19px "Courier New", monospace';
    ctx.fillStyle = PALETTE.accentWarm;
    ctx.fillText('RIDE THE SURGE  •  BANK THE CORES', CONFIG.width / 2, 254);
    ctx.font = '16px "Courier New", monospace';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('WASD / ARROWS — FLY      MOUSE — AIM      HOLD CLICK / SPACE — FIRE', CONFIG.width / 2, 330);
    ctx.fillText('SHIFT / RIGHT-CLICK — DASH      GRAZE FOES FOR BONUS      M — SOUND', CONFIG.width / 2, 356);
    ctx.font = 'bold 22px "Courier New", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('CLICK OR PRESS ENTER TO FLY', CONFIG.width / 2, 430);
    if (best > 0) {
      ctx.font = 'bold 16px "Courier New", monospace';
      ctx.fillStyle = PALETTE.combo;
      ctx.fillText(`BEST  ${best.toLocaleString('en-US')}`, CONFIG.width / 2, 478);
    }
    ctx.font = '13px "Courier New", monospace';
    ctx.fillStyle = 'rgba(127,168,201,0.8)';
    ctx.fillText('AN ORIGINAL ARCADE GAME — NO COINS, NO NETWORK, JUST YOU AND THE DRIFT', CONFIG.width / 2, 580);
  }

  drawPaused() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(3, 6, 18, 0.65)';
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    ctx.textAlign = 'center';
    ctx.font = 'bold 48px "Courier New", monospace';
    ctx.fillStyle = '#e8fbff';
    ctx.fillText('PAUSED', CONFIG.width / 2, CONFIG.height / 2 - 10);
    ctx.font = '16px "Courier New", monospace';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('PRESS P TO KEEP FLYING', CONFIG.width / 2, CONFIG.height / 2 + 28);
  }

  drawGameOver(state) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(3, 6, 18, 0.72)';
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px "Courier New", monospace';
    ctx.fillStyle = '#ff5c7a';
    ctx.shadowColor = '#ff3b5c';
    ctx.shadowBlur = 28;
    ctx.fillText('GAME OVER', CONFIG.width / 2, 210);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 18px "Courier New", monospace';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('FINAL SCORE', CONFIG.width / 2, 268);
    ctx.font = 'bold 56px "Courier New", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(state.score.toLocaleString('en-US'), CONFIG.width / 2, 332);
    ctx.font = 'bold 18px "Courier New", monospace';
    ctx.fillStyle = PALETTE.hud;
    ctx.fillText(`WAVE REACHED  ${state.wave}    •    BEST  ${state.best.toLocaleString('en-US')}`, CONFIG.width / 2, 380);
    if (state.score >= state.best && state.score > 0) {
      ctx.font = 'bold 20px "Courier New", monospace';
      ctx.fillStyle = PALETTE.combo;
      ctx.fillText('★ NEW BEST SCORE ★', CONFIG.width / 2, 420);
    }
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', CONFIG.width / 2, 478);
    ctx.font = '14px "Courier New", monospace';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('THE DRIFT KEEPS YOUR SCORE — COME BACK AND BEAT IT', CONFIG.width / 2, 512);
  }
}
