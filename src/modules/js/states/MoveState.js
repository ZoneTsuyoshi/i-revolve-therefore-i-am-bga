/**
 * 状態 31 `Move`: ターンプレイヤーが経路と支払いを計画し、`actMove` で 1 回送る（仕様書 009 §3.1、006 §5.1）。
 * 規則は move-plan.js の純粋関数に任せ、ここは回廊の部屋・手札・自己構成済みカード・ステータスバーのボタンをつなぐだけ。
 *
 * 流れ:
 * 1. 入る部屋を順にクリックして経路を作る（入れる部屋は `ir-can`、入れない部屋は `ir-off`、経路の部屋は `ir-picked` と順番の札。「Undo last room」（赤・右端）か、経路の最後の部屋を押すと 1 つ戻す。011 §5.5）
 * 2. 払うものをまとめて選ぶ: 自己構成済みカード・手札をクリックで選択のオン・オフ（鍵は順不同）、心光・万能移動鍵は領域のトークンを押して数量
 * 3. 選んだ資源は規則を守って各部屋の錠前に自動で割り当てられる（`solveMovePayment`）。ステータスバーに充足・不足・余りが出る
 * 4. 全部の錠前が払えたら「Confirm move」（割り当ての結果を `{rooms, payments}` にして送る）。Reset はない（010 §2.3）
 * ターンプレイヤーには、手札のレールの「Discard 2 for Psychic Light」（BGA 標準のボタン）と、獲得できる目標（青の「Claim Goal」）のフリーアクションも出す（006 §6.2。FreeActionsUi.js）。
 * 払える移動が無いときは「Stay」で空の経路を送る（Q-38）。手札を心光に変えれば移動できるときは、題でそのことを示す（016 A-12）。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import {
  after, afterDiscard, boardFromArgs, canMoveAfterConversion, keepReachableRoute, lightCostOf, lockTotal, payableCards, pruneSelection, reachableRooms, routeExtras, solveMovePayment, toInput, withoutDiscarded,
} from './move-plan.js';
import { cumulativeOf, lightLimit, sortButtons } from './action-bar-model.js';
import { FreeActionsUi } from './FreeActionsUi.js';
import { CLASS_UNDO, clearRooms, paintRooms } from '../cards/selection.js';
import { int } from '../ui/dom.js';
import { iconHtmlOf, setTitleHtml } from '../ui/status-title.js';
import { addButton } from '../ui/buttons.js';
import { Tips } from '../ui/Tips.js';
import { cardLabel, neededText, cannotPayText, quantityTokenPick, statusText } from './payment-ui.js';
import { runGuarded, showRenderError } from './render-guard.js';

/**
 * @typedef {object} MoveDeps
 * @property {import('../board/PlayerAreas.js').PlayerAreas | null} playerAreas
 * @property {import('../board/CommonArea.js').CommonArea | null} common 共通の場（獲得できる目標。フリーアクション）
 * @property {import('../board/Board.js').BoardRefs | null} refs
 * @property {number | null} me 自分のプレイヤー ID（観戦なら null）
 * @property {import('../ui/texts.js').CardTexts | null} texts カード名（余りの表示用）
 */

/** @returns {{ tableau: number[], hand: number[], light: number, token: number }} */
function emptySelection() {
  return { tableau: [], hand: [], light: 0, token: 0 };
}

export class MoveState {
  /**
   * @param {Bga} bga
   * @param {() => MoveDeps} getDeps setup のあとで作られる盤面への参照
   */
  constructor(bga, getDeps) {
    this.bga = bga;
    this.getDeps = getDeps;
    /** @type {import('./move-plan.js').MoveBoard | null} */
    this.board = null;
    /** @type {number[]} 入る部屋の位置を順に */
    this.route = [];
    this.selection = emptySelection();
    /** @type {import('./move-plan.js').MoveSolution | null} */
    this.solution = null;
    this.active = false;
    /** @type {unknown} 状態に入ったときの args（回復のための再入場に使う） */
    this.args = null;
    /** @type {Array<[HTMLElement, () => void]>} */
    this.listeners = [];
    /** @type {number | null} ターンプレイヤー（args の turnPlayer。フリーアクションを出すか決める） */
    this.turnPlayerId = null;
    /** フリーアクションを送ったあとか（サーバーが状態に入り直したとき、経路を戻すための印） */
    this.freeSent = false;
    /** @type {{ position: number, route: number[], selection: ReturnType<typeof emptySelection> } | null} 入り直しのために取っておいた計画 */
    this.keep = null;
    /** @type {Array<{ label: string, onClick: () => void, params: Record<string, any> }> | null} 画面を作っている間のボタン（青 → 白 → 赤に並べ直す） */
    this.queue = null;
    // フリーアクション（手札を捨てて心光を得る・目標の獲得）。ActionState と同じ部品（006 §6.2）
    this.free = new FreeActionsUi({
      bga,
      getDeps,
      turnPlayer: () => this.turnPlayerId ?? -1,
      button: (label, onClick, params = {}) => this.button(label, onClick, params),
      send: (action, args = {}) => {
        this.freeSent = true;
        return Promise.resolve(this.bga.actions.performAction(action, args)).then(() => true, () => false);
      },
      render: () => this.render(),
      onDiscarded: (ids, gain) => this.applyDiscard(ids, gain),
    });
  }

