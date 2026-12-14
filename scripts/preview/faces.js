// 全カードの効果の式の一覧のプレビュー（仕様書 014 §9。012 §14.1 の `?demo=faces` にあたる。カードの面ができるまでは「式の一覧」）。
// 開き方: npm run preview で起動し、/scripts/preview/faces.html を開く。引数: `w`（想い出カードの幅 px。カンマ区切り。既定 99,128,176）、
// `lw`（横長カードの幅。既定 118,160）、`fw`（床の幅。既定 150,89）、`only`（icons / mem / land / floor）、`from`・`count`（想い出カードの範囲）。
// 測ったもの: 枠からのはみ出し、アイコンの高さ（W に対する比）、数字の大きさ、名前の 1 行の収まり。警告は `window.__facesReport` と画面の上に出す。
import { createFormula, createFormulaIcon } from '/src/modules/js/ui/effect-formula-dom.js';
import { FACE_REGIONS, ICON_SPEC, LANDSCAPE_REGIONS, fitFormula } from '/src/modules/js/ui/effect-formula.js';
import { EGO_FORMULAS, FLOOR_FORMULAS, MEMORY_EFFECT_FORMULAS, OBJECTIVE_FORMULAS, SPIRIT_FORMULAS, recallFormula } from '/src/modules/js/ui/effect-formulas.js';

const params = new URLSearchParams(location.search);
const list = (/** @type {string} */ name, /** @type {number[]} */ fallback) =>
  params.has(name) ? /** @type {string} */ (params.get(name)).split(',').map(Number) : fallback;
const MEM_WIDTHS = list('w', [99, 128, 176]);
const LAND_WIDTHS = list('lw', [118, 160]);
const FLOOR_WIDTHS = list('fw', [150, 89]);
const only = params.get('only');
const show = (/** @type {string} */ part) => only === null || only === part;

/** アイコンの高さの下限（想い出カード: 幅 128 px で 18 px = 0.14 W。数字は 0.095 W）。横長・床は 18 px / 12 px */
const MEM_MIN_ICON = 0.14;
const MEM_MIN_TEXT = 0.095;
const LAND_MIN_ICON_PX = 18;
const LAND_MIN_TEXT_PX = 12;

/** UI スプライトにまだ無い部品の代用（試作の画像。`prepare-faces-placeholders.mjs` が out/mock-icons/ に写す） */
const MOCK = {
  kind_turn_start: 'k_turn', kind_activated: 'k_act', kind_constant: 'k_const', kind_instant: 'k_inst', kind_held: 'k_hand',
  act_construct: 'brush', act_analysis: 'brain', move_phase: 'move', icon_draw: 'draw', icon_open: 'open1', icon_discard: 'discard',
  icon_energy: 'energy', icon_energy_free: 'free', icon_swap: 'swap',
};
const ctx = {
  imgUrl: (/** @type {string} */ file) => `/src/img/${file}`,
  placeholder: (/** @type {string} */ sprite) => {
    if (sprite === 'icon_alt') {
      const span = document.createElement('span');
      span.className = 'faces-alt';
      span.style.cssText = 'display:inline-flex;flex-direction:column;align-items:center;font:900 0.34em/1 Arial,sans-serif;height:100%;justify-content:center';
      span.innerHTML = '<small style="font:900 1em/1 Arial">ALT</small><span style="font:900 2.1em/0.8 Arial">➔</span>';
      span.style.aspectRatio = '1.1';
      return span;
    }
    const name = /** @type {Record<string, string>} */ (MOCK)[sprite];
    if (name === undefined) {
      return undefined;
    }
    const img = document.createElement('img');
    img.src = `/scripts/preview/out/mock-icons/${name}.png`;
    img.alt = '';
    img.onerror = () => img.remove();
    return img;
  },
};

const root = /** @type {HTMLElement} */ (document.getElementById('faces-root'));
/** @type {string[]} */
const warnings = [];
let measured = 0;

