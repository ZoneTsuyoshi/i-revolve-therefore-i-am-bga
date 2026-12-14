// 効果の式の一覧（faces.html）を撮る。実行: npm run preview:faces（PREVIEW_PORT でポート、CHROME_PATH で Chrome を指定）。
// 出力: scripts/preview/out/faces/<part>-dpr<1|2>.png。等倍（DPR 1）でも撮る（014 §9）。測定の警告を出力し、あれば終了コード 1。
// 引数: --dpr 1,2（既定 1,2）、--part icons,mem,land,floor（既定は全部）、--strict（警告があれば失敗。既定は警告のみ）
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareFacesPlaceholders } from './prepare-faces-placeholders.mjs';
import { startServer } from './serve.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const CHROME_PATH = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const argv = process.argv.slice(2);
const arg = (/** @type {string} */ name, /** @type {string} */ fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : fallback;
};
const dprs = arg('dpr', '1,2').split(',').map(Number);
const parts = arg('part', 'icons,mem,land,floor').split(',');
const strict = argv.includes('--strict');

const copied = await prepareFacesPlaceholders();
console.log(`代用の画像: ${copied} 個`);
await mkdir(path.join(here, 'out', 'faces'), { recursive: true });
const { server, url } = await startServer();
const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
let total = 0;
try {
  for (const dpr of dprs) {
    const context = await browser.newContext({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: dpr });
    for (const part of parts) {
      const page = await context.newPage();
      /** @type {string[]} */
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      await page.goto(`${url}/scripts/preview/faces.html?only=${part}`);
      await page.waitForSelector('html[data-ready="1"]', { timeout: 30000 });
      const report = await page.evaluate('window.__facesReport');
      await page.screenshot({ path: path.join(here, 'out', 'faces', `${part}-dpr${dpr}.png`), fullPage: true });
      console.log(`[dpr ${dpr}] ${part}: 式 ${report.measured} 個、警告 ${report.warnings.length} 件${errors.length > 0 ? `、エラー ${errors.length} 件` : ''}`);
      for (const w of report.warnings) {
        console.log(`  ${w}`);
      }
      for (const e of errors) {
        console.log(`  ERROR ${e}`);
      }
      total += report.warnings.length + errors.length;
      await page.close();
    }
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log(total === 0 ? '警告なし' : `警告 ${total} 件`);
process.exit(strict && total > 0 ? 1 : 0);
