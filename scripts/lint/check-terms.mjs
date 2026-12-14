// T1: 用語の統一（仕様書 013 §3.9・§3.10）。翻訳の対象の英語（JS の `_()`、PHP の `clienttranslate()`、
// `gameoptions.jsonc`・`stats.jsonc`・`gameinfos.jsonc` の英語の文字列）に、用語表で使わないと決めた語が残っていないかを見る。
// コードの識別子・コメント・通信の名前・CSS のクラス名には掛けない（翻訳の対象の文字列だけを取り出す）。
// 外部依存なし。実行: npm run lint:terms
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** 禁止語。`re` に合う文字列はエラー。`reason` は直し方 */
export const RULES = [
  { re: /compos(?:e|es|ed|ing|ition|itions)\b/i, reason: 'compose / composition は Construct / Construction' },
  { re: /(?<!psycho)analy[sz]/i, reason: 'analyze / analysis は Psychoanalyze / Psychoanalysis' },
  { re: /\bspirit/i, reason: 'spirit は Mind Track' },
  { re: /\bcorridor/i, reason: 'corridor は the Cloister' },
  { re: /\bobjective/i, reason: 'objective は Goal' },
  { re: /\binner light/i, reason: 'inner light は Psychic Light' },
  { re: /\bwild move/i, reason: 'Wild Move Key は Omni-Move Key' },
  { re: /\bpersonas?\b/i, reason: 'persona は personality' },
  { re: /[a-z,}] (?:Construct(?:s|ed|ing)?|Psychoanalyz(?:e|es|ed|ing))\b/, reason: '文の途中の動詞は小文字（construct / constructs / constructed / psychoanalyze）', raw: true },
  { re: /construct phase/i, reason: 'Construct phase は Construction phase' },
  { re: /construct token/i, reason: 'Construct token は Construction token' },
  { re: /\(s\)/, reason: '語尾の (s) は使わない（数を文の外に出す）' },
  { re: /\bmemory (?:card|deck)/, reason: 'memory card / deck は Memory card / Memory deck' },
  { re: /\bopen memory/i, reason: 'open memory cards は open cards' },
  { re: /\b(?:initial|enhanced) ego\b/, reason: 'initial / enhanced ego は Initial / Enhanced Ego' },
  { re: /\bego card/, reason: 'ego card は Ego card' },
];

/** 用語表と無関係で、禁止語に当たってもよい文字列（完全一致）。足すときは理由を書く */
export const ALLOWED = new Set([
  // 想い出カードの英語名（原本のカード名。用語表と無関係）
  'Subjective and Objective',
]);

/**
 * JS / PHP のソースから、翻訳の関数（`_(` / `clienttranslate(`）の第 1 引数の文字列リテラルを取り出す。
 * @param {string} code
 * @returns {{ text: string, line: number }[]}
 */
export function extractTranslatable(code) {
  /** @type {{ text: string, line: number }[]} */
  const out = [];
  const re = /(?<![A-Za-z0-9_$])(?:_|clienttranslate)\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g;
  for (const m of code.matchAll(re)) {
    out.push({ text: m[2].replace(/\\(['"`\\])/g, '$1'), line: code.slice(0, m.index).split('\n').length });
  }
  return out;
}

/**
 * jsonc の英語の文字列（`"name": "…"` など、値が文字列のもの）を取り出す。キーと日本語は除く。
 * @param {string} code
 * @returns {{ text: string, line: number }[]}
 */
export function extractJsonStrings(code) {
  /** @type {{ text: string, line: number }[]} */
  const out = [];
  code.split('\n').forEach((lineText, i) => {
    for (const m of lineText.matchAll(/:\s*"((?:\\.|[^"\\])*)"/g)) {
      out.push({ text: m[1], line: i + 1 });
    }
  });
  return out;
}

/**
 * @param {{ path: string, code: string }[]} sources
 * @returns {{ errors: string[] }}
 */
export function checkTerms(sources) {
  /** @type {string[]} */
  const errors = [];
  for (const { path: file, code } of sources) {
    const strings = file.endsWith('.jsonc') ? extractJsonStrings(code) : extractTranslatable(code);
    for (const { text, line } of strings) {
      if (ALLOWED.has(text)) {
        continue;
      }
      // `{spirit}` `${objective_name}` のようなアイコン・変数の記法は識別子なので見ない
      const visible = text.replace(/\$?\{[A-Za-z0-9_]+\}/g, '');
      for (const rule of RULES) {
        if (rule.re.test(rule.raw === true ? text : visible)) {
          errors.push(`${file}:${line}: 「${text}」: ${rule.reason}`);
          break;
        }
      }
    }
  }
  return { errors };
}

function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const files = execFileSync('git', ['ls-files', 'src'], { cwd: root, encoding: 'utf8' })
    .split('\n')
    .filter((f) => /\.(php|js|jsonc)$/.test(f) && !f.endsWith('gamepreferences.jsonc'));
  const { errors } = checkTerms(files.map((f) => ({ path: f, code: readFileSync(path.join(root, f), 'utf8') })));
  if (errors.length > 0) {
    console.error(errors.join('\n'));
    console.error(`\ncheck-terms: 用語表（仕様書 013 §3.9）に反する文字列が ${errors.length} 件あります。`);
    process.exit(1);
  }
  console.log(`check-terms: ${files.length} ファイルに問題なし`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
