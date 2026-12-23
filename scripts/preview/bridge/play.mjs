// 本物の画面と本物のサーバーをつないで、画面をでたらめに押して遊ぶ検査。使い方は ../README.md。
// 実行: node scripts/preview/bridge/play.mjs --games 2:1:plain,3:2:rich [--budget 60] [--requests 400] [--screens all|one] [--out 出力先]
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { startServer } from '../serve.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const CHROME_PATH = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
/** サーバーへの要求にならない押し方がこの回数続いたら、行き止まりの疑い */
const STUCK_PRESSES = 60;
/** 押すものの種類ごとの重み（種類を選んでから、その中の 1 つを一様に選ぶ） */
const WEIGHTS = { primary: 8, room: 4, card: 4, token: 3, secondary: 1.5, alert: 0.6, badge: 0.4, discard: 0.25, picked: 0.7, off: 0.1, other: 0.5 };

/** @param {string} name @param {string} fallback */
function option(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? fallback : process.argv[i + 1];
}

/** 種つきの乱数（mulberry32） @param {number} seed */
function randomOf(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** PHP の常駐プロセス（コンテナは 1 つ） */
function startPhp() {
  const child = spawn('docker', ['run', '--rm', '-i', '-v', `${root}:/app`, '-w', '/app', 'ir-test-php', 'php', 'scripts/preview/bridge/server.php'], {
    stdio: ['pipe', 'pipe', 'inherit'],
  });
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  return {
    /** @param {Record<string, unknown>} request @returns {Promise<any>} */
    async call(request) {
      child.stdin.write(`${JSON.stringify(request)}\n`);
      const { value, done } = await lines.next();
      if (done === true) {
        throw new Error('PHP が終了しました');
      }
      return JSON.parse(value);
    },
    close: () => child.stdin.end(),
  };
}

/** @param {Record<string, number>} counts @param {string} key */
const count = (counts, key, n = 1) => {
  counts[key] = (counts[key] ?? 0) + n;
};

const result = {
  /** @type {Record<string, { type: string, count: number, example: any }>} */
  problems: {},
  /** @type {any[]} */
  games: [],
  /** @type {Record<string, Record<string, number>>} */
  coverage: { state: {}, action: {}, choiceKind: {}, pressed: {}, notice: {} },
  requests: 0,
  compares: 0,
  presses: 0,
  /** 時間の内訳（ms） */
  times: /** @type {Record<string, number>} */ ({}),
};

const outDir = path.resolve(option('out', path.join(here, '../out/bridge')));
const budget = Number(option('budget', '60')) * 1000;
const maxRequests = Number(option('requests', '2000'));
const allScreens = option('screens', 'all') === 'all';
/** 画面を持つ席の番でも、乱数の打ち手（サーバー側）に進めさせる割合。終盤まで早く進めるため */
const autoRate = Number(option('auto', '0'));
const specs = option('games', '2:1:plain').split(',').map((s) => {
  const [players, seed, mode, layout] = s.split(':');
  return { players: Number(players), seed: Number(seed), rich: mode === 'rich', layout: Number(layout ?? 1) };
});

/**
 * 同じ形の違いをまとめる鍵。
 * @param {string} line
 */
const shape = (line) => line.replace(/\{[^}]*\}/g, '{}').replace(/"[^"]*"/g, '""').replace(/#card=[\w-]+/g, '#card').replace(/\[[\w-]+=[^\]]*\]/g, (m) => `${m.split('=')[0]}]`).replace(/\d+/g, 'N').replace(/\.ir-(can|off|picked)\b/g, '');

/**
 * @param {string} type @param {string} key @param {any} example
 * @returns {boolean} 初めて見た
 */
function problem(type, key, example) {
  const id = `${type}: ${key}`;
  const first = result.problems[id] === undefined;
  result.problems[id] ??= { type, count: 0, example };
  result.problems[id].count++;
  return first;
}

