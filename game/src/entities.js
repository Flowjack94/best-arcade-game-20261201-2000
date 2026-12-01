// Every moving thing in SPARKDRIFT, as plain objects plus the functions that
// step them. Enemies are the game's cast; each kind has one job and one shape:
//
//   drifter  — a magenta dart that chases the kite, the bread-and-butter foe.
//   spinner  — an amber diamond that weaves in sine waves and spits slow orbs.
//   splitter — a green hex that breaks into two minis when it pops.
//   mini     — the fast green shard a splitter leaves behind.
//   comet    — a cyan streak that crosses the arena on a fixed line, telegraphed.
//   warden   — the Surge Warden, a ring boss every 5th wave that spawns drifters
//              and fires radial orb bursts.

import { CONFIG } from './config.js';

export function circleHit(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.radius + b.radius;
  return dx * dx + dy * dy < r * r;
}

export function clampToArena(e, margin) {
  e.x = Math.max(margin, Math.min(CONFIG.width - margin, e.x));
  e.y = Math.max(margin, Math.min(CONFIG.height - margin, e.y));
}

export function createPlayer() {
  return {
    x: CONFIG.width / 2,
    y: CONFIG.height / 2 + 60,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: CONFIG.playerRadius,
    fireCd: 0,
    dashCd: 0,
    dashTime: 0,
    dashX: 0,
    dashY: 0,
    invuln: 0,
    shield: false,
    overcharge: 0,
    alive: true,
    thrust: 0,
  };
}

// Spawn just outside the arena edge so entries read as arrivals, not pops.
export function edgeSpawn(rng, margin = 40) {
  const side = rng.int(0, 3);
  if (side === 0) return { x: rng.range(0, CONFIG.width), y: -margin };
  if (side === 1) return { x: CONFIG.width + margin, y: rng.range(0, CONFIG.height) };
  if (side === 2) return { x: rng.range(0, CONFIG.width), y: CONFIG.height + margin };
  return { x: -margin, y: rng.range(0, CONFIG.height) };
}

export function createEnemy(kind, x, y, wave, rng) {
  const base = CONFIG.enemies[kind];
  const hpScale = 1 + Math.floor((wave - 1) / 4);
  const speedScale = 1 + Math.min(0.6, (wave - 1) * 0.04);
  const enemy = {
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: base.radius,
    hp: base.hp * (kind === 'warden' ? 1 + Math.floor(wave / 5) : hpScale),
    maxHp: base.hp * (kind === 'warden' ? 1 + Math.floor(wave / 5) : hpScale),
    speed: base.speed * speedScale,
    score: base.score,
    color: base.color,
    angle: rng ? rng.range(0, Math.PI * 2) : 0,
    spin: rng ? rng.range(-1.5, 1.5) : 0,
    t: rng ? rng.range(0, Math.PI * 2) : 0,
    fireCd: rng ? rng.range(1.2, 2.4) : 1.5,
    spawnCd: 4,
    burstCd: 5,
    grazed: false,
    flash: 0,
    // Comets lock a crossing line at spawn; spinners keep a weave phase.
    tx: x,
    ty: y,
  };
  if (kind === 'comet') {
    const target = {
      x: rng.range(60, CONFIG.width - 60),
      y: rng.range(60, CONFIG.height - 60),
    };
    const dx = target.x - x;
    const dy = target.y - y;
    const len = Math.hypot(dx, dy) || 1;
    enemy.vx = (dx / len) * enemy.speed;
    enemy.vy = (dy / len) * enemy.speed;
    enemy.angle = Math.atan2(dy, dx);
  }
  return enemy;
}