  /**
   * ステータスバーのボタンを足す。`render` の間は一度ためて、青 → 白 → 赤に並べ直して出す（010 §2.2）。
   * @param {string} label
   * @param {() => void} onClick
   * @param {{ color?: 'primary' | 'secondary' | 'alert', disabled?: boolean, tooltip?: string, ariaLabel?: string }} [params]
   */
  button(label, onClick, params = {}) {
    if (this.queue === null) {
      addButton(this.bga, label, onClick, params);
    } else {
      this.queue.push({ label, onClick, params });
    }
  }

  /** ためたボタンを、青 → 白 → 赤の順に出す */
  flushButtons() {
    const queue = this.queue ?? [];
    this.queue = null;
    for (const { label, onClick, params } of sortButtons(queue)) {
      addButton(this.bga, label, onClick, params);
    }
  }

  /**
   * 手札を捨てて心光を得たあと、計画の盤面と選択を合わせる（サーバーが状態に入り直さなくても合うように）。
   * @param {number[]} ids
   * @param {number} gain
   */
  applyDiscard(ids, gain) {
    if (this.board !== null) {
      this.board = afterDiscard(this.board, ids, gain);
    }
    this.selection = withoutDiscarded(this.selection, ids);
  }

  /** フリーアクションのあと入り直すときのために、経路と選択を取っておく */
  snapshot() {
    this.keep = this.freeSent && this.board !== null
      ? { position: this.board.position, route: this.route, selection: this.selection }
      : null;
  }

  /**
   * @param {unknown} args
   * @param {boolean} isCurrentPlayerActive
   */
  onEnteringState(args, isCurrentPlayerActive) {
    Tips.dismiss();
    this.args = args;
    if (this.active) {
      this.snapshot();
    }
    const keep = this.keep;
    this.keep = null;
    this.freeSent = false;
    this.free.reset();
    this.route = [];
    this.selection = emptySelection();
    this.solution = null;
    this.active = isCurrentPlayerActive;
    this.turnPlayerId = int((/** @type {any} */ (args))?.turnPlayer);
    if (!isCurrentPlayerActive) {
      return;
    }
    this.board = boardFromArgs(args);
    // フリーアクションのあとの入り直しなら、同じ位置の経路と、まだ持っている手札・自己構成済みの選択を戻す
    if (keep !== null && keep.position === this.board.position) {
      const board = this.board;
      this.route = keepReachableRoute(board, keep.route);
      this.selection = {
        ...keep.selection,
        tableau: keep.selection.tableau.filter((id) => board.tableau.has(id)),
        hand: keep.selection.hand.filter((id) => board.hand.has(id)),
      };
    }
    this.render();
  }

  /**
   * @param {unknown} _args
   * @param {boolean} _isCurrentPlayerActive
   */
  onLeavingState(_args, _isCurrentPlayerActive) {
    Tips.dismiss();
    this.snapshot();
    this.active = false;
    this.free.setClaimListener(false);
    this.free.reset();
    this.clearMarks();
    this.getDeps().playerAreas?.clearSelection();
    this.route = [];
    this.selection = emptySelection();
    this.solution = null;
    this.board = null;
  }

  /** 部屋の印とクリックを外し、経路の印も消す */
  clearMarks() {
    for (const [element, handler] of this.listeners) {
      element.removeEventListener('click', handler);
    }
    this.listeners = [];
    const rooms = this.getDeps().refs?.rooms;
    if (rooms !== undefined) {
      clearRooms(rooms);
    }
  }

  /** 経路・選択の今の形に合わせて、画面（部屋・カード・ボタン・タイトル）を作り直す。本体の `renderAll` は例外から保護される（013 §3.10） */
  render() {
    runGuarded(() => this.renderAll(), () => this.recoverFromRenderError());
  }