/** 違いの場所（置き場の道筋の末尾と、要素のタグ・最初の ir- クラス） @param {string} line */
function placeOf(line) {
  const at = line.indexOf(' > ');
  // カードの中（面の式など）の違いは、置き場ごとに 1 つにまとめる
  const inCard = line.slice(0, at).indexOf('/ir-card');
  if (inCard >= 0) {
    return `${line.slice(0, inCard).replace(/\([^)]*\)|\[\d+\]/g, '').split('/').slice(-2).join('/')} card-face`;
  }
  const places = line.slice(0, at).replace(/\([^)]*\)|\[\d+\]/g, '').split('/').slice(-3).join('/');
  const element = line.slice(at + 3);
  return `${places} ${element.match(/^\w+/)?.[0] ?? ''}${element.match(/\.ir-[\w-]+/)?.[0] ?? ''}`;
}

/** 手札のカードの ID（違いの例に添える） @param {string[]} board */
const handOf = (board) => board.flatMap((l) => /\/ir-hand(\[\d+\])? > .*#card=(\d+)/.exec(l)?.[2] ?? []).join(',');

/** 行の多重集合の差 @param {string[]} a @param {string[]} b */
function difference(a, b) {
  /** @type {Map<string, number>} */
  const left = new Map();
  for (const line of b) {
    left.set(line, (left.get(line) ?? 0) + 1);
  }
  return a.filter((line) => {
    const n = left.get(line) ?? 0;
    left.set(line, n - 1);
    return n <= 0;
  });
}

/** 状態が入り直していない画面の比較では、選択の途中の印を除く @param {string[]} lines */
const withoutSelection = (lines) => lines
  .filter((l) => !/\.ir-token-(plus|badge)[^>]*$/.test(l))
  .map((l) => l.replace(/\.ir-(can|picked|off|undo|token-pick|subject)(?![\w-])/g, '').replace(/\[(data-ir-why|data-ir-tip|data-ir-tip-text|data-order|role|aria-label|aria-pressed|aria-selected|aria-disabled)=[^\]]*\]/g, ''));

await mkdir(outDir, { recursive: true });
const { server, url } = await startServer(0);
const browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true });
const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
/** @type {Map<string, { status: number, headers: Record<string, string>, body: Buffer }>} */
const cdn = new Map();
await context.route('https://x.boardgamearena.net/**', async (route) => {
  const key = route.request().url();
  let entry = cdn.get(key);
  if (entry === undefined) {
    const response = await route.fetch();
    entry = { status: response.status(), headers: response.headers(), body: await response.body() };
    cdn.set(key, entry);
  }
  await route.fulfill(entry);
});
// 見つかった不具合をいったん塞いで、その先を調べる。ファイルは書き換えず、配るときに置き換える
// （JSON: [{ "path": "/src/modules/js/…", "search": "…", "replace": "…" }]）
const patchFile = option('patch', '');
if (patchFile !== '') {
  /** @type {{ path: string, search: string, replace: string }[]} */
  const patches = JSON.parse(await readFile(patchFile, 'utf8'));
  for (const file of new Set(patches.map((p) => p.path))) {
    let body = await readFile(path.join(root, file), 'utf8');
    for (const { search, replace } of patches.filter((p) => p.path === file)) {
      if (!body.includes(search)) {
        throw new Error(`--patch: ${file} に見つかりません: ${search}`);
      }
      body = body.replace(search, () => replace);
    }
    await context.route(`${url}${file}`, (route) => route.fulfill({ contentType: 'text/javascript; charset=utf-8', body }));
  }
}
const php = startPhp();
const started = Date.now();
const overBudget = () => Date.now() - started > budget;

async function openPage() {
  const page = await context.newPage();
  page.on('pageerror', (error) => problem('page-error', String(error.message).replace(/\d+/g, 'N'), { message: error.stack }));
  return page;
}

/** まっさらな画面を開く @param {import('playwright-core').Page} page */
async function load(page) {
  await page.goto(`${url}/scripts/preview/bridge/bridge.html`);
  await page.waitForSelector('html[data-ready="1"]');
}

/** @param {import('playwright-core').Page} page @param {any} view @param {Promise<void>} [loaded] 先に開いてある画面 */
async function boot(page, view, loaded) {
  const t = Date.now();
  await (loaded ?? load(page));
  await page.evaluate((v) => /** @type {any} */ (window).ir.boot(v), view);
  count(result.times, 'boot', Date.now() - t);
}

