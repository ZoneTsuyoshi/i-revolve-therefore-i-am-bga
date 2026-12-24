/**
 * ターン中の単純な操作 UI（U-10）: 60 自己構成フェイズ、51 床アクションの選択、72 手札上限、81 ターン終了時の窓（仕様書 009 §4、006 §5.3・§5.5・§5.6・§8）。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { int } from '../ui/dom.js';
import { ActionState } from './ActionState.js';
import { list, obj, privateOf } from './args.js';
import { showTokenUseButton } from './action-bar-model.js';
import { claimableObjectives, discardExcessReady, floorChoices, floorOptionKey } from './choice-model.js';
import { cardNameHtml, escapeHtml } from '../ui/log-format.js';
import { setTitleHtml } from '../ui/status-title.js';

/**
 * 60: 自己構成フェイズの窓。自己構成（フェイズに 1 回）・自己構成トークン・精神分析トークンを任意の順に使い、「End Construction phase」で終える。
 * 使えないものは無効にする（args の可否どおり。空撃ち不可）。トークンが 0 個の使用ボタンは出さず、領域のトークンを押しても使える。フリーアクションも出る。
 */
export class ConstructState extends ActionState {
  draw() {
    const a = obj(this.args);
    // 行えるかは手札から分かるので、本人にだけ届く `_private` にある
    const can = privateOf(a);
    const composeTokens = int(a.composeTokens);
    const analysisTokens = int(a.analysisTokens);
    this.bga.statusBar.setTitle(_('${you} may construct or psychoanalyze'));
    this.button(_('Construct a card'), () => this.send('actStartCompose'), {
      disabled: a.phaseComposeUsed === true || can.canPhaseCompose !== true,
      tooltip: phaseComposeReason(a.phaseComposeUsed === true, can.canPhaseCompose === true),
    });
    // トークンが 0 個なら使用ボタンを出さない（010 §2.3）。1 個以上で使えないときは灰。領域のトークンを押しても同じ操作になる（§2.4）
    const composeReason = composeTokens < 1 ? _('You have no Construction token') : _('There is no card you can construct');
    const analysisReason = analysisTokens < 1 ? _('You have no Psychoanalysis token') : _('You cannot pay for any Psychoanalysis now');
    const canCompose = can.canComposeToken === true;
    const canAnalysis = can.canAnalysisToken === true;
    if (showTokenUseButton(composeTokens)) {
      this.button(_('Construction token (${count})').replace('${count}', String(composeTokens)), () => this.send('actUseComposeToken'), {
        color: 'secondary',
        disabled: !canCompose,
        tooltip: canCompose ? undefined : composeReason,
      });
    }
    if (showTokenUseButton(analysisTokens)) {
      this.button(_('Psychoanalysis token (${count})').replace('${count}', String(analysisTokens)), () => this.send('actUseAnalysisToken'), {
        color: 'secondary',
        disabled: !canAnalysis,
        tooltip: canAnalysis ? undefined : analysisReason,
      });
    }
    this.getDeps().playerAreas?.pickTokens({
      compose: {
        canAdd: canCompose, count: 0, plus: false, onAdd: () => this.send('actUseComposeToken'),
        tooltip: canCompose ? _('Use a Construction token') : composeReason,
      },
      analysis: {
        canAdd: canAnalysis, count: 0, plus: false, onAdd: () => this.send('actUseAnalysisToken'),
        tooltip: canAnalysis ? _('Use a Psychoanalysis token') : analysisReason,
      },
    });
    this.button(_('End Construction phase'), () => this.send('actEndConstruct'), { color: 'alert' });
  }
}

/**
 * 「Construct a card」が灰色の理由（行えるなら undefined）。
 * @param {boolean} used フェイズの自己構成を使用済み
 * @param {boolean} possible いま行える
 * @returns {string | undefined}
 */
function phaseComposeReason(used, possible) {
  if (used) {
    return _('You already constructed in the Construction phase');
  }
  return possible ? undefined : _('There is no card you can construct');
}

/**
 * 分岐のある床カード（「/」の左右）の、分岐ごとの床アクションの英語文。`_()` の抽出のため文字列はここに書く。
 * @param {string} floorId
 * @returns {string[]}
 */
function branchTexts(floorId) {
  switch (floorId) {
    case 'F09': return [_('Take 2 open cards {open}'), _('Gain 2 Psychic Light {light}')];
    case 'F12': return [_('Take a Construction action with energy {energy} -1'), _('Draw 2 Memory cards {draw}')];
    default: return [];
  }
}

/**
 * 床アクションの代替（想起効果）の短いボタンの文。全文はツールチップ（`texts.recall`）。
 * @param {string} key 想起効果の識別子
 * @returns {string}
 */
