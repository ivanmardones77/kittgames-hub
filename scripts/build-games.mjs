// Genera los playables sueltos (con el puente KGH dentro) en dist/playables/
import { readFileSync, writeFileSync, mkdirSync, readdirSync, cpSync } from 'fs';
import { join } from 'path';

const bridge = readFileSync('src/games/kgh-bridge.js', 'utf8');
mkdirSync('dist/playables', { recursive: true });

// Copy assets
mkdirSync('dist/assets/art/g', { recursive: true });
try {
  cpSync('src/assets/art/g', 'dist/assets/art/g', { recursive: true, force: true });
  console.log('✓ Copied assets to dist/assets/art/g');
} catch (e) {
  console.warn('Warning: Could not copy assets:', e.message);
}

// Generate playables
for (const f of readdirSync('src/games').filter((f) => f.endsWith('.html'))) {
  writeFileSync('dist/playables/' + f, readFileSync('src/games/' + f, 'utf8').replace('/*KGH_BRIDGE*/', bridge));
  console.log('playable', f);
}