  /** 描画の途中の例外のあと: 状態を保ったまま理由と [Reload the screen] を出す */
  recoverFromRenderError() {
    showRenderError(this.bga, () => {
      this.queue = null;
      this.bga.statusBar.removeActionButtons();
      this.clearMarks();
      this.getDeps().playerAreas?.clearSelection();
    }, () => this.onEnteringState(this.args, this.active), addButton);
  }

  renderAll() {
    const board = this.board;
    if (!this.active || board === null) {
      return;
    }
    const deps = this.getDeps();
    const { playerAreas, refs, me } = deps;
    this.clearMarks();
    playerAreas?.clearSelection();
    const bar = this.bga.statusBar;
    bar.removeActionButtons();
    this.queue = [];

    // 手札を捨てて心光を得る画面: 部屋と支払いの選択は外し、経路は保つ（Cancel で計画に戻る）
    if (this.free.discardMode) {
      this.free.drawDiscard();
      this.flushButtons();
      return;
    }

    const route = this.route;
    this.solution = route.length === 0 ? null : solveMovePayment(board, route, this.selection);
    const solution = this.solution;

    // 部屋の印: 入れる部屋は ir-can、経路の部屋は ir-picked と順番の札、入れない部屋は ir-off（理由つき）。ミープルは暗くしない（CSS）
    const reachable = reachableRooms(board, route);
    if (refs !== null) {
      paintRooms(refs.rooms, { can: reachable, route, why: (pos) => this.whyBlocked(board, route, pos) });
    }
    // 経路の最後の部屋を押すと 1 つ戻す（その部屋へ入り直せるときは、入る操作を優先する）
    const last = route.length > 0 ? route[route.length - 1] : null;
    const lastElement = last === null ? undefined : refs?.rooms.get(last);
    if (last !== null && lastElement !== undefined && !reachable.includes(last)) {
      lastElement.classList.add(CLASS_UNDO);
      const undo = () => this.undoRoom();
      lastElement.addEventListener('click', undo);
      this.listeners.push([lastElement, undo]);
    }
    for (const pos of reachable) {
      const element = refs?.rooms.get(pos);
      if (element === undefined) {
        continue;
      }
      const handler = () => {
        this.route = [...this.route, pos];
        this.render();
      };
      element.addEventListener('click', handler);
      this.listeners.push([element, handler]);
    }

    if (route.length === 0) {
      bar.setTitle(board.canMove ? _('${you} must choose the next room') : this.cannotMoveTitle(board));
    } else if (solution !== null) {
      // 経路は盤面の順番の札で見えるので文に出さない（011 §3.4）。鍵はアイコン（HTML）
      setTitleHtml(this.bga, '${status}', {
        status: statusText({
          paid: solution.paid,
          total: solution.total,
          needed: neededText(solution.needed),
          unused: this.unusedText(solution),
          iconHtml: iconHtmlOf(this.bga),
        }),
      });
      this.drawResources(board, playerAreas, me);
    }

    // 青 → 白 → 赤の順（Confirm move / Stay を先頭、Undo last room は赤で右端。010 §2.3）。Reset はなく、選んだ資源は個別に押して外す
    if (solution?.complete === true) {
      this.button(_('Confirm move'), () => this.confirm());
    } else if (route.length > 0) {
      this.button(_('Confirm move'), () => {}, { disabled: true, tooltip: _('Select enough resources to pay for every lock') });
    }
    if (route.length === 0 && !board.canMove) {
      this.button(_('Stay'), () => this.confirm());
    }
    if (route.length > 0) {
      this.button(_('Undo last room'), () => this.undoRoom(), { color: 'alert', tooltip: _('You can also click the last room of the route') });
    }
    this.free.add();
    this.flushButtons();
  }

  /**
   * 今は移動できないときの題。手札を心光に変えれば移動できるなら、そう伝える（016 A-12。Stay は残す）。
   * @param {import('./move-plan.js').MoveBoard} board
   * @returns {string}
   */
  cannotMoveTitle(board) {
    return canMoveAfterConversion(board)
      ? _('${you} may discard cards for Psychic Light to move, or stay')
      : _('${you} cannot afford to move');
  }

  /**
   * 入れない部屋を押したときの理由（`data-ir-why`。011 §5.7）。次の部屋（レベル 2 の次はそのスキップ先）なら払えない、それ以外は順番どおりにしか進めない。
   * @param {import('./move-plan.js').MoveBoard} board
   * @param {number[]} route
   * @param {number} pos
   * @returns {string | undefined} 経路に入っている部屋には付けない
   */
  whyBlocked(board, route, pos) {
    if (route.includes(pos)) {
      return undefined;
    }
    if (route.length >= board.maxRooms) {
      return _('You cannot enter any more rooms this turn');
    }
    const from = route.length === 0 ? board.position : route[route.length - 1];
    const next = after(from);
    const candidates = board.rooms.get(next)?.level === 2 ? [next, after(next)] : [next];
    return candidates.includes(pos)
      ? _('You cannot pay for the lock of this room')
      : _('You can only enter the next room (or the one after a level 2 room)');
  }

