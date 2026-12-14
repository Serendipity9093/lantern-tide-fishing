// Lantern Tide's hand-in program (Node 22, standard library only).
//
// The game is the game/ folder beside this file: static files a desktop browser
// plays offline, no build step and no network. This program copies game/ and
// screenshots/ into the output directory and writes dossier.json there with the
// vendored make.fun library — the summary the judge reads, screenshots first.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// To play it locally, serve game/ with any static server and open index.html.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate wants 3 or 4 screenshots; refuse early, in plain words, rather than
// handing the judge a dossier with a missing cover.
const shotNames = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((n) => !n.startsWith('.'))
  : [];
if (shotNames.length < 3 || shotNames.length > 4) {
  process.stderr.write(
    `lantern tide: screenshots/ holds ${shotNames.length} images: hand in 3 or 4 ` +
      '(the fight, the trophy, the shop, the take)\n',
  );
  process.exit(1);
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.'));
  process.stdout.write(
    `lantern tide: handed in game/, ${shots.length} screenshots (${shots.sort().join(', ')}) ` +
      `and dossier.json (${dossier.length} bytes)\n`,
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  process.stderr.write(`lantern tide: no dossier written: ${err.message}\n`);
  process.exitCode = 1;
}
