/**
 * 状態 71 `EffectChoice`: 効果の選択の操作 UI（仕様書 009 §4、006 §7.4、008 §6.4）。選択の種類（`choiceKind`）ごとに、
 * 手札・場札・自己構成済みカード・回廊の部屋・ステータスバーのボタンのどれで答えるかを切り替える。回答は `actResolveChoice` の
 * `payload`（JSON 文字列。形は choice-model.js の `answer`）。スキップできる種類には「Skip」を出す（`actSkipChoice`）。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */
import { ActionState } from './ActionState.js';
import { list, obj } from './args.js';
import { runGuarded } from './render-guard.js';
import { chipFormula, formulaChipHtml } from '../ui/effect-chip.js';
import { cardNameHtml, escapeHtml } from '../ui/log-format.js';
import { setTitleHtml } from '../ui/status-title.js';
import { spiritName } from './payment-ui.js';
import {
  KIND, answer, choiceFromArgs, entrepreneurHand, entrepreneurRooms, firstRooms, pairHand, pairTableau, pickCount, pickReady,
  plainText, secondRooms, swapHandFieldReady, toIds,
} from './choice-model.js';

export class ChoiceState extends ActionState {
  /**
   * @param {Bga} bga
   * @param {() => import('./ActionState.js').ActionDeps} getDeps
   */
  constructor(bga, getDeps) {
    super(bga, getDeps);
    /** @type {import('./choice-model.js').Choice | null} */
    this.choice = null;
    /** @type {number[]} 手札の選択 */
    this.hand = [];
    /** @type {number[]} 場札の選択 */
    this.field = [];
    /** @type {number | null} 自己構成済みカードの選択（SELECT_SWAP_SAME_COST） */
    this.tableau = null;
    /** @type {number[]} 部屋の選択 */
    this.rooms = [];
    /** @type {string | null} 強化自我の選択 */
    this.ego = null;
  }

  /** 選択中の値を捨てる */
  reset() {
    this.hand = [];
    this.field = [];
    this.tableau = null;
    this.rooms = [];
    this.ego = null;
  }

  /** @param {unknown} args */
  begin(args) {
    this.choice = choiceFromArgs(args);
    this.reset();
    if (this.choice.kind === KIND.PICK_ENHANCED_EGO) {
      this.showCandidates(this.choice.egoCandidates, null, (key) => {
        this.ego = key;
        this.render();
      }, _('Choose an Enhanced Ego'));
    }
  }

  end() {
    this.choice = null;
    this.reset();
  }

  /**
   * 待っている人（観戦者も）には、誰が何の効果を選んでいるかを出す（016 B-8）。出すのは公開の args だけ。
   * @param {unknown} args
   * @param {boolean} isCurrentPlayerActive
   */
  onEnteringState(args, isCurrentPlayerActive) {
    super.onEnteringState(args, isCurrentPlayerActive);
    if (!isCurrentPlayerActive) {
      runGuarded(() => this.drawWaiting(choiceFromArgs(args)), () => {});
    }
  }

  /** @param {import('./choice-model.js').Choice} choice */
  drawWaiting(choice) {
    if (choice.kind === KIND.ORDER_EFFECTS) {
      this.bga.statusBar.setTitle(_('${actplayer} is choosing the order of effects'));
      return;
    }
    if (choice.source === '') {
      return;
    }
    const again = isRecallAgain(choice);
    const template = again || choice.spec.startsWith('RC-')
      ? _('${actplayer} is resolving the recall effect of ${card}')
      : _('${actplayer} is resolving ${card}');
    setTitleHtml(this.bga, template, { card: this.cardWithFormula(choice, again) });
  }

  /**
   * ステータスバーに出す出典のカード名（`span.ir-log-card`。U-18 のツールチップが出る）。出典が無ければ一般の語。
   * @param {string} source
   * @returns {string}
   */
  cardHtml(source) {
    return source === '' ? escapeHtml(_('Effect')) : cardNameHtml(source, this.getDeps().texts, source);
  }

