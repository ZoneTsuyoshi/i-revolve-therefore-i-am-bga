// 文字なしの面に英語を仮に重ねた見本の一覧画像（仕様書 012 §14.1）。card-regions.js の領域に texts.js の英語名・効果文を重ねる。
// 面は main の作業ツリーの build/card-faces/<キー>.png（npm run build:card-faces で作る）。出力は build/card-faces/sheet-sample-*.png。
// 使い方: node scripts/card-faces-sample.mjs。Chrome の場所は CHROME_PATH（既定は macOS の Google Chrome）。
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { KEYS } from './lib/card-regions-spec.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAIN = path.resolve(execFileSync('git', ['-C', ROOT, 'rev-parse', '--path-format=absolute', '--git-common-dir']).toString().trim(), '..');
const OUT = process.env.IR_FACES_OUT ?? path.join(MAIN, 'build/card-faces');
const CHROME_PATH = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

globalThis._ = (s) => s; // BGA の翻訳関数の代用（英語の原文をそのまま返す）
const { buildCardTexts } = await import(pathToFileURL(path.join(ROOT, 'src/modules/js/ui/texts.js')).href);
const { CARD_REGIONS } = await import(pathToFileURL(path.join(ROOT, 'src/modules/js/cards/card-regions.js')).href);
const catalog = JSON.parse(await readFile(path.join(ROOT, 'scripts/preview/fixtures/catalog.json'), 'utf8'));
const T = buildCardTexts();

