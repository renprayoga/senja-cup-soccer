// Senja Cup — Dusk Derby: the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library. Outside the grader's container, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: only text_max_bytes shapes the bytes; the rest
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files, or a
// path under game/ over 1000 bytes).
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function listFiles(dir, base = dir) {
  const found = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const st = statSync(path);
    if (st.isDirectory()) found.push(...listFiles(path, base));
    else found.push({ path: path.slice(base.length + 1), bytes: st.size });
  }
  return found;
}

function refusalReport(err) {
  const lines = [`main.ts: no dossier.json written: buildDossier refuses this entry:`, `  ${err.message}`];
  const shots = existsSync(join(out, 'screenshots'))
    ? listFiles(join(out, 'screenshots'))
    : [];
  for (const f of shots) {
    if (f.bytes > CAPS.screenshots.max_bytes) lines.push(`  dossier cap: screenshots/${f.path} is ${f.bytes} bytes, over ${CAPS.screenshots.max_bytes}`);
  }
  if (shots.length > CAPS.screenshots.max) lines.push(`  dossier cap: ${shots.length} screenshots, over ${CAPS.screenshots.max}`);
  const gameFiles = existsSync(join(out, 'game')) ? listFiles(join(out, 'game')) : [];
  const gameBytes = gameFiles.reduce((sum, f) => sum + f.bytes, 0);
  if (gameFiles.length > CAPS.game_max_files) lines.push(`  dossier cap: game/ holds ${gameFiles.length} files, over ${CAPS.game_max_files}`);
  if (gameBytes > CAPS.game_max_bytes) lines.push(`  dossier cap: game/ is ${gameBytes} bytes, over ${CAPS.game_max_bytes}`);
  for (const f of gameFiles) {
    if (Buffer.byteLength(f.path, 'utf8') > CAPS.game_path_max_bytes) lines.push(`  dossier cap: game/${f.path} path over ${CAPS.game_path_max_bytes} bytes`);
  }
  return lines.join('\n');
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, CAPS));
  console.log(`main.ts: wrote ${join(out, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(err));
  process.exitCode = 1;
}
