// 店に出ている束（jyotish-advisor の Web Component の 1 本の js）に、
// narrow.css の字だけを足して、新しい束を書く。束のほかの字は 1 字も替えない。
//
// 使い方: node tools/narrow-width/apply.mjs <今の束.js> <新しい束.js>
//
// 足す所: 影の根に入れる style の字のうち、`.ai-message-content hr { ... }` の規則の直後
// （この束では、本文の見た目の style の字の最後 = 後から入る style なので、同じ強さの規則に勝つ）。
// その規則が 1 つでなければ、書かずに止まる。
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const [, , inPath, outPath] = process.argv;
if (!inPath || !outPath) {
  console.error('usage: node apply.mjs <in.js> <out.js>');
  process.exit(2);
}
// 出す名が入れる名と同じ時も、もう在る file の時も、上書きせずに止まる（元の束を残す為）
if (resolve(outPath) === resolve(inPath) || existsSync(outPath)) {
  console.error(`stop: ${outPath} is the input or already exists`);
  process.exit(1);
}

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, 'narrow.css'), 'utf8');
const src = readFileSync(inPath, 'utf8');

const marker = 'S-1041 の足し 14';
if (src.includes(marker)) {
  console.error('stop: the bundle already has the narrow-width block');
  process.exit(1);
}

const anchor = '.ai-message-content hr {';
const first = src.indexOf(anchor);
if (first < 0 || src.indexOf(anchor, first + 1) >= 0) {
  console.error(`stop: expected exactly 1 "${anchor}", found ${first < 0 ? 0 : '2 or more'}`);
  process.exit(1);
}
const close = src.indexOf('}', first);
const eol = src.indexOf('\n', close);
if (close < 0 || eol < 0 || src.slice(close + 1, eol).trim() !== '') {
  console.error('stop: the hr rule does not end with "}" and a line break');
  process.exit(1);
}
const at = eol + 1;
const out = src.slice(0, at) + css + src.slice(at);

// 差が narrow.css の字だけである事を、書く前に確かめる
if (out.slice(0, at) !== src.slice(0, at) || out.slice(at + css.length) !== src.slice(at)) {
  console.error('stop: the result differs from the input outside the inserted block');
  process.exit(1);
}

writeFileSync(outPath, out);
const sha = (s) => createHash('sha256').update(s).digest('hex');
console.log(`in   ${Buffer.byteLength(src)} bytes sha256 ${sha(src)}`);
console.log(`out  ${Buffer.byteLength(out)} bytes sha256 ${sha(out)}`);
console.log(`added ${Buffer.byteLength(css)} bytes (narrow.css sha256 ${sha(css)}) at char ${at}`);
