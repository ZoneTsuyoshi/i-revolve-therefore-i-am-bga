/**
 * 状態 62 `Analysis`: 精神分析の操作 UI（仕様書 009 §4、006 §5.4、001 §10）。規則は analysis-plan.js の純粋関数に任せ、
 * ここは自己構成済みカード・手札・ステータスバーのボタンをつなぐだけ。
 *
 * 流れ: 進む先を選ぶ（払えない先は無効。1 つなら自動）→ 払うものをまとめて選ぶ
 * （縦向きの自己構成済みカード・手札はクリックで選択のオン・オフ、心光はトークンを押して数量）。
 * 軽減で取り除く鍵と各コストへの割り当ては自動（`solveAnalysisPayment`）で、ステータスバーに充足・不足・余りが出る。
 * 今は払えなくても手札を心光に変えれば払えるときは、題でそのことを示す（変換のボタンは手札のレール。016 A-12）。
 * 全部払えたら「Confirm」で `actAnalyze`。「Change destination」で進む先を選び直し、「Cancel」（赤・右端）で戻る。Reset はない（010 §2.3）。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { ActionState } from './ActionState.js';
import { analysisAfterDiscard, analysisFromArgs, canPay, canPayAfterConversion, destinationOf, lightCost, payableCards, solveAnalysisPayment, toPayment } from './analysis-plan.js';
import { lightLimit } from './action-bar-model.js';
import { cardLabel, destinationLabel, neededText, cannotPayText, quantityTokenPick, spiritName, statusText } from './payment-ui.js';
import { iconHtmlOf, setTitleHtml, textToHtml } from '../ui/status-title.js';

/** @returns {{ tableau: number[], hand: number[], light: number }} */
function emptySelection() {
  return { tableau: [], hand: [], light: 0 };
}

export class AnalysisState extends ActionState {
  /**
   * @param {Bga} bga
   * @param {() => import('./ActionState.js').ActionDeps} getDeps
   */
  constructor(bga, getDeps) {
    super(bga, getDeps);
    /** @type {import('./analysis-plan.js').AnalysisBoard | null} */
    this.board = null;
    /** @type {string | null} 進む先（精神カード） */
    this.destination = null;
    this.selection = emptySelection();
  }

  /** @param {unknown} args */
  begin(args) {
    this.board = analysisFromArgs(args);
    this.destination = null;
    this.selection = emptySelection();
  }

  /**
   * @param {number[]} ids
   * @param {number} gain
   */
  onDiscardedForLight(ids, gain) {
    if (this.board === null) {
      return;
    }
    this.board = analysisAfterDiscard(this.board, ids, gain);
    this.selection = { ...this.selection, hand: this.selection.hand.filter((id) => !ids.includes(id)) };
  }

  /**
   * 行き先の名前（画面の左右）。
   * @param {string} id
   * @returns {string}
   */
  destinationName(id) {
    const shown = [...(this.getDeps().common?.spiritStocks.keys() ?? [])];
    return spiritName(id, shown.length > 0 ? shown : (this.board?.destinations.map((d) => d.id) ?? []));
  }

  end() {
    this.board = null;
    this.destination = null;
    this.selection = emptySelection();
  }

  draw() {
    const board = this.board;
    if (board === null) {
      return;
    }
    if (this.destination === null && board.destinations.length === 1 && canPay(board, board.destinations[0])) {
      this.destination = board.destinations[0].id;
    }
    const bar = this.bga.statusBar;
    if (!board.canAnalyze || board.destinations.length === 0) {
      bar.setTitle(this.cannotPayTitle(board));
      // 何の鍵が足りないかを見せる（押せないボタン。016 B-15）
      this.drawDestinations(board);
    } else if (destinationOf(board, this.destination) === undefined) {
      bar.setTitle(_('${you} may choose a Mind Track card to advance to'));
      this.drawDestinations(board);
    } else {
      this.drawPayment(board);
    }
    // 元に戻る行動は赤の Cancel、行わないと失う行動は白の Skip（016 B-4）
    if (board.cancelReturns) {
      this.button(_('Cancel'), () => this.send('actCancel'), { color: 'alert' });
    } else {
      this.button(_('Skip'), () => this.send('actCancel'), { color: 'secondary', tooltip: _('Do not psychoanalyze. This action is lost') });
    }
  }

  /**
   * 今は払えないときの題。手札を心光に変えれば払えるなら、そう伝える（016 A-12）。
   * @param {import('./analysis-plan.js').AnalysisBoard} board
   * @returns {string}
   */
  cannotPayTitle(board) {
    if (!canPayAfterConversion(board)) {
      return _('${you} cannot pay for any psychoanalysis now');
    }
    return board.cancelReturns
      ? _('${you} may discard cards for Psychic Light to pay, or cancel')
      : _('${you} may discard cards for Psychic Light to pay, or skip');
  }

