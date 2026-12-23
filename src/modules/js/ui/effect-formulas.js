/**
 * カード効果・想起効果・自我・精神・目標・床アクションの式（仕様書 014 §3〜§5。書き方は §2、部品は `effect-icons.js` と `effect-formula.js`）。
 * 翻訳の対象にしない（`_()` を通さない）。読み方の型は `種類 : きっかけ / => 結果`（` / ` は改行、`=>` は ⇒）。
 * 「してもよい」「この効果では第五階層に…」などの細かい条件は式に入れず、ツールチップの全文（`texts.js`）に任せる。
 * 式だけを読んで得になる方向に誤解する場合は、記号を足す（M088 の `(≤ IV)`、O002 の `{built}`、O005 の `+`）。
 * © だんじり協奏曲 (Danjiri Concerto) https://x.com/danjiriconcerto
 */

/** 想い出カードの効果（42 枚。014 §3）。先頭の `{種類} :` は印刷と同じ（砂時計 = ターン開始時、歯車 = 起動、∞ = 常時、稲妻 = 即時、手 = 保有時）。 */
export const MEMORY_EFFECT_FORMULAS = {
    M052: '{turn_start} : {mem_back} {swap} {mem_back}',
    M053: '{turn_start} : {mem_back} {swap} {mem_back}',
    M054: '{turn_start} : {mem_back} {swap} {mem_back}',
    M055: '{turn_start} : {floor1} {swap} {floor1}',
    M056: '{turn_start} : {floor1} {swap} {floor1}',
    M057: '{turn_start} : {floor1} {swap} {floor1}',
    M058: '{activated} : {analyze} {spirit_empty} / => {light} +1',
    M059: '{constant} : {analyze} / {light} 1·1·2·2·3',
    M060: '{constant} : {construct} {mem2} / => {energy} -1',
    M061: '{activated} : {move} {wisdom} {will} {emotion} / => {draw} +1',
    M062: '{activated} : {with_other} / => {recall} ×2',
    M063: '{constant} : {move} / {light} 1·1·2·2·3',
    M064: '{activated} : {first} {room2} / => {lock_any} -1',
    M065: '{activated} : {first} {room2} / => {lock_any} -1',
    M066: '{activated} : {first} {room2} / => {lock_any} -1',
    M067: '{activated} : {move} ≥4 / => {light} +1',
    M068: '{activated} : {move} ≥4 / => {first}{construct} {energy}-1',
    M069: '{activated} : {move} ≥4 / => {open} +1',
    M070: '{constant} : {construct} / {light} 1·1·2·2·3',
    M071: '{activated} : {construct} {mem} / => {recall}',
    M072: '{turn_start} : {warp}',
    M073: '{activated} : {construct} {wisdom} / => {draw} +1',
    M074: '{activated} : {construct} {emotion} / => {draw} +1',
    M075: '{activated} : {construct} {will} / => {draw} +1',
    M076: '{activated} : {construct} {wisdom} / => {light} +1',
    M077: '{constant} : {construct} {emotion} / => {energy} -1',
    M078: '{activated} : {construct} {will} / => {open} +1',
    M079: '{activated} : {tier_up} / => {light} +1',
    M080: '{activated} : {tier_up} / => {construct} {energy} -1',
    M081: '{activated} : {tier_up} / => {open} +1',
    M085: '{activated} : {floor} {light} / => {light} +1',
    M086: '{activated} : {floor} {draw} / => {draw} +1',
    M087: '{activated} : {floor} {open} / => {open} +1',
    M088: '{instant} : {tier_up} (≤ IV)',
    M089: '{instant} : {construct} {mem1} {energy_free}',
    M090: '{instant} : {wildkey} +1 / {per} {built} ×3',
    M094: '{constant} : {analyze} / {wisdom} = {wild}',
    M095: '{constant} : {construct} {emotion}{tap} / ×X => {energy} -X',
    M096: '{constant} : {move} / {will} = {wild}',
    M097: '{instant} : {light} +1 / {per} {built} {wisdom}',
    M098: '{held} : {energy} -1 / {per} {built} {emotion}',
    M099: '{instant} : {open} +1 / {per} {built} {will}',
};

/** 想起効果（13 種。014 §4、016 C-1）の大きな欄（効果の無いカード）の式。2 行（移動は 3 行）に分けてアイコンを大きくする。種類の印は付けない。 */
export const RECALL_FORMULAS = {
    DRAW_1: '{draw} +1',
    OPEN_DRAW_1: '{open} +1',
    LIGHT_1: '{light} +1',
    // 印刷は `{energy} -1` だけ。床アクションなどと同じく「自己構成の」を補う
    NEXT_COMPOSE_DISCOUNT_1: '{construct} {energy} -1',
    DISCARD_FOR_LIGHT: '{mem} -X / => {light} +X',
    SWAP_HAND_FIELD: '{hand} {swap} / {open_row} ×X',
    SWAP_SAME_COST: '{built} {swap} / {mem} ={energy}',
    ALT_ANALYSIS: '{floor} {alt} / {analyze}',
    ALT_COMPOSE: '{floor} {alt} / {construct}',
    ALT_ANALYSIS_DISCOUNT_1: '{floor} {alt} / {analyze} -1',
    ALT_COMPOSE_DISCOUNT_1: '{floor} {alt} / {construct} -1',
    MOVE_NEXT_LV1: '{meeple_go} {room1} / => {open} +1 / => {floor}',
    MOVE_NEXT_LV2: '{meeple_go} {room2} / => {open} +1 / => {floor}',
};