  /**
   * 出典のカード名の後ろに、効果の式の札を付ける（016 B-2）。
   * @param {import('./choice-model.js').Choice} choice
   * @param {boolean} recall 想起効果の 2 回目の確認（`spec` が無い）
   * @returns {string}
   */
  cardWithFormula(choice, recall) {
    const chip = this.formulaChip(choice.source, choice.spec, recall);
    return chip === '' ? this.cardHtml(choice.source) : `${this.cardHtml(choice.source)} ${chip}`;
  }

  /**
   * @param {string} source
   * @param {string} spec
   * @param {boolean} [recall]
   * @returns {string} 式の札の HTML（式が無ければ空）
   */
  formulaChip(source, spec, recall = false) {
    return formulaChipHtml(chipFormula({ source, spec, recall, catalog: this.getDeps().catalog }), (file) => this.bga.images.getImgUrl(file));
  }

  /**
   * フリーアクションで捨てた手札を、選択の途中のものから外す（016 B-6）。
   * @param {number[]} ids
   */
  onDiscardedForLight(ids) {
    this.hand = this.hand.filter((id) => !ids.includes(id));
    if (this.choice !== null) {
      this.choice = { ...this.choice, pairs: this.choice.pairs.filter(([, hand]) => !ids.includes(hand)) };
    }
  }

  /**
   * 回答を送る。
   * @param {Record<string, unknown>} payload
   */
  reply(payload) {
    this.send('actResolveChoice', { payload: JSON.stringify(payload) });
  }

  /**
   * 「Confirm」ボタン。
   * @param {boolean} ready
   * @param {() => Record<string, unknown>} payload
   */
  confirmButton(ready, payload) {
    this.button(_('Confirm'), () => this.reply(payload()), { disabled: !ready, tooltip: ready ? undefined : _('Make your choice first') });
  }

  /**
   * 出典のカード名（分かれば）。
   * @param {string} source
   * @returns {string}
   */
  sourceName(source) {
    return this.getDeps().texts?.cards[source]?.name ?? source;
  }

  /**
   * 出典のカード名を付けたタイトルを出す（016 B-1）。想起効果かどうかは `spec` が `RC-` で始まるか。
   * 翻訳のため、2 つの文は呼び出し側が `_()` のリテラルで渡す（どちらも `${card}` を含む）。
   * @param {string} recallTemplate 想起のときの文
   * @param {string} template 想起でないときの文
   * @param {Record<string, unknown>} [args]
   */
  title(recallTemplate, template, args = {}) {
    const choice = this.choice;
    if (choice !== null) {
      setTitleHtml(this.bga, choice.spec.startsWith('RC-') ? recallTemplate : template, { ...args, card: this.cardHtml(choice.source) });
    }
  }

  /**
   * 想起効果では起きない選択の、出典のカード名を付けたタイトル（016 B-1）。
   * @param {string} template `${card}` を含む文（`_()` 済み）
   */
  sourceTitle(template) {
    this.title(template, template);
  }

  /**
   * 手札を選ぶ（選択が変わったら hand に入れて作り直す）。
   * @param {number[]} ids 選べる手札
   * @param {'single' | 'multiple'} mode
   */
  chooseHand(ids, mode) {
    this.pickHand({
      ids,
      mode,
      selected: this.hand,
      onChange: (selected) => {
        this.hand = selected;
        this.render();
      },
    });
  }

  /**
   * 場札を選ぶ（選択が変わったら field に入れて作り直す）。
   * @param {number[]} ids 選べる場札
   */
  chooseField(ids) {
    this.pickOpen({
      ids,
      selected: this.field,
      onChange: (selected) => {
        this.field = selected;
        this.render();
      },
    });
  }

