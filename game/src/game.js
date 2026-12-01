// SPARKDRIFT's state machine and simulation: title, playing, wave breaks,
// pause and game over. One rule learned in ten seconds — shoot the drift,
// don't get touched — and a hundred rounds of mastering: escalating waves,
// a combo that pays for risk, grazes that pay for nerve, and a dash that
// saves a run when it is spent at the right moment.

import { CONFIG } from './config.js';
import { makeRng } from './rng.js';
import {
  burst,
  circleHit,
  clampToArena,
  createBullet,
  createEnemy,
  createFloater,
  createOrb,
  createParticle,
  createPickup,
  createPlayer,
  updateBullet,
  updateEnemy,
  updateFloater,
  updateOrb,
  updateParticle,
  updatePickup,
} from './entities.js';
import { WaveDirector } from './waves.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';

export const BEST_KEY = 'sparkdrift-best';

export class Game {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas, makeRng(options.seed || 1337));
    this.input = new Input(canvas);
    this.sounds = new SoundBank(document.getElementById('music'));
    this.rng = options.rng || Math.random;
    this.state = 'title';
    this.time = 0;
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.lives = CONFIG.startingLives;
    this.wave = 1;
    this.best = 0;
    try {
      this.best = Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch {
      this.best = 0;
    }
    this.player = createPlayer();
    this.enemies = [];
    this.bullets = [];
    this.orbs = [];
    this.particles = [];
    this.pickups = [];
    this.floaters = [];
    this.director = new WaveDirector(makeRng((options.seed || 1337) + 7));
    this.banner = null;
    this.bannerTimer = 0;
    this.waveBreakTimer = 0;
    this.shake = 0;
    this.deathTimer = 0;
    this.paused = false;
    this.autopilot = false;
    this.muted = false;

    this.input.onFirstGesture = () => this.sounds.unlock();
    this.input.onPause = () => {
      if (this.state === 'playing') this.paused = !this.paused;
    };
    this.input.onMute = () => {
      this.muted = !this.muted;
      this.sounds.setMuted(this.muted);
    };
    this.input.onRestart = () => {
      if (this.state === 'gameover' || this.state === 'title') this.startGame();
    };
    this.input.onAnyKey = (key) => {
      if (this.state === 'title' && (key === 'enter' || key === ' ')) this.startGame();
    };
    canvas.addEventListener('mousedown', () => {
      if (this.state === 'title') this.startGame();
      else if (this.state === 'gameover') this.startGame();
    });
  }

  startGame() {
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.lives = CONFIG.startingLives;
    this.wave = 1;
    this.player = createPlayer();
    this.enemies = [];
    this.bullets = [];
    this.orbs = [];
    this.particles = [];
    this.pickups = [];
    this.floaters = [];
    this.director = new WaveDirector(makeRng((Math.random() * 1e9) | 0));
    this.director.beginWave(1);
    this.showBanner('WAVE 1', 'DRIFTERS INCOMING');
    this.sounds.waveHorn();
    this.state = 'playing';
    this.paused = false;
  }

  showBanner(text, sub) {
    this.banner = { text, sub };
    this.bannerTimer = 2.2;
  }

  saveBest() {
    if (this.score > this.best) {
      this.best = this.score;
      try {
        window.localStorage.setItem(BEST_KEY, String(this.best));
      } catch {
        // Best score is a nicety; a blocked store must never break the game.
      }
    }
  }

  addScore(base, x, y, label) {
    const gained = Math.round(base * this.combo);
    this.score += gained;
    if (x !== undefined) {
      this.floaters.push(createFloater(x, y, `+${gained}`, '#ffe14f'));
    }
    if (label && x !== undefined) {
      this.floaters.push(createFloater(x, y + 18, label, '#7fa8c9'));
    }
    return gained;
  }

  bumpCombo() {
    this.combo = Math.min(CONFIG.comboMax, this.combo + CONFIG.comboStep);
    this.comboTimer = CONFIG.comboWindow;
  }

  dropPickup(x, y) {
    const roll = this.rng();
    if (roll < 0.10) this.pickups.push(createPickup('core', x, y));
    else if (roll < 0.16) this.pickups.push(createPickup('shield', x, y));
    else if (roll < 0.22) this.pickups.push(createPickup('overcharge', x, y));
  }

  killEnemy(enemy, index) {
    this.enemies.splice(index, 1);
    const dist = Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y);
    burst(this.particles, enemy.x, enemy.y, enemy.color, enemy.kind === 'warden' ? 60 : 18, 260, 0.7, 4);
    burst(this.particles, enemy.x, enemy.y, '#ffffff', 6, 160, 0.4, 3);
    this.sounds.explode(enemy.kind === 'warden');
    this.shake = Math.min(CONFIG.shakeMax, this.shake + (enemy.kind === 'warden' ? 12 : 4));
    this.bumpCombo();
    let label = null;
    if (dist < CONFIG.closeKillRange) {
      this.score += CONFIG.closeKillBonus;
      label = 'CLOSE KILL +50';
    }
    this.addScore(enemy.score, enemy.x, enemy.y, label);
    if (enemy.kind === 'splitter') {
      for (let i = 0; i < 2; i++) {
        const mini = createEnemy('mini', enemy.x + (i === 0 ? -14 : 14), enemy.y, this.wave, this.director.rng);
        this.enemies.push(mini);
      }
    }
    if (enemy.kind === 'warden') {
      this.addScore(0, enemy.x, enemy.y, 'WARDEN DOWN');
      for (let i = 0; i < 3; i++) {
        this.dropPickup(enemy.x + (this.rng() - 0.5) * 120, enemy.y + (this.rng() - 0.5) * 80);
      }
    } else if (this.rng() < 0.12) {
      this.dropPickup(enemy.x, enemy.y);
    }
  }

  playerHit(source) {
    if (this.player.invuln > 0 || this.player.dashTime > 0 || !this.player.alive) return;
    if (this.player.shield) {
      this.player.shield = false;
      this.player.invuln = 1.0;
      burst(this.particles, this.player.x, this.player.y, '#59ff7a', 24, 260, 0.6, 4);
      this.floaters.push(createFloater(this.player.x, this.player.y - 24, 'SHIELD DOWN', '#59ff7a'));
      this.sounds.explode(false);
      return;
    }
    this.lives -= 1;
    this.combo = 1;
    this.comboTimer = 0;
    burst(this.particles, this.player.x, this.player.y, '#4fe3ff', 50, 380, 1.0, 5);
    burst(this.particles, this.player.x, this.player.y, '#ffffff', 20, 240, 0.7, 3);
    this.sounds.playerDown();
    this.shake = CONFIG.shakeMax;
    this.player.alive = false;
    this.deathTimer = 1.4;
    if (this.lives <= 0) {
      this.saveBest();
      this.sounds.gameOver();
      this.state = 'gameover';
    }
  }

  respawnPlayer() {
    this.player = createPlayer();
    this.player.invuln = CONFIG.respawnInvuln;
    this.player.x = CONFIG.width / 2;
    this.player.y = CONFIG.height / 2 + 60;
  }

  nextWave() {
    this.wave += 1;
    const bonus = CONFIG.waveClearBonus * this.wave;
    this.score += bonus;
    this.floaters.push(createFloater(CONFIG.width / 2, CONFIG.height / 2 - 60, `WAVE BONUS +${bonus}`, '#ffe14f'));
    this.director.beginWave(this.wave);
    const isBoss = this.wave % CONFIG.wardenEvery === 0;
    this.showBanner(`WAVE ${this.wave}`, isBoss ? 'SURGE WARDEN APPROACHES' : 'THE DRIFT THICKENS');
    this.sounds.waveHorn();
    this.waveBreakTimer = CONFIG.waveBreak;
  }

  // --- per-frame update ---

  update(dt) {
    this.time += dt;
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      updateParticle(this.particles[i], dt);
      if (this.particles[i].life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      updateFloater(this.floaters[i], dt);
      if (this.floaters[i].life <= 0) this.floaters.splice(i, 1);
    }

    if (this.state === 'title') {
      // Ambient drifters behind the title so the menu feels alive.
      if (this.enemies.length < 6 && this.rng() < dt * 0.5) {
        const kinds = ['drifter', 'spinner', 'comet'];
        const kind = kinds[Math.floor(this.rng() * kinds.length)];
        const p = { x: this.rng() * CONFIG.width, y: -30 };
        this.enemies.push(createEnemy(kind, p.x, p.y, 1, this.director.rng));
      }
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        e.y += 30 * dt;
        e.angle += dt;
        if (e.y > CONFIG.height + 40) this.enemies.splice(i, 1);
      }
      return;
    }

    if (this.state === 'gameover') return;
    if (this.paused) return;

    const player = this.player;

    // Death pause, then respawn or stay down.
    if (!player.alive) {
      this.deathTimer -= dt;
      if (this.deathTimer <= 0 && this.lives > 0) this.respawnPlayer();
    } else {
      this.updatePlayer(dt);
    }

    // Spawn the wave's queue.
    for (const spawned of this.director.update(dt, this.wave, this.enemies)) {
      this.enemies.push(spawned);
    }

    // Enemies steer; spinners and wardens may fire orbs.
    for (const enemy of this.enemies) {
      const fired = updateEnemy(enemy, dt, player, this.director.rng);
      for (const orb of fired) {
        this.orbs.push(orb);
        this.sounds.enemyShoot();
      }
    }

    // Bullets fly and hit enemies.
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const bullet = this.bullets[i];
      updateBullet(bullet, dt);
      if (bullet.life <= 0 || bullet.x < -20 || bullet.x > CONFIG.width + 20 || bullet.y < -20 || bullet.y > CONFIG.height + 20) {
        this.bullets.splice(i, 1);
        continue;
      }
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const enemy = this.enemies[j];
        if (circleHit(bullet, enemy)) {
          enemy.hp -= bullet.damage;
          enemy.flash = 0.08;
          burst(this.particles, bullet.x, bullet.y, enemy.color, 4, 140, 0.3, 3);
          this.bullets.splice(i, 1);
          if (enemy.hp <= 0) this.killEnemy(enemy, j);
          break;
        }
      }
    }

    // Orbs fly and hit the player.
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const orb = this.orbs[i];
      updateOrb(orb, dt);
      if (orb.life <= 0 || orb.x < -20 || orb.x > CONFIG.width + 20 || orb.y < -20 || orb.y > CONFIG.height + 20) {
        this.orbs.splice(i, 1);
        continue;
      }
      if (player.alive && circleHit(orb, player)) {
        this.orbs.splice(i, 1);
        this.playerHit('orb');
      }
    }

    // Enemies touch the player, or pass close enough to graze.
    if (player.alive) {
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const enemy = this.enemies[j];
        const dx = enemy.x - player.x;
        const dy = enemy.y - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist < enemy.radius + player.radius) {
          if (enemy.kind === 'comet') {
            // A comet burns out on impact instead of lingering on the player.
            this.killEnemy(enemy, j);
          }
          this.playerHit('enemy');
          break;
        }
        if (!enemy.grazed && dist < enemy.radius + player.radius + CONFIG.grazeRadius && dist > enemy.radius + player.radius) {
          enemy.grazed = true;
          this.score += CONFIG.grazeScore;
          this.floaters.push(createFloater(player.x, player.y - 26, `GRAZE +${CONFIG.grazeScore}`, '#4fe3ff'));
          this.sounds.graze();
        }
      }
    }

    // Pickups drift down slowly and get collected.
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pickup = this.pickups[i];
      updatePickup(pickup, dt);
      pickup.y += 12 * dt;
      if (pickup.life <= 0) {
        this.pickups.splice(i, 1);
        continue;
      }
      if (player.alive && circleHit(pickup, player)) {
        this.pickups.splice(i, 1);
        this.sounds.pickup(pickup.kind);
        burst(this.particles, pickup.x, pickup.y, '#ffe14f', 12, 180, 0.5, 3);
        if (pickup.kind === 'core') {
          this.addScore(CONFIG.coreValue, pickup.x, pickup.y, 'CORE');
          this.bumpCombo();
        } else if (pickup.kind === 'shield') {
          player.shield = true;
          this.floaters.push(createFloater(player.x, player.y - 24, 'SHIELD UP', '#59ff7a'));
        } else {
          player.overcharge = CONFIG.overchargeTime;
          this.floaters.push(createFloater(player.x, player.y - 24, 'OVERCHARGE!', '#4fe3ff'));
        }
      }
    }

    // Wave clear: queue empty, no enemies left, player alive.
    if (this.director.pending === 0 && this.enemies.length === 0 && player.alive && this.state === 'playing') {
      if (this.waveBreakTimer > 0) {
        this.waveBreakTimer -= dt;
        if (this.waveBreakTimer <= 0) this.nextWave();
      } else {
        this.waveBreakTimer = 0.6;
      }
    }
  }

  updatePlayer(dt) {
    const player = this.player;
    const input = this.input;
    const mouse = input.mouse;

    // Aim at the mouse; on touch the ship flies toward the finger.
    if (input.touch.active) {
      const dx = input.touch.x - player.x;
      const dy = input.touch.y - player.y;
      const len = Math.hypot(dx, dy);
      if (len > 8) {
        player.angle = Math.atan2(dy, dx);
        player.vx += (dx / len) * CONFIG.playerAccel * dt;
        player.vy += (dy / len) * CONFIG.playerAccel * dt;
        player.thrust = Math.min(1, len / 120);
      } else {
        player.thrust = 0;
      }
    } else {
      player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
      const axis = input.moveAxis();
      const len = Math.hypot(axis.x, axis.y) || 1;
      if (axis.x !== 0 || axis.y !== 0) {
        player.vx += (axis.x / len) * CONFIG.playerAccel * dt;
        player.vy += (axis.y / len) * CONFIG.playerAccel * dt;
        player.thrust = 1;
      } else {
        player.thrust = 0;
      }
    }

    // Dash: a burst with a short window of invulnerability.
    if (input.dashQueued() && player.dashCd <= 0 && player.dashTime <= 0) {
      player.dashTime = CONFIG.dashTime;
      player.dashCd = CONFIG.dashCooldown;
      player.invuln = Math.max(player.invuln, CONFIG.dashInvuln);
      const dx = Math.cos(player.angle);
      const dy = Math.sin(player.angle);
      player.dashX = dx;
      player.dashY = dy;
      burst(this.particles, player.x, player.y, '#4fe3ff', 10, 200, 0.4, 3);
    }
    if (player.dashTime > 0) {
      player.dashTime -= dt;
      player.vx = player.dashX * CONFIG.dashSpeed;
      player.vy = player.dashY * CONFIG.dashSpeed;
    } else {
      const friction = Math.exp(-CONFIG.playerFriction * dt);
      player.vx *= friction;
      player.vy *= friction;
      const speed = Math.hypot(player.vx, player.vy);
      if (speed > CONFIG.playerSpeed) {
        player.vx = (player.vx / speed) * CONFIG.playerSpeed;
        player.vy = (player.vy / speed) * CONFIG.playerSpeed;
      }
    }
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    clampToArena(player, 24);
    if (player.fireCd > 0) player.fireCd -= dt;
    if (player.dashCd > 0) player.dashCd -= dt;
    if (player.invuln > 0) player.invuln -= dt;
    if (player.overcharge > 0) player.overcharge -= dt;

    // Fire toward the mouse while held; overcharge triples the rate.
    if (input.firing() && player.fireCd <= 0) {
      const interval = player.overcharge > 0 ? CONFIG.fireInterval / 3 : CONFIG.fireInterval;
      player.fireCd = interval;
      const spread = 0.05;
      const a = player.angle + (this.rng() - 0.5) * spread;
      this.bullets.push(createBullet(
        player.x + Math.cos(player.angle) * 20,
        player.y + Math.sin(player.angle) * 20,
        a,
      ));
      this.sounds.shoot();
      player.vx -= Math.cos(player.angle) * 14;
      player.vy -= Math.sin(player.angle) * 14;
    }
  }

  // --- rendering ---

  render() {
    const ctx = this.renderer.ctx;
    ctx.save();
    if (this.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    this.renderer.drawBackground(this.time);
    for (const pickup of this.pickups) this.renderer.drawPickup(pickup, this.time);
    for (const enemy of this.enemies) this.renderer.drawEnemy(enemy, this.time);
    for (const bullet of this.bullets) this.renderer.drawBullet(bullet);
    for (const orb of this.orbs) this.renderer.drawOrb(orb, this.time);
    for (const particle of this.particles) this.renderer.drawParticle(particle);
    if (this.state !== 'title') this.renderer.drawPlayer(this.player, this.time);
    for (const floater of this.floaters) this.renderer.drawFloater(floater);
    ctx.restore();

    if (this.state === 'title') {
      this.renderer.drawTitle(this.best);
    } else {
      this.renderer.drawHud(this);
      if (this.banner && this.bannerTimer > 0 && this.state === 'playing') {
        const alpha = Math.min(1, this.bannerTimer / 0.6);
        this.renderer.drawBanner(this.banner.text, this.banner.sub, alpha);
      }
      if (this.state === 'gameover') this.renderer.drawGameOver(this);
      if (this.paused) this.renderer.drawPaused();
    }
  }

  // --- autopilot: a simple pilot for screenshot scenes. It flies toward the
  // nearest pickup, otherwise strafes the nearest enemy and fires at it, so
  // a simulated scene reads as mid-action rather than staged. ---

  autopilotStep(dt) {
    const player = this.player;
    const input = this.input;
    let target = null;
    let targetDist = Infinity;
    for (const pickup of this.pickups) {
      const d = Math.hypot(pickup.x - player.x, pickup.y - player.y);
      if (d < targetDist) {
        targetDist = d;
        target = pickup;
      }
    }
    let foe = null;
    let foeDist = Infinity;
    for (const enemy of this.enemies) {
      const d = Math.hypot(enemy.x - player.x, enemy.y - player.y);
      if (d < foeDist) {
        foeDist = d;
        foe = enemy;
      }
    }
    if (target && targetDist < 260) {
      input.mouse.x = target.x;
      input.mouse.y = target.y;
    } else if (foe) {
      input.mouse.x = foe.x;
      input.mouse.y = foe.y;
    }
    input.mouse.down = foe !== null;
    // Steer with a virtual stick: keep some distance from the nearest foe.
    const keys = input.keys;
    keys.clear();
    if (foe) {
      const dx = player.x - foe.x;
      const dy = player.y - foe.y;
      const len = Math.hypot(dx, dy) || 1;
      const want = 170;
      const radial = len < want ? 1 : -0.4;
      const tx = player.x + (dx / len) * radial * 60 + (-dy / len) * 50;
      const ty = player.y + (dy / len) * radial * 60 + (dx / len) * 50;
      if (tx < player.x - 20) keys.add('a');
      if (tx > player.x + 20) keys.add('d');
      if (ty < player.y - 20) keys.add('w');
      if (ty > player.y + 20) keys.add('s');
    }
  }
}