// 読み込み直しの画面は 2 枚を交互に使い、次の分は打っている間に開いておく
const spares = await Promise.all([openPage(), openPage()].map(async (opening) => {
  const page = await opening;
  return { page, loaded: load(page) };
}));
let turnOfSpare = 0;

for (const spec of specs) {
  if (overBudget()) {
    break;
  }
  const random = randomOf(spec.seed * 1009 + spec.players + (spec.rich ? 500 : 0));
  const game = { ...spec, requests: 0, ended: false, turnNo: 0, byScreen: 0, byAuto: 0 };
  result.games.push(game);
  /** @type {string[]} */
  const history = [];
  const info = () => ({ ...spec, screens: allScreens ? 'all' : 'one', request: game.requests, turn: status.turnNo, history: history.slice(-8) });
  let status = await php.call({ cmd: 'new', ...spec });
  if (status.ok !== true) {
    problem('server', status.message, spec);
    continue;
  }
  /** @type {number[]} */
  const seats = status.seats;
  const screenSeats = allScreens ? seats : [seats[spec.seed % seats.length]];
  /** @type {Map<number, import('playwright-core').Page>} */
  const pages = new Map();
  for (const seat of screenSeats) {
    const page = await openPage();
    pages.set(seat, page);
    await boot(page, (await php.call({ cmd: 'reload', seat })).view);
  }
  let injected = false;
  let stuck = 0;
  let rejections = 0;
  /** @type {string[]} 直近の押し方（行き止まりの再現用） */
  const trail = [];

  /** ページのエラーと、文字として出た undefined などを集める */
  const inspect = async (/** @type {import('playwright-core').Page} */ page, /** @type {number} */ seat) => {
    const errors = await page.evaluate(() => /** @type {any} */ (window).ir.errors.splice(0));
    for (const message of errors) {
      problem('page-error', String(message).split('\n')[0].replace(/\d+/g, 'N'), { ...info(), seat, message });
    }
  };

  /** 通知を順に当てた画面と、読み込み直した画面を比べる */
  const compare = async (/** @type {number} */ seat, /** @type {boolean} */ fresh) => {
    const live = pages.get(seat);
    if (live === undefined) {
      return;
    }
    const reloaded = await php.call({ cmd: 'reload', seat });
    if (reloaded.ok !== true) {
      problem('server', reloaded.message, info());
      return;
    }
    const spare = spares[turnOfSpare++ % spares.length];
    const comparePage = spare.page;
    await boot(comparePage, reloaded.view, spare.loaded);
    result.compares++;
    const [a, b] = await Promise.all([live, comparePage].map((p) => p.evaluate(() => /** @type {any} */ (window).ir.snapshot())));
    await inspect(comparePage, seat);
    for (const line of [...a.bad, ...b.bad]) {
      problem('bad-text', shape(line), { ...info(), seat, line });
    }
    const state = reloaded.view.state.name;
    // 状態に入り直していない画面は、選択の途中（タイトル・ボタン・印）が残るので、盤面だけを比べる
    for (const part of fresh ? /** @type {const} */ (['board', 'bar']) : /** @type {const} */ (['board'])) {
      let x = a[part];
      let y = b[part];
      if (!fresh) {
        x = withoutSelection(x);
        y = withoutSelection(y);
      }
      const onlyLive = difference(x, y);
      const onlyReload = difference(y, x);
      if (onlyLive.length === 0 && onlyReload.length === 0) {
        continue;
      }
      const type = fresh ? `diff-${part}` : `diff-kept-${part}`;
      // 場所（置き場の形と要素）ごとに分ける。1 つの違いがほかの違いを隠さないように
      /** @type {Map<string, { onlyLive: string[], onlyReload: string[] }>} */
      const places = new Map();
      for (const [list, field] of /** @type {const} */ ([[onlyLive, 'onlyLive'], [onlyReload, 'onlyReload']])) {
        for (const line of list) {
          const key = placeOf(line);
          const entry = places.get(key) ?? { onlyLive: [], onlyReload: [] };
          entry[field].push(line);
          places.set(key, entry);
        }
      }
      let name = '';
      for (const [key, lines] of places) {
        const hands = { handLive: handOf(a.board), handReload: handOf(b.board) };
        const example = { ...info(), seat, state, ...hands, active: reloaded.view.state.active, onlyLive: lines.onlyLive.slice(0, 8), onlyReload: lines.onlyReload.slice(0, 8), shots: name };
        if (problem(type, key, example)) {
          if (name === '') {
            name = `${type}-${Object.keys(result.problems).length}`;
            await live.screenshot({ path: path.join(outDir, `${name}-live.png`), fullPage: true });
            await comparePage.screenshot({ path: path.join(outDir, `${name}-reload.png`), fullPage: true });
          }
          example.shots = name;
        }
      }
    }
    spare.loaded = load(comparePage);
    // 失敗は次に使うときに出る（使わずに終わるときに、捕まえていない拒否にしない）
    spare.loaded.catch(() => {});
  };

  /** 要求の結果を全部の画面に当てて、比べる @param {any} response @param {number} actor @param {boolean} byScreen */
  const applyResponse = async (response, actor, byScreen) => {
    status = response;
    game.requests++;
    result.requests++;
    count(game, byScreen ? 'byScreen' : 'byAuto');
    game.turnNo = response.turnNo;
    for (const warning of response.warnings ?? []) {
      problem('php-warning', warning.replace(/\d+/g, 'N'), { ...info(), warning });
    }
    for (const [seat, page] of pages) {
      const timeline = response.timelines[seat];
      for (const item of timeline) {
        if (item.type === 'state') {
          count(result.coverage.state, item.name);
          if (item.name === 'EffectChoice' && item.args.choiceKind !== undefined && item.active) {
            count(result.coverage.choiceKind, item.args.choiceKind);
          }
        } else if (seat === response.seats?.[0] || seat === seats[0]) {
          count(result.coverage.notice, item.name);
        }
      }
      await page.evaluate((t) => /** @type {any} */ (window).ir.apply(t), timeline);
      if (seat === actor && byScreen) {
        await page.evaluate(() => /** @type {any} */ (window).ir.answer(true, ''));
      }
      await inspect(page, seat);
    }
    // 画面を通さない手（自動の打ち手）が状態に入り直さないとき（同じ状態のままのフリーアクション）、その席の画面は
    // 選択の途中のまま残る。本物では起こらないので、読み込み直す
    const own = pages.get(actor);
    if (!byScreen && own !== undefined && response.timelines[actor]?.some((/** @type {any} */ i) => i.type === 'state') !== true) {
      await boot(own, (await php.call({ cmd: 'reload', seat: actor })).view);
    }
    if (response.injected && !injected) {
      injected = true;
      for (const [seat, page] of pages) {
        await boot(page, (await php.call({ cmd: 'reload', seat })).view);
      }
    }
    if (pages.size > 0) {
      const freshFor = (/** @type {number} */ seat) => response.timelines[seat]?.some((/** @type {any} */ i) => i.type === 'state') === true;
      const targets = new Set([pages.has(actor) ? actor : screenSeats[0]]);
      if (pages.has(response.active)) {
        targets.add(response.active);
      }
      if (game.requests % 3 === 0) {
        targets.add(screenSeats[Math.floor(random() * screenSeats.length)]);
      }
      for (const seat of targets) {
        await compare(seat, freshFor(seat) || seat !== response.active);
      }
    }
  };

  const auto = async () => {
    const response = await php.call({ cmd: 'auto', seats: screenSeats });
    if (response.ok !== true) {
      problem('server', response.message.replace(/\d+/g, 'N'), { ...info(), message: response.message });
      return false;
    }
    history.push(`auto P${status.active} ${status.stateName}`);
    await applyResponse(response, status.active, false);
    return true;
  };

  try {
    while (!status.ended && game.requests < maxRequests && !overBudget()) {
      const seat = status.active;
      const page = pages.get(seat);
      if (page === undefined || (game.requests > 0 && random() < autoRate)) {
        if (!(await auto())) {
          break;
        }
        continue;
      }
      const list = await page.evaluate(() => /** @type {any} */ (window).ir.candidates());
      const giveUp = async (/** @type {string} */ reason) => {
        const state = await page.evaluate(() => /** @type {any} */ (window).ir.state());
        const bar = await page.evaluate(() => document.getElementById('page-title')?.innerText ?? '');
        const key = `${status.stateName} ${reason} ${state?.args?.choiceKind ?? ''}`;
        if (problem('dead-end', key, { ...info(), seat, bar, candidates: list.map((c) => `${c.kind}${c.picked ? '*' : ''} ${c.label}`), trail: [...trail], args: state?.args })) {
          const name = `dead-end-${Object.keys(result.problems).length}`;
          await page.screenshot({ path: path.join(outDir, `${name}.png`), fullPage: true });
          result.problems[`dead-end: ${key}`].example.shots = name;
        }
        stuck = 0;
        rejections = 0;
      };
      if (list.every((c) => c.kind === 'off') || stuck >= STUCK_PRESSES || rejections >= 10) {
        await giveUp(rejections >= 10 ? 'only rejected moves' : stuck >= STUCK_PRESSES ? 'no progress' : 'nothing to press');
        if (!(await auto())) {
          break;
        }
        continue;
      }
      const kinds = [...new Set(list.map((c) => (c.picked && c.kind !== 'primary' && c.kind !== 'card' ? 'picked' : c.kind)))];
      // 経路を作ったあとは、部屋を足すより支払いを選ぶ（長すぎる経路を作り続けない）
      const routed = list.some((c) => c.kind === 'alert') && status.stateName === 'Move';
      const weight = (/** @type {string} */ k) => (routed && k === 'room' ? 0.8 : WEIGHTS[k]);
      let at = random() * kinds.reduce((sum, k) => sum + weight(k), 0);
      const kind = kinds.find((k) => (at -= weight(k)) <= 0) ?? kinds[0];
      const indexes = list.map((c, i) => ((c.picked && c.kind !== 'primary' && c.kind !== 'card' ? 'picked' : c.kind) === kind ? i : -1)).filter((i) => i >= 0);
      // 押しても要求にならないまま続くときは、半分の回で選んだものを外す（選び過ぎて Confirm が押せないままにしない）
      const picked = indexes.filter((i) => list[i].picked);
      const pool = stuck % 20 >= 10 && picked.length > 0 && random() < 0.7 ? picked : indexes;
      const index = pool[Math.floor(random() * pool.length)];
      const chosen = list[index];
      const messagesBefore = await page.evaluate(() => /** @type {any} */ (window).ir.messages.length);
      const { covered } = await page.evaluate((i) => /** @type {any} */ (window).ir.press(i), index);
      result.presses++;
      trail.push(`${chosen.kind}${chosen.picked ? '*' : ''} ${chosen.label} | ${await page.evaluate(() => document.getElementById('generalactions')?.innerText.replace(/\n/g, ' / ') ?? '')} | picked ${await page.evaluate(() => document.querySelectorAll('#ir-root .ir-picked').length)}`);
      trail.splice(0, trail.length - 16);
      count(result.coverage.pressed, chosen.kind);
      // メッセージの箱（3 秒で消える代役）に隠れたのは数えない
      if (covered !== null && !covered.includes('pv-message')) {
        problem('covered', `${status.stateName} ${chosen.kind} by ${covered}`, { ...info(), seat, chosen, covered });
      }
      await inspect(page, seat);
      const pending = await page.evaluate(() => /** @type {any} */ (window).ir.pending());
      if (pending === null) {
        stuck++;
        // 選べるはずのものを押して「選べない」と言われるのは画面の中の食い違い
        if (chosen.kind !== 'off') {
          const after = await page.evaluate(() => /** @type {any} */ (window).ir.messages.slice());
          if (after.length > messagesBefore) {
            problem('message-on-selectable', `${status.stateName} ${chosen.kind} ${after.at(-1).message}`, { ...info(), seat, chosen });
          }
        }
        continue;
      }
      count(result.coverage.action, `${pending.name}@${status.stateName}`);
      const response = await php.call({ cmd: 'act', seat, action: pending.name, args: pending.args, seats: screenSeats });
      history.push(`P${seat} ${status.stateName} ${pending.name} ${JSON.stringify(pending.args)}`);
      if (response.ok !== true) {
        const state = await page.evaluate(() => /** @type {any} */ (window).ir.state());
        const bar = await page.evaluate(() => document.getElementById('page-title')?.innerText ?? '');
        const type = response.kind === 'crash' ? 'server' : 'rejected';
        const key = `${pending.name}@${status.stateName} ${response.message.replace(/\d+/g, 'N')}`;
        if (problem(type, key, { ...info(), seat, action: pending, message: response.message, bar, label: chosen.label, args: state?.args })) {
          const name = `${type}-${Object.keys(result.problems).length}`;
          await page.screenshot({ path: path.join(outDir, `${name}.png`), fullPage: true });
          result.problems[`${type}: ${key}`].example.shots = name;
        }
        if (response.kind === 'crash') {
          break;
        }
        await page.evaluate((m) => /** @type {any} */ (window).ir.answer(false, m), response.message);
        rejections++;
        stuck++;
        continue;
      }
      stuck = 0;
      rejections = 0;
      await applyResponse(response, seat, true);
    }
  } catch (error) {
    problem('tool', String(/** @type {Error} */ (error).message).split('\n')[0], { ...info(), stack: /** @type {Error} */ (error).stack });
  }
  game.ended = status.ended === true;
  for (const page of pages.values()) {
    await page.close();
  }
}