/** 効果のあるカードの想起効果の欄（1 行の細い欄。アイコン 0.14 W 以上）の式。移動は ⇒ と床アクションを省く（ツールチップの全文が補う）。 */
export const RECALL_COMPACT_FORMULAS = {
    DISCARD_FOR_LIGHT: '{mem} -X => {light} +X',
    SWAP_HAND_FIELD: '{hand} {swap} {open_row} ×X',
    SWAP_SAME_COST: '{built} {swap} {mem} ={energy}',
    ALT_ANALYSIS: '{floor} {alt} {analyze}',
    ALT_COMPOSE: '{floor} {alt} {construct}',
    ALT_ANALYSIS_DISCOUNT_1: '{floor} {alt} {analyze} -1',
    ALT_COMPOSE_DISCOUNT_1: '{floor} {alt} {construct} -1',
    MOVE_NEXT_LV1: '{meeple_go}{room1} {open} +1',
    MOVE_NEXT_LV2: '{meeple_go}{room2} {open} +1',
};

/**
 * 想起効果の式。
 * @param {string} id 想起効果の識別子（`RecallEffect`）
 * @param {boolean} oneLine 効果のあるカード（1 行の欄）か
 * @returns {string | undefined}
 */
export function recallFormula(id, oneLine) {
    return (oneLine ? /** @type {Record<string, string>} */ (RECALL_COMPACT_FORMULAS)[id] : undefined) ?? /** @type {Record<string, string>} */ (RECALL_FORMULAS)[id];
}

/** 自我（初期自我 8・強化自我 5。014 §5）。 */
export const EGO_FORMULAS = {
    I01: '{built} / 1/3/5/7/9 / => {draw} +1',
    I02: '{spirit} {light} / => {light} +1',
    I03: '{construct} {alt} / {built} {discard} / {mem} {energy} ≤ +2 / => {construct} {energy_free}',
    I04: '{analyze} {mem} / => {floor} / {meeple_go} {floor} / => {mem}',
    I05: '{turn_start} : {no_meeple}{mem_back} / {swap} {mem}',
    I06: '{move} {wildkey_unused} / => {draw} +1',
    I07: '{first} {pass_other} / => {draw} +1',
    I08: '{construct} {mem} ×0–2 / => {under} / {score} +1 {per} {mem_back}',
    E01: '{construct} : {energy} -1',
    E02: '{analyze} : {lock_any} -1',
    E03: '{turn_start} : {draw} +1',
    E04: '{turn_start} : {light} +1',
    E05: '{turn_start} : {wildkey} +1',
};

/** 精神カードの精神分析ボーナス（9 枚。014 §5）。 */
export const SPIRIT_FORMULAS = {
    R1A: '{draw} +1',
    R1B: '{draw} +1',
    R1C: '{draw} +1',
    R2: '{construct} {mem1} {energy_free}',
    R3A: '{ego} / +1',
    R3B: '{ego} / +1',
    R3C: '{ego} / +1',
    R4: '{construct} {mem} {energy_free}',
    R5: '{win}',
};

/** 目標カード（7 枚。014 §5）。`condition` = CONDITION、`x` = SCORE の X の定義。 */
export const OBJECTIVE_FORMULAS = {
    O001: { condition: '{move} ≥6', x: 'X = {wildkey}' },
    O002: { condition: '{built} {mem2} / ≥2', x: 'X = {built} {mem2}' },
    O003: { condition: '{will}{wisdom}{emotion} / MAX ≥4', x: 'X = MAX' },
    O004: { condition: '{turn_end} {hand} / ≥6', x: 'X = {hand}' },
    O005: { condition: '+{light} ≥4', x: 'X = {light}' },
    O006: { condition: '{analyze} ≥2', x: 'X = {tier}' },
    O007: { condition: '{will}{wisdom}{emotion}{wild}', x: 'X = ({will},{wisdom},{emotion})' },
};

/**
 * 床カードの床アクション（12 枚。012 §5）。`{or}` は「どちらか」の斜線（012 §5.1）。
 * 床の面の数字は HTML の文字で別に置く設計（012 §5.2）だが、式でも持つ（読み合わせ・ツールチップ・検査用）。
 */
export const FLOOR_FORMULAS = {
    F01: '{draw} +3',
    F02: '{analyze}',
    F03: '{draw} +3 {discard} -1',
    F04: '{construct} {energy} -1',
    F05: '{open} +1 {light} +1',
    F06: '{analyze}',
    F07: '{open} +1 {draw} +1 {light} +1',
    F08: '{draw} +3 {discard} -1',
    F09: '{open} +2 {or} {light} +2',
    F10: '{analyze} {light} +1',
    F11: '{open} +1 {light} +1',
    F12: '{construct} {energy} -1 {or} {draw} +2',
};
