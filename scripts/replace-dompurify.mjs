// 入れてある配る JS（dist/jyotish-advisor.js）の中の DOMPurify の範囲だけを、node_modules の dompurify の
// purify.min.js に置き替える（範囲の外の byte は 1 つも替えない）。読むのと書くのは手元の file だけ（外へは出ない）。
// 使い方: node scripts/replace-dompurify.mjs <入れてある JS> <purify.min.js> <出す JS>
// 範囲: 「/*! @license DOMPurify 」で始まる注の頭から、束の DOMPurify の実体を作る「var Jm=cd();」の終わりまで。
// どちらの字も 1 つずつでなければ、何も書かずに 2 で終わる（閉じる側）。外から範囲の中を指す名は Jm だけ。
import { readFileSync, writeFileSync } from "node:fs";

const [input, purify, output] = process.argv.slice(2);
if (!input || !purify || !output) {
  process.stderr.write("usage: replace-dompurify.mjs <input> <purify.min.js> <output>\n");
  process.exit(2);
}
const START = "/*! @license DOMPurify ";
const END = "var Jm=cd();";
const text = readFileSync(input, "utf8");
const count = (s) => text.split(s).length - 1;
if (count(START) !== 1 || count(END) !== 1) {
  process.stderr.write("replace-dompurify: the range markers are not one each\n");
  process.exit(2);
}
const start = text.indexOf(START);
const end = text.indexOf(END) + END.length;
if (end <= start) {
  process.stderr.write("replace-dompurify: the range end is before its start\n");
  process.exit(2);
}
// 新しい DOMPurify は、自分の関数の囲いの中だけで動かし（束のほかの名とぶつからない）、実体を Jm にだけ渡す。
const min = readFileSync(purify, "utf8")
  .replace(/\n\/\/# sourceMappingURL=.*\s*$/, "")
  .trim();
if (!min.startsWith(START) || min.includes("sourceMappingURL")) {
  process.stderr.write("replace-dompurify: purify.min.js is not the expected shape\n");
  process.exit(2);
}
const replacement = `var Jm=(function(){var module={exports:{}},exports=module.exports;\n${min}\nreturn module.exports})();`;
writeFileSync(output, text.slice(0, start) + replacement + text.slice(end));
process.stdout.write(
  `replace-dompurify: range ${start}..${end} (${end - start} chars) -> ${replacement.length} chars\n`,
);