const server_ = await php.call({ cmd: 'coverage' });
if (server_.ok === true) {
  for (const [group, counts] of Object.entries(server_.counts)) {
    result.coverage[`server.${group}`] = counts;
  }
  for (const [check, { count: n, example }] of Object.entries(/** @type {Record<string, any>} */ (server_.soft))) {
    problem('server-check', check, { example: String(example).slice(0, 1500) });
    result.problems[`server-check: ${check}`].count = n;
  }
}
php.close();
await Promise.allSettled(spares.map((s) => s.loaded));
await browser.close();
server.close();

const index = (await readdir(outDir)).filter((f) => /^run-\d+\.json$/.test(f)).length + 1;
await writeFile(path.join(outDir, `run-${index}.json`), JSON.stringify(result, null, 1));

// これまでの実行（run-*.json）をまとめる
const total = { requests: 0, compares: 0, presses: 0, games: /** @type {any[]} */ ([]), coverage: /** @type {Record<string, Record<string, number>>} */ ({}), problems: /** @type {Record<string, any>} */ ({}) };
for (const file of (await readdir(outDir)).filter((f) => /^run-\d+\.json$/.test(f))) {
  const run = JSON.parse(await readFile(path.join(outDir, file), 'utf8'));
  total.requests += run.requests;
  total.compares += run.compares;
  total.presses += run.presses;
  total.games.push(...run.games);
  for (const [group, counts] of Object.entries(/** @type {Record<string, Record<string, number>>} */ (run.coverage))) {
    total.coverage[group] ??= {};
    for (const [key, n] of Object.entries(counts)) {
      count(total.coverage[group], key, n);
    }
  }
  for (const [key, p] of Object.entries(/** @type {Record<string, any>} */ (run.problems))) {
    total.problems[key] ??= { ...p, count: 0 };
    total.problems[key].count += p.count;
  }
}
await writeFile(path.join(outDir, 'total.json'), JSON.stringify(total, null, 1));

console.log(`この実行: ${result.games.length} ゲーム、${result.requests} リクエスト、${result.presses} 回押した、${result.compares} 回比べた（${Math.round((Date.now() - started) / 1000)} 秒）`);
for (const g of result.games) {
  console.log(`  ${g.players}人 seed ${g.seed} ${g.rich ? 'rich' : 'plain'}: ${g.requests} リクエスト（画面 ${g.byScreen} / 自動 ${g.byAuto}）、ターン ${g.turnNo}${g.ended ? '、終局' : ''}`);
}
for (const [key, p] of Object.entries(result.problems)) {
  console.log(`  [${p.count}] ${key.slice(0, 400)}`);
}
console.log(`通算: ${total.games.length} ゲーム、${total.requests} リクエスト、問題の種類 ${Object.keys(total.problems).length}（${path.join(outDir, 'total.json')}）`);