const ICON_MAP = {
  draw: 'icon_draw', open: 'icon_open', light: 'token_light', energy: 'icon_energy', wildkey: 'token_wildkey',
  wisdom: 'key_book', will: 'key_fire', emotion: 'key_heart', wild: 'key_general',
};
const KIND_LABEL = { ACTIVATED: 'Activated', INSTANT: 'Instant', TURN_START: 'Turn start', HELD: 'Held', CONSTANT: 'Constant' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const icons = (s, iconDir) => esc(s).replace(/\{(\w+)\}/g, (m, n) => (ICON_MAP[n]
  ? `<img class="ic" src="${iconDir}/${ICON_MAP[n]}.png">`
  : `<span class="chip">${n === 'spirit' ? 'S' : n === 'floor' ? 'F' : n}</span>`));
const box = (r) => `left:${r.x}%;top:${r.y}%;width:${r.w}%;height:${r.h}%`;

function overlay(key, c, iconDir) {
  const t = T.cards[key] ?? {};
  const R = c.regions;
  const parts = [];
  const txt = (r, html, cls, extra = '') => parts.push(`<div class="t ${cls}" style="${box(r)};${extra}"><div class="in">${html}</div></div>`);
  if (c.kind === 'memory') {
    const m = catalog.memory.find((x) => x.id === key);
    txt(R.name, esc(t.name ?? ''), 'name');
    if (R.text) txt(R.text, `<b>${KIND_LABEL[m?.effectKind] ?? ''}:</b> ${icons(t.effect ?? '', iconDir)}`, 'eff');
    txt(R.energy, String(m?.energy ?? ''), 'num white');
    txt(R.score, String(m?.score ?? ''), 'num');
    txt(R.level, c.level === 1 ? 'I' : 'II', 'lvl');
    txt(R.no, `No.${Number(key.slice(1))}`, 'no');
    parts.push(`<div class="rec" style="${box(R.recall)}">${R.text ? '' : ''}</div>`);
  } else if (c.kind === 'floor') {
    txt(R.name, esc(t.name ?? ''), `name floor${c.level === 2 ? ' lv2' : ''}`);
    txt(R.actions, icons(t.action ?? '', iconDir), 'eff mini');
    if (R.bonus) parts.push(`<div class="rec" style="${box(R.bonus)}"></div>`);
  } else if (c.kind === 'ego' || c.kind === 'enhanced') {
    txt(R.name, esc(t.name ?? ''), 'name ego');
    txt(R.text, icons(t.effect ?? '', iconDir), 'eff ego');
    parts.push(`<div class="rec" style="${box(R.figure)}"></div>`);
  } else if (c.kind === 'objective') {
    txt(R.condition, icons(t.condition ?? '', iconDir), 'eff cond');
    txt(R.x, icons(t.x ?? '', iconDir), 'eff x');
    parts.push(`<div class="rec" style="${box(R.conditionFigure)}"></div><div class="rec" style="${box(R.thresholds)}"></div><div class="rec" style="${box(R.crystals)}"></div>`);
  } else if (c.kind === 'spirit') {
    const sp = catalog.spirit.find((x) => x.id === key);
    const LOCK = { WISDOM: 'lock_book', WILL: 'lock_fire', EMOTION: 'lock_heart' };
    txt(R.title, esc(t.name ?? ''), 'name spirit');
    txt(R.costTitle, 'COST', 'name panel');
    const cells = Object.entries(sp?.cost ?? {}).map(([k, n]) => `<span class="cell"><img src="${iconDir}/${LOCK[k]}.png"><b>×${n}</b></span>`).join('');
    txt(R.costBody, `<div class="cells">${cells}</div>`, 'panelbody');
    txt(R.bonusTitle, 'BONUS', 'name panel');
    let bonus = icons(t.bonus ?? '', iconDir);
    if (key === 'R1A' || key === 'R1B' || key === 'R1C') bonus = `<div class="cells"><span class="cell"><img src="${iconDir}/icon_draw.png"><b>+1</b></span></div>`;
    if (key.startsWith('R3')) bonus = `<div class="cells"><img style="width:80%" src="${iconDir}/tile_enhanced_ego.png"></div>`;
    txt(R.bonusBody, bonus, 'panelbody');
  } else if (c.kind === 'erev') {
    txt(R.name, 'ENHANCED EGO', 'name erev');
  }
  return parts.join('');
}

const CSS = `
body{margin:0;background:#3c3c40;font-family:Roboto,Arial,sans-serif}
.sheet{display:flex;flex-wrap:wrap;gap:6px;padding:6px;align-items:flex-start}
.card{position:relative;flex:none;container-type:inline-size;border-radius:3.5%/5%;overflow:hidden}
.card>img.face{display:block;width:100%}
.lab{position:absolute;left:3px;bottom:2px;color:#fff;font:10px sans-serif;background:#0008;padding:0 3px;z-index:3}
.t{position:absolute;overflow:hidden;display:flex;z-index:2}
.t .in{width:100%}
.name{align-items:center;justify-content:center;text-align:center;font-weight:700;color:#1b1b1b;font-size:8.4cqw;line-height:1.02}
.name.floor{color:#666;font-family:'Times New Roman',serif;align-items:flex-start;font-size:8.5cqw}.name.floor.lv2{color:#a97a10}
.name.ego{font-size:5cqw;color:#3d2a12}.name.spirit{font-size:4.6cqw;color:#111;text-shadow:-1px 0 #fff,1px 0 #fff,0 -1px #fff,0 1px #fff;justify-content:flex-start}
.name.tile{font-size:3cqw;color:#3d2a12}.name.erev{font-size:9cqw;color:#3d2a12}
.eff{align-items:flex-start;font-size:7.1cqw;line-height:1.13;color:#1b1b1b}
.eff.ego,.eff.spirit{font-size:3.6cqw;line-height:1.25}.eff.cond{font-size:3.6cqw;line-height:1.25;color:#f4f29b}.eff.x{font-size:3.4cqw;line-height:1.25;color:#111}
.eff.mini{font-size:3.2cqw;align-items:center;text-align:center;color:#333}
.num{align-items:center;justify-content:center;font-weight:900;font-size:15cqw;color:#111;text-shadow:0 0 3px #fff,0 0 3px #fff}.num.white{color:#fff;text-shadow:none}
.lvl{align-items:center;justify-content:center;font:700 11cqw 'Times New Roman',serif;color:#777}.no{align-items:center;justify-content:flex-end;font-weight:700;font-size:6.2cqw;color:#222}
.ic{height:1.15em;vertical-align:-.25em}.chip{display:inline-block;border:1px solid #333;font-size:.7em;padding:0 2px;border-radius:2px}
.name.panel{font-size:5.6cqw;color:#111;align-items:center;justify-content:center}.panelbody{align-items:center;justify-content:center;font-size:3.4cqw;line-height:1.2;color:#333}
.cells{display:flex;justify-content:space-around;align-items:center;width:100%}.cell{display:flex;flex-direction:column;align-items:center;width:30%}.cell img{width:70%}.cell b{font-size:6cqw}
.rec{position:absolute;border:1px dashed #c0392b;box-sizing:border-box;z-index:1;pointer-events:none}
`;

const FIT = `
for (const el of document.querySelectorAll('.t')) {
  const inn = el.querySelector('.in'); let fs = parseFloat(getComputedStyle(el).fontSize); const min = fs * 0.55;
  while ((inn.scrollHeight > el.clientHeight + 1 || inn.scrollWidth > el.clientWidth + 1) && fs > min) { fs -= 0.5; el.style.fontSize = fs + 'px'; }
  if (inn.scrollHeight > el.clientHeight + 1) el.style.outline = '2px solid red';
}`;

async function shoot(browser, name, keys, cardW, cols, widths = null) {
  const iconDir = pathToFileURL(path.join(OUT, 'icons')).href;
  const cards = keys.map((k, i) => {
    const c = CARD_REGIONS.cards[k];
    const w = widths ? widths[i] : cardW;
    return `<div class="card" style="width:${w}px"><img class="face" src="${pathToFileURL(path.join(OUT, `${k}.png`)).href}">${overlay(k, c, iconDir)}<span class="lab">${k}</span></div>`;
  });
  const sheetW = widths ? 1500 : cols * (cardW + 6) + 6;
  const html = `<!doctype html><meta charset="utf-8"><style>${CSS}.sheet{width:${sheetW}px}</style><div class="sheet">${cards.join('')}</div>`;
  const file = path.join(OUT, `sample-${name}.html`);
  await writeFile(file, html);
  const page = await browser.newPage({ viewport: { width: sheetW, height: 800 } });
  await page.goto(pathToFileURL(file).href);
  await page.evaluate('document.fonts.ready');
  await page.evaluate(FIT);
  await page.screenshot({ path: path.join(OUT, `sheet-sample-${name}.png`), fullPage: true });
  await page.close();
  console.log(`書いた: sheet-sample-${name}.png`);
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
const mem = KEYS.memory;
for (let i = 0; i < 3; i++) await shoot(browser, `memory-${i + 1}`, mem.slice(i * 33, (i + 1) * 33), 200, 11);
await shoot(browser, 'floor', KEYS.floor, 330, 4);
await shoot(browser, 'ego', [...KEYS.ego, ...KEYS.enhanced], 330, 4);
await shoot(browser, 'objective', KEYS.objective, 330, 4);
await shoot(browser, 'spirit', [...KEYS.spirit, 'Erev'], 330, 4);
// 実際の表示の大きさ（想い出 99・128・176 px、床 166・150・89・81 px、横長 118〜160 px）で読めるかの確認
const sizeKeys = [];
const sizeW = [];
for (const w of [99, 128, 176]) for (const k of ['M036', 'M052', 'M090']) { sizeKeys.push(k); sizeW.push(w); }
for (const w of [166, 150, 89, 81]) for (const k of ['F01', 'F05', 'F09']) { sizeKeys.push(k); sizeW.push(w); }
for (const w of [118, 140, 160]) for (const k of ['I03', 'O001', 'R3A']) { sizeKeys.push(k); sizeW.push(w); }
await shoot(browser, 'sizes', sizeKeys, 0, 12, sizeW);
await browser.close();
