# SPARKDRIFT

[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Flowjack94/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Flowjack94/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original neon arcade arena game — entry for the make.fun bounty
**"Make the best arcade game"** (`best-arcade-game-20261201-2000`).

## The game

You fly the kite, a little spark-ship, through the Drift — a neon arena
that keeps throwing worse things at you. One rule learned in ten seconds:
shoot the drift, don't get touched. A hundred rounds of mastering: waves
that escalate, a combo that pays for risk, grazes that pay for nerve, and
a dash that saves a run when it is spent at the right moment.

- **Fly** with WASD or arrow keys (touch: drag to steer, auto-fire).
- **Aim** with the mouse, **fire** by holding click or Space.
- **Dash** with Shift or right-click — a burst with a blink of invulnerability.
- **Enemies:** drifters that chase, spinners that weave and spit orbs,
  splitters that break into minis, comets that cross the arena on a
  telegraphed line — and every 5th wave, the **Surge Warden**, a ring boss
  that spawns drifters and fires radial bursts.
- **Pickups:** cores (score + combo), shields (one free hit), overcharge
  (triple fire rate for 8 seconds).
- **Scoring:** kills pay base × combo, close-range kills pay +50, grazing
  a foe pays +25, clearing a wave pays 100 × wave.
- **HUD:** score across the top, wave number top-left, lives counted
  top-right, combo meter under the score. Game over shows the final score,
  the wave reached, and the best score (kept in localStorage).
- **Sound:** synthesized effects in code plus a 24-second chiptune loop
  (`game/audio/music-loop.wav`, generated for this game). M mutes, P pauses,
  R restarts instantly.

## Play it

Serve `game/` with any static server and open `index.html` in desktop
Chrome — it plays with no network request:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

## Layout

```
game/
  index.html            the page: canvas + music element, nothing external
  audio/music-loop.wav  the 24s chiptune loop
  src/
    config.js           all tuning numbers in one place
    rng.js              seeded RNG for deterministic screenshot scenes
    audio.js            synthesized WebAudio effects + music control
    input.js            keyboard, mouse and touch
    entities.js         player, the five enemy kinds + Warden, bullets,
                        orbs, particles, pickups, floating score text
    waves.js            the wave director: roster, escalation, boss waves
    render.js           vector sprites, background, HUD, title, game over
    shots.js            deterministic ?shot= scenes for the screenshots
    game.js             state machine, simulation, scoring, autopilot
    main.js             boot + frame loop
main.ts                 hands game/ + screenshots/ to /output with the dossier
vendor/makefun-game.ts  the kit's dossier library, unchanged
screenshots/            real renders of this game's own code in a browser
```

## License

MIT — see `LICENSE`.