/**
 * @param {string} tag
 * @param {string} [cls]
 * @param {string} [text]
 * @returns {HTMLElement}
 */
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls !== undefined) {
    e.className = cls;
  }
  if (text !== undefined) {
    e.textContent = text;
  }
  return e;
}

/**
 * 式を箱に置いて測る。
 * @param {HTMLElement} box 式を置く枠（大きさは呼び出し側が決めている）
 * @param {string} src
 * @param {import('/src/modules/js/ui/effect-formula.js').FaceRegion} region
 * @param {{ W: number, minIcon: number, minText: number, label: string, cap?: HTMLElement }} info 幅と下限（W に対する比ではなく px の下限は minIcon・minText に入れる。px）
 */
function place(box, src, region, info) {
  const fit = fitFormula(src, { ...region, minU: info.minIcon / info.W });
  const fx = createFormula(src, ctx);
  fx.style.fontSize = `${fit.u * info.W}px`;
  box.append(fx);
  measured += 1;
  box.dataset.irLabel = info.label;
  box.dataset.irSrc = src;
  box.dataset.irW = String(info.W);
  box.dataset.irMinIcon = String(info.minIcon);
  box.dataset.irMinText = String(info.minText);
}

/** 描画後に全部の箱を測る */
function audit() {
  for (const box of root.querySelectorAll('[data-ir-src]')) {
    const b = /** @type {HTMLElement} */ (box);
    const fx = /** @type {HTMLElement | null} */ (b.querySelector('.ir-fx'));
    if (fx === null) {
      continue;
    }
    const W = Number(b.dataset.irW);
    const minIcon = Number(b.dataset.irMinIcon);
    const minText = Number(b.dataset.irMinText);
    const boxRect = b.getBoundingClientRect();
    const fxRect = fx.getBoundingClientRect();
    const u = parseFloat(getComputedStyle(fx).fontSize);
    const problems = [];
    if (fxRect.width > boxRect.width + 0.5 || fxRect.height > boxRect.height + 0.5) {
      problems.push(`はみ出し（式 ${fxRect.width.toFixed(1)}×${fxRect.height.toFixed(1)}、枠 ${boxRect.width.toFixed(1)}×${boxRect.height.toFixed(1)}）`);
    }
    if (u < minIcon - 0.05) {
      problems.push(`アイコン ${u.toFixed(1)}px（下限 ${minIcon.toFixed(1)}px = ${(u / W).toFixed(3)} W）`);
    }
    const textPx = u * 0.7;
    if (fx.querySelector('.ir-fx-t') !== null && textPx < minText - 0.05) {
      problems.push(`数字 ${textPx.toFixed(1)}px（下限 ${minText.toFixed(1)}px）`);
    }
    // 画像が空（読めない）部品
    const empties = fx.querySelectorAll('.ir-fx-empty').length;
    const broken = [...fx.querySelectorAll('img')].filter((i) => !i.complete || i.naturalWidth === 0).length;
    if (empties + broken > 0) {
      problems.push(`画像の無い部品 ${empties + broken} 個`);
    }
    b.dataset.irU = u.toFixed(2);
    const cap = b.parentElement?.querySelector('.faces-cap');
    if (cap !== null && cap !== undefined) {
      cap.textContent = `${b.dataset.irLabel} u=${u.toFixed(1)}px (${(u / W).toFixed(3)}W)`;
    }
    if (problems.some((p) => !p.startsWith('画像'))) {
      b.classList.add('faces-over');
      cap?.classList.add('bad');
    }
    if (problems.length > 0) {
      warnings.push(`${b.dataset.irLabel} W=${W}: ${problems.join(' / ')} ${b.dataset.irSrc}`);
    }
  }
}

// ---- 部品 ----
function iconsSection() {
  root.append(el('h2', undefined, '部品（18px・30px。左が高さ 18px）'));
  const wrap = el('div', 'faces-icons');
  for (const key of Object.keys(ICON_SPEC)) {
    const item = el('div', 'faces-icon');
    const row = el('div', 'row');
    for (const px of [18, 30]) {
      const fx = el('span', 'ir-fx');
      fx.style.fontSize = `${px}px`;
      const line = el('span', 'ir-fx-line');
      const icon = createFormulaIcon(key, ctx);
      if (icon !== undefined) {
        line.append(icon);
      }
      fx.append(line);
      row.append(fx);
    }
    item.append(row, el('span', undefined, key));
    wrap.append(item);
  }
  root.append(wrap);
}

