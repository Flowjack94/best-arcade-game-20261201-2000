// The wave director for SPARKDRIFT: what spawns, in what order, and how fast.
// Waves escalate in a readable way — more bodies, faster bodies, new kinds —
// and every 5th wave a Surge Warden arrives with its own warning banner.

import { CONFIG } from './config.js';
import { createEnemy, edgeSpawn } from './entities.js';

// The roster a wave draws from. New kinds join as the waves climb so the
// first ten seconds teach only drifters, and the depth arrives in layers.
export function waveRoster(wave) {
  const roster = ['drifter'];
  if (wave >= 2) roster.push('spinner');
  if (wave >= 3) roster.push('splitter');
  if (wave >= 4) roster.push('comet');
  return roster;
}

export function waveSize(wave) {
  return 5 + wave * 3;
}

export function spawnInterval(wave) {
  return Math.max(
    CONFIG.minSpawnInterval,
    CONFIG.baseSpawnInterval - wave * 0.05,
  );
}

export class WaveDirector {
  constructor(rng) {
    this.rng = rng;
    this.queue = [];
    this.spawnTimer = 0;
    this.wardenSpawned = false;
  }

  // Build the spawn queue for a wave: shuffled kinds, warden first on boss
  // waves so its entrance is unmistakable.
  beginWave(wave) {
    this.queue = [];
    const roster = waveRoster(wave);
    const size = waveSize(wave);
    for (let i = 0; i < size; i++) {
      this.queue.push(this.rng.pick(roster));
    }
    // Shuffle so the wave never reads as a fixed parade.
    for (let i = this.queue.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng.next() * (i + 1));
      [this.queue[i], this.queue[j]] = [this.queue[j], this.queue[i]];
    }
    this.wardenSpawned = false;
    this.spawnTimer = 0.4;
    if (wave % CONFIG.wardenEvery === 0) {
      this.queue.unshift('warden');
    }
  }

  // Drip the queue into the arena. Returns enemies spawned this frame.
  update(dt, wave, enemies) {
    const spawned = [];
    if (this.queue.length === 0) return spawned;
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return spawned;
    this.spawnTimer = spawnInterval(wave);
    const kind = this.queue.shift();
    if (kind === 'warden') {
      const top = this.rng.chance(0.5);
      spawned.push(createEnemy(
        'warden',
        this.rng.range(200, CONFIG.width - 200),
        top ? -60 : CONFIG.height + 60,
        wave,
        this.rng,
      ));
      this.wardenSpawned = true;
    } else {
      const p = edgeSpawn(this.rng);
      spawned.push(createEnemy(kind, p.x, p.y, wave, this.rng));
    }
    return spawned;
  }

  get pending() {
    return this.queue.length;
  }
}
