// Synthesized sound for SPARKDRIFT. No audio files are needed for effects:
// every zap, boom and chime is built from oscillators and filtered noise in
// the Web Audio API. The background music is a looped WAV file played by the
// <audio> element in index.html; this module only starts it and mutes it.

export class SoundBank {
  constructor(musicElement) {
    this.music = musicElement || null;
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicStarted = false;
  }

  // Browsers only allow audio after a user gesture; call from the first
  // keydown / pointerdown and the context wakes up from then on.
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    if (this.music && !this.musicStarted) {
      this.musicStarted = true;
      this.music.volume = 0.35;
      const play = this.music.play();
      if (play && play.catch) play.catch(() => { this.musicStarted = false; });
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
    if (this.music) this.music.muted = muted;
  }

  // A short oscillator blip with a pitch slide and an exponential fade.
  blip(type, fromHz, toHz, seconds, volume, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, fromHz), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  // Filtered noise burst: the raw material of explosions and static hits.
  noise(seconds, volume, filterHz, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterHz;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(t0);
  }

  shoot() {
    this.blip('square', 880, 220, 0.09, 0.10);
  }

  enemyShoot() {
    this.blip('sawtooth', 320, 140, 0.16, 0.07);
  }

  explode(big) {
    this.noise(big ? 0.5 : 0.28, big ? 0.5 : 0.3, big ? 900 : 1400);
    this.blip('sine', big ? 160 : 220, 40, big ? 0.45 : 0.25, 0.35);
  }

  playerDown() {
    this.noise(0.8, 0.5, 700);
    this.blip('sawtooth', 320, 30, 0.8, 0.4);
  }

  pickup(kind) {
    if (kind === 'core') {
      this.blip('sine', 660, 990, 0.12, 0.22);
      this.blip('sine', 990, 1320, 0.12, 0.18, 0.07);
    } else if (kind === 'shield') {
      this.blip('triangle', 440, 660, 0.18, 0.22);
      this.blip('triangle', 660, 880, 0.18, 0.18, 0.1);
    } else {
      this.blip('square', 520, 1040, 0.14, 0.16);
      this.blip('square', 780, 1560, 0.14, 0.12, 0.08);
    }
  }

  graze() {
    this.blip('sine', 1500, 1900, 0.06, 0.08);
  }

  waveHorn() {
    this.blip('triangle', 220, 220, 0.28, 0.2);
    this.blip('triangle', 330, 330, 0.28, 0.2, 0.14);
    this.blip('triangle', 440, 440, 0.4, 0.22, 0.28);
  }

  gameOver() {
    this.blip('triangle', 392, 392, 0.3, 0.22);
    this.blip('triangle', 311, 311, 0.3, 0.22, 0.3);
    this.blip('triangle', 233, 220, 0.7, 0.24, 0.6);
  }
}
