import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import {SHOTS, CUES, DURATION, FPS, shotAt} from '../src/timeline.mjs';
import {renderRig} from '../src/engine/rig/rig.mjs';

// Timeline kontigu 0..2030, cues kontigu.
assert.equal(SHOTS[0].start, 0);
assert.equal(SHOTS.at(-1).end, DURATION);
for (let i = 1; i < SHOTS.length; i++) assert.equal(SHOTS[i].start, SHOTS[i - 1].end, `shot gap at ${i}`);
for (let i = 0; i < CUES.length; i++) { // cue frasa ASR: monoton, jeda wajar, dalam durasi
  assert.ok(CUES[i].start < CUES[i].end && CUES[i].end <= DURATION);
  if (i) assert.ok(CUES[i].start >= CUES[i - 1].end, `cue overlap at ${i}`);
}
// Timestamp kata ASR nyata: tiap cue punya words[] maks 7 kata, teks cocok,
// frame kata monoton naik, di dalam cue + durasi, dan urutan kata global
// (lintas cue) monoton tanpa tumpang tindih mulai.
let prevWord = null, wordCount = 0;
for (const [ci, cue] of CUES.entries()) {
  assert.ok(Array.isArray(cue.words) && cue.words.length >= 1 && cue.words.length <= 7, `cue ${ci} words`);
  assert.equal(cue.words.map((w) => w.w).join(' '), cue.text, `cue ${ci} text != words`);
  assert.equal(cue.start, cue.words[0].start, `cue ${ci} start != kata pertama`);
  assert.ok(cue.end >= cue.words.at(-1).end, `cue ${ci} end < kata terakhir`);
  for (const w of cue.words) {
    assert.ok(w.start < w.end && w.start >= 0 && w.end <= DURATION, `kata di luar durasi: ${w.w}`);
    assert.ok(w.start >= cue.start && w.end <= cue.end, `kata di luar cue ${ci}: ${w.w}`);
    if (prevWord) {
      assert.ok(w.start > prevWord.start, `mulai kata tidak monoton: ${prevWord.w} -> ${w.w}`);
      assert.ok(w.end > prevWord.end, `selesai kata tidak monoton: ${prevWord.w} -> ${w.w}`);
    }
    prevWord = w; wordCount++;
  }
}
assert.equal(wordCount, 165, 'total kata transkrip benar harus 165');
// data/word-timestamps.json harus sama persis dengan CUES di timeline.mjs.
const wt = JSON.parse(fs.readFileSync(new URL('../data/word-timestamps.json', import.meta.url), 'utf8'));
assert.equal(wt.words.length, wordCount);
assert.deepEqual(wt.cues, CUES);
assert.equal(wt.words.map((w) => w.w).join(' '), CUES.map((c) => c.text).join(' '));
for (let i = 1; i < wt.words.length; i++) {
  assert.ok(wt.words[i].start_s > wt.words[i - 1].start_s, `detik ASR tidak monoton di ${i}`);
  assert.equal(wt.words[i].start, Math.round(wt.words[i].start_s * FPS));
}
assert.equal(DURATION, 2030);
assert.ok(Math.abs(DURATION / FPS - 67.64) < 0.05);
// Deterministik: shotAt stabil + hash sampel sama dua kali.
const sample = () => {
  const h = [];
  for (let f = 0; f < DURATION; f += 37) h.push(crypto.createHash('sha256').update(JSON.stringify(shotAt(f))).digest('hex'));
  return h.join(',');
};
assert.equal(sample(), sample());
// Rig Adam master: identitas (badge/emblem/belah tengah) + pendukung beda palet.
const adam = renderRig({character: 'Adam', expression: 'surprised', prefix: 't1'}).svg;
assert.ok(adam.startsWith('<svg') && !/NaN|Infinity/.test(adam));
assert.ok(adam.includes('ADAM'), 'badge ADAM hilang');
for (const [name, expr] of [['Nara', 'happy'], ['Dimas', 'excited'], ['Raka', 'happy']]) {
  const svg = renderRig({character: name, expression: expr, prefix: 't2'}).svg;
  assert.ok(svg.startsWith('<svg') && !/NaN|Infinity/.test(svg), name);
}
console.log(JSON.stringify({frames: DURATION, shots: SHOTS.length, cues: CUES.length, words: wordCount, deterministic: true}, null, 2));
console.log('EP04 test PASS');