  draw() {
    const choice = this.choice;
    if (choice === null) {
      return;
    }
    const bar = this.bga.statusBar;
    const data = choice.data;
    const playerAreas = this.getDeps().playerAreas;
    const handIds = () => [...(playerAreas?.handData.keys() ?? [])];
    switch (choice.kind) {
      case KIND.PICK_FIELD_CARD: {
        const count = pickCount(choice).exact ?? 1;
        if (count === 1) {
          this.title(_('Recall ${card}: ${you} must take 1 open card'), _('${card}: ${you} must take 1 open card'));
        } else {
          this.title(_('Recall ${card}: ${you} must take open cards (count: ${count})'), _('${card}: ${you} must take open cards (count: ${count})'), { count });
        }
        this.chooseField(toIds(list(data.candidates)));
        this.confirmButton(pickReady(choice, this.field), () => answer.cards(this.field));
        break;
      }
      case KIND.PICK_DISCARD: {
        const count = pickCount(choice).exact ?? 1;
        if (count === 1) {
          this.title(_('Recall ${card}: ${you} must discard 1 Memory card'), _('${card}: ${you} must discard 1 Memory card'));
        } else {
          this.title(_('Recall ${card}: ${you} must discard Memory cards (count: ${count})'), _('${card}: ${you} must discard Memory cards (count: ${count})'), { count });
        }
        this.chooseHand(handIds(), 'multiple');
        this.confirmButton(pickReady(choice, this.hand), () => answer.cards(this.hand));
        break;
      }
      case KIND.SELECT_DISCARD_FOR_LIGHT:
        this.title(_('Recall ${card}: ${you} may discard cards for Psychic Light (gain ${light})'), _('${card}: ${you} may discard Memory cards to gain Psychic Light (gain ${light})'), { light: this.hand.length });
        this.chooseHand(handIds(), 'multiple');
        this.confirmButton(this.hand.length > 0, () => answer.cards(this.hand));
        break;
      case KIND.SELECT_SWAP_HAND_FIELD:
        this.title(_('Recall ${card}: ${you} may swap level 1 cards in your hand with open cards'), _('${card}: ${you} may swap level 1 cards in your hand with open cards (choose the same number of each)'));
        this.chooseHand(handIds().filter((id) => playerAreas?.handLevel(id) === 1), 'multiple');
        this.chooseField(toIds(list(data.field)));
        this.confirmButton(this.hand.length > 0 && swapHandFieldReady(this.hand, this.field), () => answer.swapHandField(this.hand, this.field));
        break;
      case KIND.SELECT_SWAP_SAME_COST:
        this.drawSwapSameCost(choice);
        break;
      case KIND.CONFIRM_USE:
        if (isRecallAgain(choice)) {
          setTitleHtml(this.bga, _('Recall ${card}: ${you} may use the recall effect again'), { card: this.cardWithFormula(choice, true) });
        } else if (typeof data.recall === 'string') {
          // M071: 自己構成したカードの想起効果。何が起きるかを式で見せる
          this.title('', _('${card}: ${you} may use the recall effect of ${recall}'), { recall: `${this.cardHtml(data.recall)} ${this.formulaChip(data.recall, '', true)}` });
        } else {
          setTitleHtml(this.bga, _('${you} may use the effect of ${card}'), { card: this.cardWithFormula(choice, false) });
        }
        this.button(_('Use'), () => this.reply(answer.use(true)));
        this.button(_('Do not use'), () => this.reply(answer.use(false)), { color: 'secondary' });
        break;
      case KIND.CONFIRM_MOVE:
        this.title(_('Recall ${card}: ${you} may move to the next room'), _('${card}: ${you} may move to the next room'));
        this.button(_('Move'), () => this.reply(answer.use(true)));
        this.button(_('Stay'), () => this.reply(answer.use(false)), { color: 'secondary' });
        break;
      case KIND.SWAP_ROOM_CARDS:
      case KIND.SWAP_ROOM_FLOORS:
        this.drawSwapRooms(choice);
        break;
      case KIND.WARP_ROOM:
        this.sourceTitle(_('${card}: ${you} may warp to any room'));
        this.pickRooms(toIds(list(data.rooms)), (pos) => {
          this.rooms = this.rooms[0] === pos ? [] : [pos];
          this.render();
        }, this.rooms);
        this.confirmButton(this.rooms.length === 1, () => answer.warp(this.rooms[0]));
        break;
      case KIND.ENTREPRENEUR_SWAP:
        this.drawEntrepreneur(choice);
        break;
      case KIND.PICK_ENHANCED_EGO:
        this.sourceTitle(_('${card}: ${you} must choose an Enhanced Ego card'));
        this.button(_('Confirm'), () => {
          if (this.ego !== null) {
            this.reply(answer.ego(this.ego));
          }
        }, { disabled: this.ego === null, tooltip: this.ego === null ? _('Choose a card first') : undefined });
        break;
      case KIND.PICK_SPIRIT_BRANCH:
        this.drawSpiritBranch(choice);
        break;
      case KIND.ORDER_EFFECTS:
        bar.setTitle(_('${you} must choose which effect to resolve first'));
        list(data.candidates).map(obj).forEach((candidate, index) => {
          const source = String(candidate.source ?? '');
          const card = this.getDeps().texts?.cards[source];
          const effect = card?.effect ?? card?.action ?? card?.bonus;
          const chip = this.formulaChip(source, String(candidate.spec ?? ''));
          const name = escapeHtml(this.sourceName(source));
          this.button(chip === '' ? name : `${name} ${chip}`, () => this.reply(answer.index(index)), {
            tooltip: effect === undefined ? undefined : plainText(effect),
          });
        });
        break;
      case null:
        this.drawBranch(choice);
        break;
      default:
        bar.setTitle(_('${you} must make a choice'));
        break;
    }
    if (choice.skippable && choice.kind !== KIND.CONFIRM_USE && choice.kind !== KIND.CONFIRM_MOVE) {
      this.button(_('Skip'), () => this.send('actSkipChoice'), { color: 'secondary' });
    }
  }