  /** 経路の最後の部屋を 1 つ戻す。短くなった経路で使われなくなった選択（万能移動鍵・心光・カード）は外す（015 §8.2） */
  undoRoom() {
    this.route = this.route.slice(0, -1);
    if (this.board !== null) {
      this.selection = pruneSelection(this.board, this.route, this.selection);
    }
    this.render();
  }

  /**
   * 使われなかった選択の文言。
   * @param {import('./move-plan.js').MoveSolution} solution
   * @returns {string}
   */
  unusedText(solution) {
    const deps = this.getDeps();
    const u = solution.unused;
    const parts = [
      ...u.tableau.map((id) => cardLabel(deps, 'TABLEAU', id)),
      ...u.hand.map((id) => cardLabel(deps, 'HAND', id)),
    ];
    if (u.light > 0) {
      parts.push(`${_('Psychic Light')} × ${u.light}`);
    }
    if (u.token > 0) {
      parts.push(`${_('Omni-Move Key')} × ${u.token}`);
    }
    return parts.join(', ');
  }

  /**
   * 払う資源をまとめて選ぶ: カードはクリックで選択のオン・オフ、心光・トークンは数量のボタン。
   * @param {import('./move-plan.js').MoveBoard} board
   * @param {import('../board/PlayerAreas.js').PlayerAreas | null} playerAreas
   * @param {number | null} me
   */
  drawResources(board, playerAreas, me) {
    // 経路の錠前を払えないカードは、選べるものに入れない（ir-off と理由。016 B-10）
    const { tableau, hand } = payableCards(board, this.route, this.selection);
    if (board.tableau.size > 0 && me !== null) {
      playerAreas?.selectComposed(me, {
        ids: tableau,
        why: cannotPayText(),
        mode: 'multiple',
        selected: this.selection.tableau,
        onChange: (ids) => {
          this.selection = { ...this.selection, tableau: ids.map(Number) };
          this.render();
        },
      });
    }
    if (board.hand.size > 0) {
      playerAreas?.selectHand({
        ids: hand,
        why: cannotPayText(),
        mode: 'multiple',
        selected: this.selection.hand,
        onChange: (ids) => {
          this.selection = { ...this.selection, hand: ids.map(Number) };
          this.render();
        },
      });
    }
    const total = lockTotal(board, this.route);
    const extras = routeExtras(board, this.route);
    /**
     * @param {'light' | 'token'} kind
     * @param {number} max
     * @param {(uses: number) => number} [cumulative]
     */
    const quantity = (kind, max, cumulative) => quantityTokenPick({
      kind: kind === 'light' ? 'light' : 'wildUp',
      count: this.selection[kind],
      max,
      cumulative,
      onChange: (count) => {
        this.selection = { ...this.selection, [kind]: count };
        this.render();
      },
    });
    const lightHeld = board.light + extras.light;
    const tokenHeld = board.wildUp + extras.token;
    const costOf = cumulativeOf((n) => lightCostOf(board, n));
    // 心光・万能移動鍵は、領域のトークンを押して数量を選ぶ（010 §2.4）。持っていないものは出さない
    /** @type {Partial<Record<'light' | 'wildUp', import('../board/PlayerAreas.js').TokenPick>>} */
    const picks = {};
    if (lightHeld > 0) {
      picks.light = quantity('light', lightLimit(costOf, lightHeld, total), costOf);
    }
    if (tokenHeld > 0) {
      picks.wildUp = quantity('token', Math.min(total, tokenHeld));
    }
    playerAreas?.pickTokens(picks);
  }

  /** 経路と支払いを 1 回で送る（JsonParam には JSON 文字列で渡す。姉妹 PE と同じ）。払える移動が無いときは空の経路（Q-38） */
  confirm() {
    if (this.board === null) {
      return;
    }
    const steps = this.solution?.complete === true ? this.solution.steps : [];
    // 移動を送ったら、離脱のときに計画を取っておかない（フリーアクションのあとの入り直し用の印を戻す）
    this.freeSent = false;
    this.bga.actions.performAction('actMove', { plan: JSON.stringify(toInput(steps)) });
  }
}
