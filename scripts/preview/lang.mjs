// プレビューを翻訳後の文で表示する（`--lang ja`。仕様書 017 §C）。`_` を、日本語の案（`npm run build:translations-ja` と同じ表）を引く関数に固定する。
// プレビューのページは後から `window._` を原文のまま返す関数に差し替えるので、書き換えを無視する。
import { buildRows } from '../lib/translations-ja.mjs';

/** 選べる言語。en は原文のまま（何もしない） */
export const LANGS = ['en', 'ja'];

/**
 * @param {import('playwright-core').BrowserContext} context
 * @param {string} lang
 */
export async function applyLang(context, lang) {
  if (!LANGS.includes(lang)) {
    throw new Error(`不明な言語: ${lang}（${LANGS.join(' / ')}）`);
  }
  if (lang === 'en') {
    return;
  }
  const map = Object.fromEntries((await buildRows()).map((row) => [row.en, row.ja]));
  await context.addInitScript((/** @type {Record<string, string>} */ ja) => {
    const translate = (/** @type {string} */ text) => ja[text] ?? text;
    Object.defineProperty(globalThis, '_', { get: () => translate, set: () => {}, configurable: false });
  }, map);
}
