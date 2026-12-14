// 原本（data/）から WebP スプライトと配置表を生成する（仕様書 009 §10・§11）。ローカルのみで実行。
// 使い方: npm run build:sprites [-- --data <原本の絶対パス>] [--faces <build/card-faces の絶対パス>] [--out <dir>] [--js <path>]
// ワークツリーでは data/ と build/ が見えないので --data・--faces で指定する（--faces の既定は、リポジトリ本体の build/card-faces）。data/ は読み取りのみ。
// カードの表は文字なしの面（`npm run build:card-faces` の出力。012 §13.3）から、想い出・床の裏は印刷版（data/cards）から作る。
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import {
  SHEETS, SHEET_IDS, SOURCE_SIZE, UI_ITEMS, TRIM_ALPHA, cardSource, faceSource, isFaceKey, trimPlan, uiOutputSize,
  buildTable, renderTable, cellOf,
} from './lib/sprite-layout.mjs';
import { checkSprites } from './check-sprites.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** git のワークツリーでも、リポジトリ本体の直下（data/・build/ がある所）を返す */
function mainRoot() {
  try {
    const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: ROOT, encoding: 'utf8' }).trim();
    return path.resolve(common, '..');
  } catch {
    return ROOT;
  }
}

function parseArgs(argv) {
  const o = {
    data: path.join(ROOT, 'data'),
    faces: path.join(mainRoot(), 'build/card-faces'),
    out: path.join(ROOT, 'src/img'),
    js: path.join(ROOT, 'src/modules/js/ui/sprites.js'),
  };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--data') o.data = path.resolve(argv[++i]);
    else if (argv[i] === '--faces') o.faces = path.resolve(argv[++i]);
    else if (argv[i] === '--out') o.out = path.resolve(argv[++i]);
    else if (argv[i] === '--js') o.js = path.resolve(argv[++i]);
    else throw new Error(`不明なオプション: ${argv[i]}`);
  }
  return o;
}

/** アルファが TRIM_ALPHA を超える画素の外接矩形（原寸。端を含む） */
async function alphaBounds(buf) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = info.width, y0 = info.height, x1 = -1, y1 = -1;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * 4 + 3] > TRIM_ALPHA) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) throw new Error('絵が空です（アルファが閾値以下）');
  return { x0, y0, x1, y1 };
}

const within = (v, [lo, hi]) => v >= lo && v <= hi;

async function loadSource(data, rel, label, { faces = false } = {}) {
  const file = path.join(data, rel);
  try {
    await stat(file);
  } catch {
    throw new Error(faces
      ? `文字なしの面が見つかりません: ${file}（${label}）。先に npm run build:card-faces を実行してください`
      : `原本が見つかりません: ${file}（${label}）`);
  }
  const buf = await readFile(file);
  const meta = await sharp(buf).metadata();
  if (!faces && !meta.hasAlpha) throw new Error(`原本が透過(RGBA)ではありません: ${rel}`);
  return { buf, w: meta.width, h: meta.height };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  try {
    await stat(opts.data);
  } catch {
    throw new Error(`原本のディレクトリが見つかりません: ${opts.data}（--data <絶対パス> で指定）`);
  }

  // 1. 入力の検査と読み込み
  const sources = new Map();
  for (const id of SHEET_IDS) {
    const s = SHEETS[id];
    if (s.kind === 'ui') continue;
    for (const key of s.keys) {
      if (sources.has(key)) continue;
      const face = isFaceKey(key);
      const rel = face ? faceSource(key) : cardSource(key);
      const src = await loadSource(face ? opts.faces : opts.data, rel, key, { faces: face });
      const range = SOURCE_SIZE[s.kind];
      if (!within(src.w, range.w) || !within(src.h, range.h)) {
        throw new Error(`原本の寸法が想定外: ${rel} は ${src.w}x${src.h}`);
      }
      sources.set(key, src);
    }
  }
  const uiSources = new Map();
  const uiSizes = {};
  for (const item of UI_ITEMS) {
    const src = item.face === undefined
      ? await loadSource(opts.data, item.src, item.key)
      : await loadSource(opts.faces, item.face, item.key, { faces: true });
    if (item.size === 'trim') {
      const bbox = await alphaBounds(src.buf);
      src.plan = trimPlan(bbox, item);
      uiSizes[item.key] = uiOutputSize(item, src.w, src.h, bbox);
    } else {
      uiSizes[item.key] = uiOutputSize(item, src.w, src.h);
    }
    uiSources.set(item.key, src);
  }

  // 2〜4. 縮小・合成・書き出し
  const table = buildTable(uiSizes);
  await mkdir(opts.out, { recursive: true });
  const transparent = { r: 0, g: 0, b: 0, alpha: 0 };
  for (const id of SHEET_IDS) {
    const s = SHEETS[id];
    const sh = table.sheets[id];
    const inputs = [];
    if (s.kind === 'ui') {
      for (const item of UI_ITEMS) {
        const r = table.ui[item.key];
        const src = uiSources.get(item.key);
        // 切り詰めの余白が原画の外に出ることがある（絵が枠の端に接する）ので、透明な余白を足してから切り出す
        const PAD = 64;
        const padded = src.plan === undefined
          ? null
          : await sharp(src.buf).ensureAlpha().extend({ top: PAD, bottom: PAD, left: PAD, right: PAD, background: transparent }).png().toBuffer();
        const base = src.plan === undefined
          ? sharp(src.buf)
          : sharp(padded).extract({ left: src.plan.left + PAD, top: src.plan.top + PAD, width: src.plan.width, height: src.plan.height });
        const buf = await base.resize(r.w, r.h, { fit: 'fill', kernel: 'lanczos3' }).png().toBuffer();
        inputs.push({ input: buf, left: r.x, top: r.y });
      }
    } else {
      for (const key of s.keys) {
        const { col, row } = cellOf(id, key);
        const buf = await sharp(sources.get(key).buf)
          .resize(s.cellW, s.cellH, { fit: 'fill', kernel: 'lanczos3' }).png().toBuffer();
        inputs.push({ input: buf, left: col * s.cellW, top: row * s.cellH });
      }
    }
    const webp = s.kind === 'ui'
      ? { lossless: true, effort: 6 }
      : { quality: 80, alphaQuality: 100, effort: 6, smartSubsample: true };
    const out = await sharp({ create: { width: sh.w, height: sh.h, channels: 4, background: transparent } })
      .composite(inputs).webp(webp).toBuffer();
    await writeFile(path.join(opts.out, s.file), out);
    console.log(`${s.file}: ${sh.w}x${sh.h}, ${out.length} bytes`);
  }

  // 5. 配置表
  await mkdir(path.dirname(opts.js), { recursive: true });
  await writeFile(opts.js, renderTable(table));

  // 6. 出力の検査
  const result = await checkSprites({ imgDir: opts.out, jsFile: opts.js });
  for (const w of result.warnings) console.warn(`警告: ${w}`);
  if (result.errors.length) {
    for (const e of result.errors) console.error(`エラー: ${e}`);
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
