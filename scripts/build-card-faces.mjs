// 文字なしのカード面の生成（仕様書 012 §3）。ローカルだけで動かす（原稿 data/illustrator と Ghostscript 不要の PyMuPDF が要る。CI では動かさない）。
// 使い方: npm run build:card-faces [-- --only floor,memory] [--keys M036] [--map] [--icons] [--sheet]
// Python の道具（scripts/card-faces）を呼び、最後に card-regions.js を書き直す。
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const r = spawnSync('sh', [path.join(HERE, 'card-faces/build.sh'), ...args], { stdio: 'inherit' });
if (r.status !== 0) process.exit(r.status ?? 1);
if (!args.includes('--map')) {
  const w = spawnSync('node', [path.join(HERE, 'build-card-regions.mjs')], { stdio: 'inherit' });
  if (w.status !== 0) process.exit(w.status ?? 1);
}