function alternativeLabel(key) {
  switch (key) {
    case 'ALT_COMPOSE_DISCOUNT_1': return _('Construction instead (energy -1)');
    case 'ALT_ANALYSIS': return _('Psychoanalysis instead');
    case 'ALT_ANALYSIS_DISCOUNT_1': return _('Psychoanalysis instead (cost -1)');
    default: return _('Construction instead');
  }
}

/**
 * 51: 床アクションか代替かの選択（「/」の分岐を含む）。部屋名はタイトルに、選択肢は短いボタンに出す。行えない選択肢は灰（016 B-3）。
 */
export class FloorChooseState extends ActionState {
  draw() {
    const a = obj(this.args);
    const floorId = typeof a.floor === 'string' ? a.floor : '';
    const texts = this.getDeps().texts;
    const room = typeof a.roomName === 'string' ? a.roomName : '';
    setTitleHtml(this.bga, _('${card}: ${you} must choose a floor action'), { card: cardNameHtml(floorId, texts, room) });
    const options = list(a.options).map((raw) => /** @type {any} */ (obj(raw)));
    // 行えるかは手札から分かるので、本人にだけ届く `_private` にある
    for (const option of floorChoices(floorId, options, obj(privateOf(a).possible))) {
      const key = floorOptionKey(option);
      let label;
      /** @type {string | undefined} */
      let tooltip;
      if (key.type === 'recall') {
        label = alternativeLabel(key.key);
        tooltip = this.textHtml(texts?.recall[key.key] ?? '') || undefined;
      } else {
        const branch = key.type === 'branch' ? branchTexts(floorId)[key.branch] : undefined;
        const text = this.textHtml(branch ?? texts?.cards[floorId]?.action ?? '') || escapeHtml(String(option.kind));
        label = `<span class="ir-btn-text">${text}</span>`;
      }
      if (option.reason === 'construct') {
        tooltip = _('You cannot construct now');
      } else if (option.reason === 'analyze') {
        tooltip = _('You cannot pay for any Psychoanalysis now');
      }
      this.button(label, () => this.send('actChooseFloorAction', { kind: option.kind }), {
        color: key.type === 'recall' ? 'secondary' : 'primary',
        disabled: option.disabled,
        tooltip,
      });
    }
  }
}

/**
 * 72: 手札が上限（8 枚）を超えたら、超過分ちょうどを選んで捨てる。フリーアクション（心光への変換）で超過が解消したら、サーバーが自動で先へ進める。
 */
export class HandLimitState extends ActionState {
  constructor(/** @type {Bga} */ bga, /** @type {() => import('./ActionState.js').ActionDeps} */ getDeps) {
    super(bga, getDeps);
    /** @type {number[]} */
    this.selected = [];
  }

  begin() {
    this.selected = [];
  }

  end() {
    this.selected = [];
  }

  /**
   * フリーアクションで捨てた手札を、選択から外す（016 B-6）。
   * @param {number[]} ids
   */
  onDiscardedForLight(ids) {
    this.selected = this.selected.filter((id) => !ids.includes(id));
  }

  /** 今の超過枚数。手札の枚数は画面から数え（フリーアクションで減る）、分からなければ args の値 */
  excess() {
    const a = obj(this.args);
    const hand = this.getDeps().playerAreas?.handData;
    const limit = int(a.limit) || 8;
    return hand === undefined || hand.size === 0 ? int(a.excess) : Math.max(0, hand.size - limit);
  }

  draw() {
    const excess = this.excess();
    this.bga.statusBar.setTitle(_('${you} must discard down to the hand limit (cards to discard: ${count})'), { count: excess });
    this.pickHand({
      ids: this.getDeps().playerAreas?.handData.keys() ?? [],
      mode: 'multiple',
      selected: this.selected,
      onChange: (selected) => {
        this.selected = selected;
        this.render();
      },
    });
    this.button(_('Discard selected cards'), () => this.send('actDiscardExcess', { cardIds: this.selected }), {
      disabled: !discardExcessReady(excess, this.selected),
      tooltip: _('Choose exactly the excess cards'),
    });
  }
}

/**
 * 81: ターン終了時の窓。ターン終了時に条件を満たす目標（O004）を獲得するか、何もせずに終える。目標の獲得と心光への変換はフリーアクションとして出る。
 */
export class TurnEndState extends ActionState {
  draw() {
    const claimable = claimableObjectives(this.getDeps().common?.objectiveStatus ?? new Map()).length > 0;
    this.bga.statusBar.setTitle(claimable ? _('${you} may claim a Goal card before the turn ends') : _('${you} may end the turn'));
    this.button(_('End turn'), () => this.send('actEndTurn'), { color: 'alert' });
  }
}
