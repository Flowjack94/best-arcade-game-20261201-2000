// Boot for SPARKDRIFT: create the game, wire the frame loop, and honour
// ?shot= for deterministic screenshot renders (see shots.js).

import { Game } from './game.js';
import { applyShotMode } from './shots.js';

const canvas = document.getElementById('game');
const game = new Game(canvas, { seed: 20261202 });
window.__game = game;

const params = new URLSearchParams(window.location.search);
if (applyShotMode(game, params)) {
  // Screenshot mode: one deterministic frame is already rendered; no loop.
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (game.autopilot) game.autopilotStep(dt);
    game.update(dt);
    game.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
