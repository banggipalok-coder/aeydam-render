// Salin master audio worker (audio/master.wav) ke public/audio/master.wav bila ada,
// lalu tulis flag src/audioFlag.ts. Bila belum ada: komposisi render tanpa audio.
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const src = path.join(root, 'audio/master.wav');
const dst = path.join(root, 'public/audio/master.wav');
let has = false;
if (fs.existsSync(src) && fs.statSync(src).size > 4096) {
  fs.mkdirSync(path.dirname(dst), {recursive: true});
  fs.copyFileSync(src, dst);
  has = true;
} else if (fs.existsSync(dst) && fs.statSync(dst).size > 4096) {
  has = true;
}
fs.writeFileSync(path.join(root, 'src/audioFlag.ts'),
  `// Dihasilkan tools/sync-audio.mjs — jangan edit manual.\nexport const HAS_MASTER_AUDIO = ${has};\n`);
console.log(has ? 'master audio terpasang: public/audio/master.wav' : 'master audio BELUM ada — render tanpa audio');
