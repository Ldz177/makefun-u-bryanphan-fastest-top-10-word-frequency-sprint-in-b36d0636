import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
const s = readFileSync(inDir + '/' + name, 'latin1');

// Tokenize with native splitting. Space-only text (plus an optional single
// trailing newline) takes the fast split(' ') path; anything with tabs, CRs
// or interior newlines falls back to a regex split on non-letters.
let toks;
if (!/[\t\r]|\n[\s\S]/.test(s)) {
  toks = (s.charCodeAt(s.length - 1) === 10 ? s.slice(0, -1) : s).split(' ');
} else {
  toks = s.split(/[^a-z]+/);
}

// Count. While few distinct words have been seen, a small array searched
// with native indexOf beats Map hashing; once distinct words pile up (or
// the cache is largish after 8k tokens) the counts move into a Map and the
// rest of the tokens go through it. Words are always compared in full, so
// hash-collision words and 'constructor' count correctly.
const cw = [];
const cc = [];
let i = 0;
const n = toks.length;
for (; i < n; i++) {
  const w = toks[i];
  if (!w) continue;
  const j = cw.indexOf(w);
  if (j >= 0) cc[j]++;
  else if (cw.length < 128) {
    cw.push(w);
    cc.push(1);
  } else break;
  if ((i & 8191) === 8191 && i > 8000 && cw.length > 32) {
    i++;
    break;
  }
}
const m = new Map();
for (let k = 0; k < cw.length; k++) m.set(cw[k], cc[k]);
for (; i < n; i++) {
  const w = toks[i];
  m.set(w, (m.get(w) | 0) + 1);
}
m.delete('');

// Bounded top-10, kept sorted best-first: count desc, then word asc, so a
// tie at 10th place keeps the lexicographically smallest words.
const top = [];
for (const [w, c] of m) {
  const len = top.length;
  if (len === 10) {
    const last = top[9];
    if (c < last[1] || (c === last[1] && w > last[0])) continue;
  }
  let k = len < 10 ? len : 9;
  while (k > 0) {
    const p = top[k - 1];
    if (p[1] > c || (p[1] === c && p[0] < w)) break;
    k--;
  }
  top.splice(k, 0, [w, c]);
  if (top.length > 10) top.length = 10;
}

let out = '';
for (const [w, c] of top) out += w + ' ' + c + '\n';
writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out);
