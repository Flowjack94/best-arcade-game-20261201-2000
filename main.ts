// SPARKDRIFT's hand-in program. It copies game/ and screenshots/ from this
// repository to /output (MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts, the
// kit's library, unchanged. Nothing else is written; the game itself is
// static files, so the hand-in is a copy plus the dossier the scorer
// rebuilds byte for byte.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

const gameDir = join(repoRoot, 'game');
const screenshotsDir = join(repoRoot, 'screenshots');

if (!existsSync(gameDir)) throw new Error('game/ is missing from the repository');
if (!existsSync(screenshotsDir)) throw new Error('screenshots/ is missing from the repository');

mkdirSync(outputDir, { recursive: true });

// Clear only what this program owns, so a stale file from an earlier run
// can never ride along into the hand-in.
for (const name of ['game', 'screenshots', 'dossier.json']) {
  rmSync(join(outputDir, name), { recursive: true, force: true });
}

cpSync(gameDir, join(outputDir, 'game'), { recursive: true });
cpSync(screenshotsDir, join(outputDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log(`SPARKDRIFT handed in to ${outputDir}`);
console.log(`dossier.json: ${dossier.length} bytes`);
