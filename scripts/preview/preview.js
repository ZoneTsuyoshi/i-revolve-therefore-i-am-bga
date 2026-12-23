// BGA の API を模して、このゲームのクライアント（src/modules/js/Game.js）をブラウザで表示するプレビュー（使い方は README.md）。
// URL の引数: fixture（固定データの名前）、theme（light / dark）、spectator=1、animations=1、touch=0/1、captions=0/1（既定は 0 = Off）

import { createFakeBga, installGlobals } from './fake-bga.js';

/** この幅（px）未満をモバイル表示にする。BGA の実際の境目は未確認なのでここで仮置きしている */
const MOBILE_MAX_WIDTH = 980;
/** クライアントに状態クラスが登録されていなくてよい状態（BGA が何も出さない） */
const NO_CLIENT_HANDLER = ['GameEnd'];

const params = new URLSearchParams(location.search);
const fixtureName = params.get('fixture') ?? '4p-late';
const theme = params.get('theme') === 'dark' ? 'dark' : 'light';
const spectator = params.get('spectator') === '1';
const animations = params.get('animations') === '1';

const root = document.documentElement;
root.dataset.theme = theme;

/** @param {unknown} error */
function showError(error) {
  const message = error instanceof Error ? `${error.message}\n${error.stack ?? ''}` : String(error);
  const bar = /** @type {HTMLElement} */ (document.getElementById('pv-error'));
  bar.hidden = false;
  bar.textContent += `${message}\n`;
  root.dataset.error = `${root.dataset.error ?? ''}${message}\n`;
}
window.addEventListener('error', (event) => showError(event.error ?? event.message));
window.addEventListener('unhandledrejection', (event) => showError(event.reason));

// ---- body のクラス（BGA と同じ名前）----
const touchParam = params.get('touch');
const isTouch = touchParam === null ? navigator.maxTouchPoints > 0 || 'ontouchstart' in window : touchParam === '1';
function updateBodyClasses() {
  const mobile = window.innerWidth < MOBILE_MAX_WIDTH;
  document.body.classList.toggle('mobile_version', mobile);
  document.body.classList.toggle('desktop_version', !mobile);
  document.body.classList.toggle('touch-device', isTouch);
  document.body.classList.toggle('notouch-device', !isTouch);
  // プレイヤー設定 100 Card captions（cssPref のクラスは html にも body にも付く）
  document.body.classList.toggle('ir-captions-on', params.get('captions') === '1');
}
updateBodyClasses();
window.addEventListener('resize', updateBodyClasses);
installGlobals();

/** @type {{ me: number, state: { name: string, active: boolean, args: any, actplayer?: number } | null, steps?: any[], replay?: { name: string, args: any }[] }} */
let meta;
/** @type {Record<string, any>} */
let players = {};
/** @type {Record<string, any>} */
const registered = {};
/** @type {{ name: string, args: unknown }[]} */
const actions = [];
/** @type {any[]} */
window.__irActions = actions;
/** @type {{ message: string, type: string }[]} */
const messages = [];
/** @type {any[]} */
window.__irMessages = messages;

// BGA の標準の構造（#page-title の中に #pagemaintitletext と #generalactions）に合わせた id
const titleEl = /** @type {HTMLElement} */ (document.getElementById('pagemaintitletext'));
const buttonsEl = /** @type {HTMLElement} */ (document.getElementById('generalactions'));
const gameArea = /** @type {HTMLElement} */ (document.getElementById('game_play_area'));
const panelsEl = /** @type {HTMLElement} */ (document.getElementById('pv-panels'));

const { bga, playerNameHtml, dispatchNotification } = createFakeBga({
  me: () => meta.me,
  spectator,
  players: () => players,
  actplayer: () => meta.state?.actplayer ?? meta.me,
  titleEl,
  buttonsEl,
  gameArea,
  animations,
  registered,
  messages,
  showError,
  performAction(name, args) {
    console.log('performAction', name, JSON.stringify(args));
    actions.push({ name, args });
    return Promise.resolve();
  },
});

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

/**
 * fixture の steps（状態に入った後の操作）を実行する。`{ click: セレクター, nth?: 何番目か }`、`{ wait: ミリ秒 }`。
 * @param {any[]} steps
 */
async function runSteps(steps) {
  for (const step of steps) {
    if (typeof step.click === 'string') {
      const found = document.querySelectorAll(step.click);
      const target = /** @type {HTMLElement | undefined} */ (found[step.nth ?? 0]);
      if (target === undefined) {
        throw new Error(`steps: ${step.click}（${step.nth ?? 0} 番目）が見つかりません`);
      }
      target.click();
    } else if (typeof step.wait === 'number') {
      await new Promise((resolve) => setTimeout(resolve, step.wait));
    }
    await nextFrame();
  }
}

async function main() {
  if (!/^[\w-]+$/.test(fixtureName)) {
    throw new Error(`fixture の名前が不正です: ${fixtureName}`);
  }
  const response = await fetch(`/scripts/preview/fixtures/${fixtureName}.json`);
  if (!response.ok) {
    throw new Error(`固定データを読めません: ${fixtureName}（${response.status}）`);
  }
  const fixture = await response.json();
  meta = fixture.preview;
  const gamedatas = fixture.gamedatas;
  players = gamedatas.players;
  if (gamedatas.catalog === undefined) {
    gamedatas.catalog = await (await fetch('/scripts/preview/fixtures/catalog.json')).json();
  }
  const state = meta.state;
  if (state !== null) {
    // BGA は gamedatas.gamestate に今の状態を入れて渡す
    gamedatas.gamestate = { name: state.name, args: state.args };
  }

  // プレイヤーパネル: 自分を先頭に、席順で続ける（観戦者は席順のまま）。標準のスコア欄 `#player_score_<id>` も置く
  const order = /** @type {number[]} */ (gamedatas.playerorder);
  const myIndex = order.indexOf(meta.me);
  const panelOrder = spectator || myIndex < 0 ? order : [...order.slice(myIndex), ...order.slice(0, myIndex)];
  for (const id of panelOrder) {
    panelsEl.insertAdjacentHTML('beforeend', `<div class="pv-panel" id="pv-panel-${id}">
      <div class="pv-panel-name">${playerNameHtml(id)} <span class="player_score">(<span id="player_score_${id}">${players[String(id)].score}</span>)</span></div>
      <div id="pv-panel-body-${id}" class="pv-panel-body"></div>
    </div>`);
  }

  const { Game } = await import('/src/modules/js/Game.js');
  const game = new Game(bga);
  game.setup(gamedatas);
  for (const { name, args } of meta.replay ?? []) {
    await dispatchNotification(name, args);
  }
  if (state !== null) {
    const handler = registered[state.name];
    if (handler === undefined && !NO_CLIENT_HANDLER.includes(state.name)) {
      throw new Error(`状態 ${state.name} は登録されていません`);
    }
    const active = !spectator && state.active;
    titleEl.innerHTML = `${playerNameHtml(active ? meta.me : (state.actplayer ?? meta.me))} (${state.name})`;
    await handler?.onEnteringState(state.args, active);
    await nextFrame();
    await runSteps(meta.steps ?? []);
  }
  window.__irGame = game;

  const { faceFontsLoaded } = await import('/src/modules/js/cards/card-face-layer.js');
  await faceFontsLoaded();
  await document.fonts.ready;
  await nextFrame();
  root.dataset.ready = '1';
}

main().catch(showError);