// ---- 想い出カード ----
/** @param {{ id: string, nameEn: string, level: number, recall: string, effectKind: string }[]} memory */
function memorySection(memory) {
  const from = Number(params.get('from') ?? 1);
  const count = Number(params.get('count') ?? 99);
  const cards = memory.filter((m) => Number(m.id.slice(1)) >= from && Number(m.id.slice(1)) < from + count);
  for (const W of MEM_WIDTHS) {
    root.append(el('h2', undefined, `想い出カード（紙の面。幅 ${W}px。効果の欄は白、想起効果の欄はベージュ）`));
    const grid = el('div', 'faces-grid');
    for (const m of cards) {
      const effect = /** @type {Record<string, string>} */ (MEMORY_EFFECT_FORMULAS)[m.id];
      const recall = recallFormula(m.recall, effect !== undefined);
      const item = el('div', 'faces-item');
      item.style.width = `${0.72 * W}px`;
      const cap = el('div', 'faces-cap', `${m.id}`);
      const paper = el('div', `faces-paper${m.level === 2 ? ' lv2' : ''}`);
      paper.style.width = `${0.72 * W}px`;
      // 名前（最大 0.084 W。1 行に収まる大きさまで縮める。下限 0.0775 W）
      const name = el('div', 'faces-name', m.nameEn);
      name.style.height = `${0.135 * W}px`;
      name.style.fontSize = `${0.084 * W}px`;
      name.style.padding = `0 ${0.015 * W}px`;
      name.dataset.irName = m.id;
      paper.append(name);
      const inner = 0.69 * W;
      if (effect !== undefined) {
        const eff = el('div', 'faces-eff');
        eff.style.height = `${0.42 * W}px`;
        paper.append(eff);
        const box = el('div');
        box.style.cssText = `width:${inner}px;height:100%;display:flex;align-items:center;justify-content:center`;
        eff.append(box);
        place(box, effect, FACE_REGIONS.memEffect, { W, minIcon: MEM_MIN_ICON * W, minText: MEM_MIN_TEXT * W, label: `${m.id} 効果` });
      }
      const rec = el('div', 'faces-rec');
      rec.style.height = `${(effect === undefined ? 0.44 : 0.185) * W}px`;
      paper.append(rec);
      const rbox = el('div');
      rbox.style.cssText = `width:${inner}px;height:100%;display:flex;align-items:center;justify-content:center`;
      rec.append(rbox);
      place(rbox, /** @type {string} */ (recall), effect === undefined ? FACE_REGIONS.memRecallBig : FACE_REGIONS.memRecall, {
        W,
        minIcon: MEM_MIN_ICON * W,
        minText: MEM_MIN_TEXT * W,
        label: `${m.id} 想起`,
      });
      item.append(cap, paper);
      grid.append(item);
    }
    root.append(grid);
  }
}

/** 名前が 1 行に収まるか（DOM で測る。幅 W ごとに、下限 0.0775 W まで縮められるか） */
function auditNames() {
  for (const W of MEM_WIDTHS) {
    for (const n of root.querySelectorAll('.faces-name')) {
      const name = /** @type {HTMLElement} */ (n);
      const avail = 0.69 * W;
      name.style.display = 'block';
      const probe = el('span', undefined, name.textContent ?? '');
      probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:700 100px Arial,Helvetica,sans-serif';
      document.body.append(probe);
      const em = probe.getBoundingClientRect().width / 100;
      probe.remove();
      const size = Math.min(0.084 * W, avail / em);
      name.style.fontSize = `${size}px`;
      name.style.display = 'flex';
      if (size < 0.0775 * W - 0.01) {
        warnings.push(`名前 ${name.dataset.irName} W=${W}: ${size.toFixed(2)}px（下限 ${(0.0775 * W).toFixed(2)}px）${name.textContent}`);
        name.classList.add('faces-over');
      }
    }
    break; // 名前は幅に比例するので、最初の幅だけで足りる（比で測る）
  }
}