  /**
   * SELECT_SWAP_SAME_COST: 自己構成済みカードを選び、同じエネルギーの手札を選ぶ。
   * @param {import('./choice-model.js').Choice} choice
   */
  drawSwapSameCost(choice) {
    const { playerAreas, me } = this.getDeps();
    this.title(_('Recall ${card}: ${you} may swap a constructed card with a hand card of the same energy'), _('${card}: ${you} may swap a constructed card with a Memory card of the same energy in your hand'));
    if (me !== null) {
      playerAreas?.selectComposed(me, {
        ids: pairTableau(choice.pairs),
        mode: 'single',
        selected: this.tableau === null ? [] : [this.tableau],
        onChange: (selected) => {
          this.tableau = selected.length === 0 ? null : Number(selected[0]);
          this.hand = this.hand.filter((id) => pairHand(choice.pairs, this.tableau).includes(id));
          this.render();
        },
      });
    }
    this.chooseHand(pairHand(choice.pairs, this.tableau), 'single');
    const tableau = this.tableau;
    this.confirmButton(tableau !== null && this.hand.length === 1, () => answer.swapSameCost(tableau ?? 0, this.hand[0]));
  }

  /**
   * SWAP_ROOM_CARDS / SWAP_ROOM_FLOORS: 部屋を 2 つ選ぶ。
   * @param {import('./choice-model.js').Choice} choice
   */
  drawSwapRooms(choice) {
    const kind = choice.kind ?? '';
    const rooms = toIds(list(choice.data.rooms));
    this.sourceTitle(kind === KIND.SWAP_ROOM_CARDS
      ? _('${card}: ${you} may swap the Memory cards of 2 rooms of the same level')
      : _('${card}: ${you} may swap the floor cards of 2 level 1 rooms'));
    const first = this.rooms.length > 0 ? this.rooms[0] : null;
    const selectable = this.rooms.length >= 2 ? [] : (first === null ? firstRooms(kind, rooms) : secondRooms(kind, rooms, first));
    this.pickRooms([...this.rooms, ...selectable], (pos) => {
      this.rooms = this.rooms.includes(pos) ? this.rooms.filter((r) => r !== pos) : [...this.rooms, pos];
      this.render();
    }, this.rooms);
    this.confirmButton(this.rooms.length === 2, () => answer.rooms(this.rooms[0], this.rooms[1]));
  }

