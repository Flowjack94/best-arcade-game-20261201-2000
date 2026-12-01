// SPARKDRIFT tuning: every number that shapes how the game feels lives here,
// so balance can be changed without touching the simulation or the drawing.

export const CONFIG = {
  width: 960,
  height: 640,

  // The player kite.
  playerRadius: 13,
  playerSpeed: 340,
  playerAccel: 2600,
  playerFriction: 6.5,
  fireInterval: 0.14,
  bulletSpeed: 640,
  bulletRadius: 4,
  bulletDamage: 1,
  dashSpeed: 900,
  dashTime: 0.16,
  dashCooldown: 1.1,
  dashInvuln: 0.25,
  respawnInvuln: 2.0,
  startingLives: 3,

  // Scoring: kills pay the base value times the combo multiplier; risk pays
  // extra through graze bonuses and close-range kills.
  comboWindow: 4.0,
  comboStep: 0.25,
  comboMax: 4.0,
  grazeScore: 25,
  grazeRadius: 30,
  closeKillBonus: 50,
  closeKillRange: 130,
  waveClearBonus: 100,

  // Pickups.
  pickupRadius: 14,
  pickupLifetime: 9.0,
  overchargeTime: 8.0,
  coreValue: 50,

  // Waves.
  waveBreak: 3.0,
  baseSpawnInterval: 0.9,
  minSpawnInterval: 0.32,
  wardenEvery: 5,

  // Enemy base stats, scaled by wave in waves.js.
  enemies: {
    drifter:  { hp: 1, speed: 95,  radius: 15, score: 100, color: '#ff4fd8' },
    spinner:  { hp: 2, speed: 70,  radius: 16, score: 150, color: '#ffb02e' },
    splitter: { hp: 3, speed: 60,  radius: 19, score: 200, color: '#59ff7a' },
    mini:     { hp: 1, speed: 150, radius: 9,  score: 50,  color: '#8dff5e' },
    comet:    { hp: 1, speed: 380, radius: 11, score: 175, color: '#4fe3ff' },
    warden:   { hp: 40, speed: 42, radius: 46, score: 2000, color: '#ff3b5c' },
  },
  orbSpeed: 130,
  orbRadius: 6,

  // Presentation.
  shakeMax: 14,
  starCount: 110,
};

// Palette shared by the renderer and the HUD.
export const PALETTE = {
  bgTop: '#0a0d26',
  bgBottom: '#05060f',
  grid: 'rgba(80, 200, 255, 0.07)',
  hud: '#e8fbff',
  hudDim: '#7fa8c9',
  accent: '#4fe3ff',
  accentWarm: '#ffb02e',
  danger: '#ff3b5c',
  combo: '#ffe14f',
};