// ---- 横長カード・床 ----
/**
 * @param {string} title
 * @param {number[]} widths
 * @param {{ label: string, src: string, region: string, kind: string }[]} items
 */
function landscapeSection(title, widths, items) {
  for (const W of widths) {
    root.append(el('h2', undefined, `${title}（幅 ${W}px）`));
    const grid = el('div', 'faces-grid');
    for (const it of items) {
      const region = /** @type {Record<string, import('/src/modules/js/ui/effect-formula.js').FaceRegion>} */ (LANDSCAPE_REGIONS)[it.region];
      const item = el('div', 'faces-item');
      const cap = el('div', 'faces-cap', it.label);
      const box = el('div', `faces-box ${it.kind}`);
      box.style.width = `${region.w * W}px`;
      box.style.height = `${region.h * W}px`;
      item.append(cap, box);
      grid.append(item);
      place(box, it.src, region, { W, minIcon: LAND_MIN_ICON_PX, minText: LAND_MIN_TEXT_PX, label: it.label });
    }
    root.append(grid);
  }
}

const catalog = await (await fetch('/scripts/preview/fixtures/catalog.json')).json();
/** @type {Record<string, string>} */
const egoNames = {};
for (const e of catalog.ego) {
  egoNames[e.id] = e.nameEn;
}

if (show('icons')) {
  iconsSection();
}
if (show('mem')) {
  memorySection(catalog.memory);
}
if (show('land')) {
  landscapeSection('自我（効果文と図の範囲）', LAND_WIDTHS, Object.entries(EGO_FORMULAS).map(([id, src]) => ({
    label: `${id} ${egoNames[id] ?? ''}`,
    src,
    region: id.startsWith('E') ? 'egoEnhanced' : 'ego',
    kind: '',
  })));
  landscapeSection('精神カードの BONUS', LAND_WIDTHS, Object.entries(SPIRIT_FORMULAS).map(([id, src]) => ({ label: id, src, region: 'spiritBonus', kind: 'spirit' })));
  landscapeSection('目標カードの CONDITION', LAND_WIDTHS, Object.entries(OBJECTIVE_FORMULAS).map(([id, o]) => ({ label: `${id} 条件`, src: o.condition, region: 'goalCondition', kind: 'goal' })));
  landscapeSection('目標カードの X', LAND_WIDTHS, Object.entries(OBJECTIVE_FORMULAS).map(([id, o]) => ({ label: `${id} X`, src: o.x, region: 'goalX', kind: 'goal' })));
}
if (show('floor')) {
  landscapeSection('床アクション（部屋名の下）', FLOOR_WIDTHS, Object.entries(FLOOR_FORMULAS).map(([id, src]) => ({
    label: id,
    src,
    region: ['F01', 'F04', 'F07', 'F10'].includes(id) ? 'floorActionLv2' : 'floorAction',
    kind: 'floor',
  })));
}

await document.fonts.ready;
await Promise.all([...root.querySelectorAll('img')].map((i) => (i.complete ? undefined : new Promise((r) => { i.onload = r; i.onerror = r; }))));
audit();
auditNames();

const summary = /** @type {HTMLElement} */ (document.getElementById('faces-summary'));
summary.textContent = `式 ${measured} 個を測定。警告 ${warnings.length} 件（想い出カードは幅 ${MEM_WIDTHS.join('・')}px、横長は ${LAND_WIDTHS.join('・')}px、床は ${FLOOR_WIDTHS.join('・')}px。デバイスピクセル比 ${window.devicePixelRatio}）`;
summary.classList.toggle('bad', warnings.length > 0);
for (const w of warnings) {
  root.before(el('div', 'faces-warn', w));
}
/** @type {any} */ (window).__facesReport = { measured, warnings };
document.documentElement.dataset.ready = '1';