// Steer one enemy for a frame. Returns orbs a spinner/warden fired, if any.
export function updateEnemy(enemy, dt, player, rng) {
  const fired = [];
  enemy.t += dt;
  if (enemy.flash > 0) enemy.flash -= dt;

  if (enemy.kind === 'drifter' || enemy.kind === 'mini') {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const len = Math.hypot(dx, dy) || 1;
    const wobble = enemy.kind === 'mini' ? Math.sin(enemy.t * 6) * 0.6 : 0;
    const ax = dx / len + -dy / len * wobble;
    const ay = dy / len + dx / len * wobble;
    const alen = Math.hypot(ax, ay) || 1;
    enemy.vx += (ax / alen) * enemy.speed * 2.4 * dt;
    enemy.vy += (ay / alen) * enemy.speed * 2.4 * dt;
    const vlen = Math.hypot(enemy.vx, enemy.vy) || 1;
    const cap = enemy.speed * 1.6;
    if (vlen > cap) {
      enemy.vx = (enemy.vx / vlen) * cap;
      enemy.vy = (enemy.vy / vlen) * cap;
    }
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
    enemy.angle = Math.atan2(enemy.vy, enemy.vx);
  } else if (enemy.kind === 'spinner') {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const len = Math.hypot(dx, dy) || 1;
    const px = -dy / len;
    const py = dx / len;
    const weave = Math.sin(enemy.t * 2.2) * 0.9;
    enemy.x += (dx / len * enemy.speed + px * weave * enemy.speed) * dt;
    enemy.y += (dy / len * enemy.speed + py * weave * enemy.speed) * dt;
    enemy.angle += enemy.spin * dt;
    enemy.fireCd -= dt;
    if (enemy.fireCd <= 0 && len < 520) {
      enemy.fireCd = rng.range(2.2, 3.2);
      fired.push(createOrb(enemy.x, enemy.y, dx / len, dy / len));
    }
  } else if (enemy.kind === 'splitter') {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const len = Math.hypot(dx, dy) || 1;
    enemy.x += (dx / len) * enemy.speed * dt;
    enemy.y += (dy / len) * enemy.speed * dt;
    enemy.angle += enemy.spin * dt;
  } else if (enemy.kind === 'comet') {
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
    enemy.angle = Math.atan2(enemy.vy, enemy.vx);
  } else if (enemy.kind === 'warden') {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const len = Math.hypot(dx, dy) || 1;
    enemy.x += (dx / len) * enemy.speed * dt;
    enemy.y += (dy / len) * enemy.speed * dt;
    enemy.angle += dt * 0.8;
    enemy.spawnCd -= dt;
    enemy.burstCd -= dt;
    if (enemy.burstCd <= 0) {
      enemy.burstCd = rng.range(3.4, 4.4);
      const n = 10;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + enemy.angle;
        fired.push(createOrb(enemy.x, enemy.y, Math.cos(a), Math.sin(a)));
      }
    }
  }
  return fired;
}

export function createBullet(x, y, angle) {
  return {
    x, y,
    vx: Math.cos(angle) * CONFIG.bulletSpeed,
    vy: Math.sin(angle) * CONFIG.bulletSpeed,
    radius: CONFIG.bulletRadius,
    damage: CONFIG.bulletDamage,
    life: 1.1,
  };
}

export function updateBullet(bullet, dt) {
  bullet.x += bullet.vx * dt;
  bullet.y += bullet.vy * dt;
  bullet.life -= dt;
}

export function createOrb(x, y, dx, dy) {
  return {
    x, y,
    vx: dx * CONFIG.orbSpeed,
    vy: dy * CONFIG.orbSpeed,
    radius: CONFIG.orbRadius,
    life: 6,
  };
}

export function updateOrb(orb, dt) {
  orb.x += orb.vx * dt;
  orb.y += orb.vy * dt;
  orb.life -= dt;
}

export function createParticle(x, y, color, speed, life, size) {
  const a = Math.random() * Math.PI * 2;
  const v = speed * (0.3 + Math.random() * 0.7);
  return {
    x, y,
    vx: Math.cos(a) * v,
    vy: Math.sin(a) * v,
    color,
    life,
    maxLife: life,
    size,
  };
}

export function burst(particles, x, y, color, count, speed, life, size) {
  for (let i = 0; i < count; i++) {
    particles.push(createParticle(x, y, color, speed, life * (0.6 + Math.random() * 0.6), size));
  }
}

export function updateParticle(particle, dt) {
  particle.x += particle.vx * dt;
  particle.y += particle.vy * dt;
  particle.vx *= 1 - 2.2 * dt;
  particle.vy *= 1 - 2.2 * dt;
  particle.life -= dt;
}

export function createPickup(kind, x, y) {
  return {
    kind,
    x, y,
    radius: CONFIG.pickupRadius,
    life: CONFIG.pickupLifetime,
    t: Math.random() * Math.PI * 2,
  };
}

export function updatePickup(pickup, dt) {
  pickup.t += dt;
  pickup.life -= dt;
}

export function createFloater(x, y, text, color) {
  return { x, y, text, color, life: 0.9, maxLife: 0.9 };
}

export function updateFloater(floater, dt) {
  floater.y -= 42 * dt;
  floater.life -= dt;
}