  /**
   * ENTREPRENEUR_SWAP: 手札のカードと、人格のいない同レベルの部屋を選ぶ。
   * @param {import('./choice-model.js').Choice} choice
   */
  drawEntrepreneur(choice) {
    const playerAreas = this.getDeps().playerAreas;
    const rooms = toIds(list(choice.data.rooms));
    const levelOf = (/** @type {number} */ id) => playerAreas?.handLevel(id) ?? 1;
    this.sourceTitle(_('${card}: ${you} may swap a card in your hand with the Memory card of a room without a personality (same level)'));
    const room = this.rooms.length > 0 ? this.rooms[0] : null;
    const handChosen = this.hand.length > 0 ? this.hand[0] : null;
    this.chooseHand(entrepreneurHand([...(playerAreas?.handData.keys() ?? [])], levelOf, room), 'single');
    this.pickRooms(entrepreneurRooms(rooms, handChosen === null ? null : levelOf(handChosen)), (pos) => {
      this.rooms = this.rooms[0] === pos ? [] : [pos];
      this.render();
    }, this.rooms);
    this.confirmButton(room !== null && handChosen !== null, () => answer.entrepreneur(handChosen ?? 0, room ?? 0));
  }

  /**
   * PICK_SPIRIT_BRANCH: 次の階層が 2 枚あるときの進む先。
   * @param {import('./choice-model.js').Choice} choice
   */
  drawSpiritBranch(choice) {
    this.sourceTitle(_('${card}: ${you} must choose a Mind Track card to advance to'));
    const candidates = list(choice.data.candidates).map(String);
    const shown = [...(this.getDeps().common?.spiritStocks.keys() ?? [])];
    // 精神トラックの候補のカードを押しても選べる（ボタンも残す。010 §2.4）
    this.pickSpirits(candidates, null, (id) => {
      if (id !== null) {
        this.reply(answer.spirit(id));
      }
    });
    // 効果で進むのは支払いが無いので、コストは出さない（016 B-5）
    for (const id of candidates) {
      this.button(spiritName(id, shown.length > 0 ? shown : candidates), () => this.reply(answer.spirit(id)));
    }
  }

  /**
   * 効果の分岐（種類なし）: 分岐の数だけ選択肢を出す。
   * @param {import('./choice-model.js').Choice} choice
   */
  drawBranch(choice) {
    const branches = Math.max(0, Number(choice.data.branches) || 0);
    const effect = this.getDeps().texts?.cards[choice.source]?.effect;
    this.sourceTitle(_('${card}: ${you} must choose one of the effects'));
    for (let branch = 0; branch < branches; branch++) {
      this.button(_('Option ${number}').replace('${number}', String(branch + 1)), () => this.reply(answer.branch(branch)), {
        tooltip: effect === undefined ? undefined : plainText(effect),
      });
    }
  }
}

/**
 * 想起効果の 2 回目の確認（M062）。`CONFIRM_USE` の data に回数（`nth`）がある。
 * @param {import('./choice-model.js').Choice} choice
 * @returns {boolean}
 */
function isRecallAgain(choice) {
  return choice.kind === KIND.CONFIRM_USE && Number(choice.data.nth) >= 2;
}
