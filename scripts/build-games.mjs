// Genera los playables sueltos (con el puente KGH dentro) en dist/playables/
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'fs';
const bridge = readFileSync('src/games/kgh-bridge.js', 'utf8');
mkdirSync('dist/playables', { recursive: true });
for (const f of readdirSync('src/games').filter((f) => f.endsWith('.html'))) {
  writeFileSync('dist/playables/' + f, readFileSync('src/games/' + f, 'utf8').replace('/*KGH_BRIDGE*/', bridge));
  console.log('playable', f);
}
