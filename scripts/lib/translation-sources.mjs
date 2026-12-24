// 翻訳の原文（英語）を、JS の `_()`・PHP の `clienttranslate()`・jsonc（gameoptions / gamepreferences / stats）から集める。
// scripts/build-translations-ja.mjs と tests/js/translations-ja.test.mjs が使う。
// 文字列はリテラルだけを拾う（BGA の翻訳の抽出もリテラルだけ。003 §7.1）。
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** @param {string} dir @param {(file: string) => boolean} accept @returns {string[]} */
export function walk(dir, accept) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full, accept));
    else if (accept(full)) out.push(full);
  }
  return out;
}

/** クォートの中身を実際の文字列にする（`\'` `\"` `\\` と、JS の `\n`）。 */
function unescape(body, quote) {
  return body.replace(/\\(.)/g, (_m, c) => (c === 'n' && quote !== "'" ? '\n' : c === 'n' ? '\\n' : c));
}

/**
 * ソースの中の `<fn>('...')` のリテラルを、出てくる順に返す。
 * @param {string} source
 * @param {RegExp} callPattern 呼び出しの先頭（開き括弧と空白まで）
 * @returns {{ text: string, line: number }[]}
 */
export function extractCalls(source, callPattern) {
  const found = [];
  for (const m of source.matchAll(callPattern)) {
    const start = m.index + m[0].length;
    // コメントの中の例（`_('...')`）は拾わない
    const lineStart = source.lastIndexOf('\n', m.index) + 1;
    if (/^\s*(\*|\/\/|\/\*|#)/.test(source.slice(lineStart, m.index + 1))) continue;
    const quote = source[start];
    if (quote !== "'" && quote !== '"' && quote !== '`') continue;
    let i = start + 1;
    let body = '';
    while (i < source.length && source[i] !== quote) {
      if (source[i] === '\\') {
        body += source[i] + source[i + 1];
        i += 2;
      } else {
        body += source[i];
        i += 1;
      }
    }
    // 文字列の連結（'a' . 'b' や 'a' + 'b'）は断片になるので拾わない。呼び出しの閉じ括弧の前か確認する
    const after = source.slice(i + 1).match(/^\s*([,)])/);
    if (after === null) continue;
    found.push({ text: unescape(body, quote), line: source.slice(0, m.index).split('\n').length });
  }
  return found;
}

/** @returns {{ en: string, file: string, line: number, kind: 'js' | 'php' }[]} */
export function collectCodeStrings(root = ROOT) {
  const out = [];
  const src = path.join(root, 'src/modules');
  for (const file of walk(src, (f) => f.endsWith('.js'))) {
    const rel = path.relative(root, file);
    for (const c of extractCalls(readFileSync(file, 'utf8'), /(?<![\w$.])_\(\s*/g)) out.push({ en: c.text, file: rel, line: c.line, kind: 'js' });
  }
  for (const file of walk(src, (f) => f.endsWith('.php'))) {
    const rel = path.relative(root, file);
    for (const c of extractCalls(readFileSync(file, 'utf8'), /(?<![\w$])clienttranslate\(\s*/g)) out.push({ en: c.text, file: rel, line: c.line, kind: 'php' });
  }
  return out;
}

/** jsonc のコメント（行頭・行末の `//`、ブロックコメント）を、文字列の中を壊さずに落として JSON にする。 */
export function parseJsonc(text) {
  let out = '';
  let i = 0;
  let inString = false;
  while (i < text.length) {
    const c = text[i];
    if (inString) {
      out += c;
      if (c === '\\') out += text[++i];
      else if (c === '"') inString = false;
      i += 1;
    } else if (c === '"') {
      inString = true;
      out += c;
      i += 1;
    } else if (c === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i += 1;
    } else if (c === '/' && text[i + 1] === '*') {
      i = text.indexOf('*/', i + 2) + 2;
    } else {
      out += c;
      i += 1;
    }
  }
  return JSON.parse(out.replace(/,(\s*[}\]])/g, '$1'));
}

/**
 * gameoptions・gamepreferences・stats の翻訳される文字列。BGA の公式文書では、これらはゲームの翻訳ファイルではなく
 * サイト全体の翻訳ファイルに入る（totranslate。https://en.doc.boardgamearena.com/Translations）。
 * @returns {{ en: string, file: string, path: string }[]}
 */
export function collectJsoncStrings(root = ROOT) {
  const out = [];
  const read = (name) => parseJsonc(readFileSync(path.join(root, 'src', name), 'utf8'));
  const walkObj = (file, obj, trail, keys) => {
    if (obj === null || typeof obj !== 'object') return;
    for (const [k, v] of Object.entries(obj)) {
      if (keys.includes(k) && typeof v === 'string' && v !== '') out.push({ en: v, file: `src/${file}`, path: [...trail, k].join('.') });
      else walkObj(file, v, [...trail, k], keys);
    }
  };
  walkObj('gameoptions.jsonc', read('gameoptions.jsonc'), [], ['name', 'description', 'tmdisplay']);
  walkObj('gamepreferences.jsonc', read('gamepreferences.jsonc'), [], ['name']);
  const stats = read('stats.jsonc');
  walkObj('stats.jsonc', stats, [], ['name']);
  // value_labels は統計の値の表示名（ID → 文字列の配列）。これも翻訳画面に出る
  for (const [id, labels] of Object.entries(stats.value_labels ?? {})) {
    labels.forEach((en, i) => {
      if (en !== '') out.push({ en, file: 'src/stats.jsonc', path: `value_labels.${id}.${i}` });
    });
  }
  return out;
}
