// Screenshot scenes for SPARKDRIFT. A URL like ?shot=play&seed=7 builds one
// deterministic mid-action frame: the game starts, an autopilot flies it for
// a fixed number of ticks, and the frame is rendered once. The shots are real
// renders of the game's own code — nothing here draws a fake scene by hand.
//
//   shot=start  title screen, drifters idling behind it
//   shot=play   wave 3, mid-fight: score top, lives top-right, wave top-left
//   shot=surge  wave 5, the Surge Warden on screen, two lives left
//   shot=end    game-over screen with the final score

import { CONFIG } from './config.js';
import { makeRng } from './rng.js';
import { createEnemy, createPickup, edgeSpawn } from './entities.js';

const DT = 1 / 60;

function seedEnemies(game, rng, kinds, count, minY = 40, maxY = 600) {
  for (let i = 0; i < count; i++) {
    const kind = kinds[Math.floor(rng.next() * kinds.length)];
    const p = edgeSpawn(rng, 30);
    const enemy = createEnemy(kind, p.x, p.y, game.wave, rng);
    enemy.x = rng.range(60, CONFIG.width - 60);
    enemy.y = rng.range(minY, maxY);
    game.enemies.push(enemy);
  }
}

function simulate(game, ticks) {
  game.autopilot = true;
  for (let i = 0; i < ticks; i++) {
    game.autopilotStep(DT);
    game.update(DT);
    if (game.state === 'gameover') break;
  }
  game.autopilot = false;
}

export function applyShotMode(game, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed') || 7);
  const rng = makeRng(seed);
  game.rng = rng.next.bind(rng);
  game.director.rng = rng;

  if (shot === 'start') {
    game.state = 'title';
    game.best = 12480;
    seedEnemies(game, rng, ['drifter', 'spinner', 'comet'], 7, 60, 560);
    for (let i = 0; i < 40; i++) game.update(DT);
  } else if (shot === 'play') {
    game.startGame();
    game.wave = 3;
    game.score = 2450;
    game.combo = 2.5;
    game.comboTimer = 2.5;
    game.director.beginWave(3);
    seedEnemies(game, rng, ['drifter', 'spinner', 'splitter'], 8);
    game.pickups.push(createPickup('core', 620, 300));
    game.pickups.push(createPickup('shield', 300, 460));
    simulate(game, 150);
  } else if (shot === 'surge') {
    game.startGame();
    game.wave = 5;
    game.score = 8120;
    game.lives = 2;
    game.combo = 3.0;
    game.comboTimer = 3.0;
    game.director.beginWave(5);
    // The queue already holds a warden for boss waves; the scene places its
    // own, so clear the queue to avoid a second Warden arriving mid-shot.
    // Leave one queued drifter with a huge timer so the wave can never count
    // as cleared during the fixed-length simulation.
    game.director.queue = ['drifter'];
    game.director.spawnTimer = 999;
    const warden = createEnemy('warden', CONFIG.width / 2, 130, 5, rng);
    warden.hp = Math.floor(warden.maxHp * 0.6);
    game.enemies.push(warden);
    seedEnemies(game, rng, ['drifter', 'spinner'], 5);
    game.pickups.push(createPickup('overcharge', 700, 420));
    simulate(game, 170);
  } else if (shot === 'end') {
    game.startGame();
    game.wave = 7;
    game.score = 12480;
    game.lives = 0;
    game.best = 12480;
    game.player.alive = false;
    game.state = 'gameover';
    game.banner = null;
    game.bannerTimer = 0;
    seedEnemies(game, rng, ['drifter', 'comet'], 5);
    for (let i = 0; i < 30; i++) game.update(DT);
  } else {
    return false;
  }

  game.render();
  document.title = 'shot-ready';
  window.__shotReady = true;
  return true;
}