  /**
   * 進む先のボタン（払えない先は無効）。
   * @param {import('./analysis-plan.js').AnalysisBoard} board
   */
  drawDestinations(board) {
    /** @param {string} id */
    const choose = (id) => {
      this.destination = id;
      this.selection = emptySelection();
      this.render();
    };
    this.pickSpirits(board.destinations.filter((destination) => canPay(board, destination)).map((destination) => destination.id), null, (id) => {
      if (id !== null) {
        choose(id);
      }
    });
    const iconHtml = iconHtmlOf(this.bga);
    for (const destination of board.destinations) {
      const { label, plain } = destinationLabel({ name: this.destinationName(destination.id), cost: destination.cost, reduction: board.reduction, iconHtml });
      const payable = canPay(board, destination);
      // 鍵はアイコンで出す。名前は読み上げとツールチップに残す（016 B-12）
      this.button(label, () => choose(destination.id), {
        disabled: !payable, ariaLabel: plain, tooltip: payable ? plain : `${plain}. ${this.cannotPayReason(board, destination)}`,
      });
    }
  }

  /**
   * 今は払えない進み先の理由。手札を心光に変えれば払えるなら、そう伝える（016 A-12）。
   * @param {import('./analysis-plan.js').AnalysisBoard} board
   * @param {import('./analysis-plan.js').Destination} destination
   * @returns {string}
   */
  cannotPayReason(board, destination) {
    return canPayAfterConversion(board, [destination]) ? _('Discard cards for Psychic Light to pay for this') : _('You cannot pay for this');
  }

  /**
   * 払うものをまとめて選び、自動の割り当てを見せる。
   * @param {import('./analysis-plan.js').AnalysisBoard} board
   */
  drawPayment(board) {
    const { playerAreas, me } = this.getDeps();
    const sel = this.selection;
    const solution = solveAnalysisPayment(board, this.destination, sel);
    /** @type {string[]} */
    const unused = [
      ...solution.unused.tableau.map((id) => cardLabel(this.getDeps(), 'TABLEAU', id)),
      ...solution.unused.hand.map((id) => cardLabel(this.getDeps(), 'HAND', id)),
    ];
    if (solution.unused.light > 0) {
      unused.push(`${_('Psychic Light')} × ${solution.unused.light}`);
    }
    const iconHtml = iconHtmlOf(this.bga);
    let status = statusText({ paid: solution.paid, total: solution.total, needed: neededText(solution.needed), unused: unused.join(', '), keys: true, iconHtml });
    const removed = neededText(Object.fromEntries(Object.entries(solution.state.removed).filter(([, n]) => n > 0)));
    if (removed !== '') {
      status = `${_('Removed by the reduction: ${keys}').replace('${keys}', textToHtml(removed, iconHtml))}. ${status}`;
    }
    setTitleHtml(this.bga, _('Psychoanalyze to ${destination}: ${status}'), { destination: this.destinationName(this.destination ?? ''), status });

    // 進み先のコストを払えないカードは、選べるものに入れない（ir-off と理由。016 B-10）
    const { tableau, hand } = payableCards(board, this.destination, sel);
    if (me !== null && board.tableau.size > 0) {
      playerAreas?.selectComposed(me, {
        ids: tableau,
        why: cannotPayText(),
        mode: 'multiple',
        selected: sel.tableau,
        onChange: (ids) => {
          this.selection = { ...sel, tableau: ids.map(Number) };
          this.render();
        },
      });
    }
    if (board.hand.size > 0) {
      playerAreas?.selectHand({
        ids: hand,
        why: cannotPayText(),
        mode: 'multiple',
        selected: sel.hand,
        onChange: (ids) => {
          this.selection = { ...sel, hand: ids.map(Number) };
          this.render();
        },
      });
    }
    if (board.maxLightUses > 0 && board.light > 0) {
      playerAreas?.pickTokens({
        light: quantityTokenPick({
          kind: 'light',
          count: sel.light,
          max: lightLimit((uses) => lightCost(board, uses), board.light, board.maxLightUses),
          cumulative: (uses) => lightCost(board, uses),
          onChange: (light) => {
            this.selection = { ...sel, light };
            this.render();
          },
        }),
      });
    }
    // 行き先の精神カードは選択中の枠で示す（押すと選び直し。行き先が 1 つなら選び直せない）
    if (this.destination !== null) {
      this.pickSpirits([this.destination], this.destination, () => {
        if (board.destinations.length > 1) {
          this.destination = null;
          this.selection = emptySelection();
        }
        this.render();
      });
    }
    if (board.destinations.length > 1) {
      this.button(_('Change destination'), () => {
        this.destination = null;
        this.selection = emptySelection();
        this.render();
      }, { color: 'secondary' });
    }
    this.button(_('Confirm'), () => {
      this.send('actAnalyze', { destination: this.destination, payment: JSON.stringify(toPayment(solution.state)) });
    }, { disabled: !solution.complete, tooltip: solution.complete ? undefined : _('Select enough resources to pay') });
  }
}
