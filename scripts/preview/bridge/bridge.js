// 本物のサーバーにつなぐ画面。打ち手（play.mjs）が `window.ir` を呼んで、通知・状態を順に当て、操作し、画面の要約を取る。
import { createFakeBga, installGlobals } from '../fake-bga.js';
import { snapshot } from './snapshot.js';
import { candidates, press } from './candidates.js';

installGlobals();

/** @type {string[]} ページのエラー */
const errors = [];
const report = (/** @type {unknown} */ error) => errors.push(error instanceof Error ? `${error.message}\n${error.stack ?? ''}` : String(error));
window.addEventListener('error', (event) => report(event.error ?? event.message));
window.addEventListener('unhandledrejection', (event) => report(event.reason));
const consoleError = console.error;
console.error = (...args) => {
  errors.push(`console.error: ${args.map((a) => (a instanceof Error ? `${a.message}\n${a.stack}` : String(a))).join(' ')}`);
  consoleError(...args);
};

const titleEl = /** @type {HTMLElement} */ (document.getElementById('pagemaintitletext'));
const buttonsEl = /** @type {HTMLElement} */ (document.getElementById('generalactions'));
const gameArea = /** @type {HTMLElement} */ (document.getElementById('game_play_area'));
const panelsEl = /** @type {HTMLElement} */ (document.getElementById('pv-panels'));

let me = 0;
let actplayer = 0;
/** @type {Record<string, any>} */
let players = {};
/** @type {Record<string, any>} */
const registered = {};
/** @type {{ name: string, active: boolean, args: any } | null} */
let current = null;
/** 送ったがまだ返事をしていないアクション @type {{ name: string, args: unknown, resolve: () => void, reject: (e: Error) => void }[]} */
const outbox = [];
/** @type {{ message: string, type: string }[]} */
const messages = [];

const { bga, playerNameHtml, dispatchNotification } = createFakeBga({
  me: () => me,
  spectator: false,
  players: () => players,
  actplayer: () => actplayer,
  titleEl,
  buttonsEl,
  gameArea,
  animations: false,
  registered,
  messages,
  showError: report,
  performAction(name, args) {
    // 本番と同じく、引数は JSON にして送る
    const sent = JSON.parse(JSON.stringify(args ?? {}));
    return new Promise((resolve, reject) => outbox.push({ name, args: sent, resolve: () => resolve(undefined), reject }));
  },
});

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

/** 状態の切り替え（BGA: 離脱 → ボタンとタイトルを状態のものに → 入場） */
async function changeState(/** @type {any} */ state) {
  if (current !== null) {
    await registered[current.name]?.onLeavingState(current.args, current.active);
  }
  current = state;
  actplayer = state.actplayer;
  bga.statusBar.removeActionButtons();
  bga.statusBar.setTitle(state.active ? state.descriptionMyTurn : state.description);
  await registered[state.name]?.onEnteringState(state.args, state.active);
}

window.ir = {
  errors,
  messages,
  async boot(/** @type {any} */ view) {
    me = view.me;
    const gamedatas = view.gamedatas;
    players = gamedatas.players;
    gamedatas.gamestate = { name: view.state.name, args: view.state.args };
    const order = /** @type {number[]} */ (gamedatas.playerorder);
    const index = order.indexOf(me);
    for (const id of [...order.slice(index), ...order.slice(0, index)]) {
      panelsEl.insertAdjacentHTML('beforeend', `<div class="pv-panel" id="pv-panel-${id}">
        <div class="pv-panel-name">${playerNameHtml(id)} <span class="player_score">(<span id="player_score_${id}">${players[String(id)].score}</span>)</span></div>
        <div id="pv-panel-body-${id}" class="pv-panel-body"></div>
      </div>`);
    }
    const { Game } = await import('/src/modules/js/Game.js');
    const game = new Game(bga);
    game.setup(gamedatas);
    window.ir.game = game;
    await game.common?.ready;
    await game.playerAreas?.ready;
    await changeState(view.state);
    // 名前の測りは書体の読み込みを待つ（preview.js と同じ）
    const { faceFontsLoaded } = await import('/src/modules/js/cards/card-face-layer.js');
    await faceFontsLoaded();
    await document.fonts.ready;
    await window.ir.settle();
  },
  async apply(/** @type {any[]} */ timeline) {
    for (const item of timeline) {
      try {
        if (item.type === 'notif') {
          // 本物の BGA は、受け手（notif_）の無い通知を読み飛ばす
          await dispatchNotification(item.name, item.args, true);
        } else {
          await changeState(item);
        }
      } catch (error) {
        report(error);
      }
    }
    await window.ir.settle();
  },
  async settle() {
    // 非同期の描画（bga-cards の追加、状態クラスの候補の置き場）を待つ
    for (let i = 0; i < 2; i++) {
      await nextFrame();
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  },
  pending: () => (outbox.length === 0 ? null : { name: outbox[0].name, args: outbox[0].args }),
  async answer(/** @type {boolean} */ ok, /** @type {string} */ message) {
    const action = outbox.shift();
    if (ok) {
      action?.resolve();
    } else {
      bga.dialogs.showMessage(message, 'error');
      action?.reject(new Error(message));
    }
    await window.ir.settle();
  },
  state: () => (current === null ? null : { name: current.name, active: current.active, args: current.args }),
  candidates,
  async press(/** @type {number} */ index) {
    const result = press(index);
    await window.ir.settle();
    return result;
  },
  snapshot,
};
document.documentElement.dataset.ready = '1';
