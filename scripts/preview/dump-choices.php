<?php

declare(strict_types=1);

/**
 * 効果の選択（71）・床アクションの選択（51）・自己構成（61）の場面（scripts/preview/fixtures/c*.json）を、本物のサーバーのコードから生成する
 * （仕様書 016 §B の確認用）。実行: npm run preview:fixtures（dump-fixtures.sh が dump-fixtures.php のあとに実行する）
 */

use Bga\Games\IRevolveThereforeIAm\Data\EgoRepository;
use Bga\Games\IRevolveThereforeIAm\Data\GamePhase;
use Bga\Games\IRevolveThereforeIAm\Data\MemoryLocation;
use Bga\Games\IRevolveThereforeIAm\Effects\Context\GameEvent;
use Bga\Games\IRevolveThereforeIAm\Flow\StateId;
use Bga\Games\IRevolveThereforeIAm\Flow\Transition;
use Bga\Games\IRevolveThereforeIAm\Material\Event;
use Bga\Games\IRevolveThereforeIAm\Material\FloorCards;
use IRevolveTests\Support\PreviewRig;

require dirname(__DIR__, 2) . '/tests/bootstrap.php';
require __DIR__ . '/fixture-helpers.php';

$outDir = $argv[1] ?? __DIR__ . '/fixtures';

/** 自分（ターンプレイヤー）の手札 */
const HAND = [1, 9, 22, 33, 64, 85];
/** 人格の位置（プレイヤー ID => 部屋） */
const PERSONAS = [11 => 2, 22 => 5, 33 => 7, 44 => 10];

/**
 * カード番号の想い出カードを、プレイヤーの手札か自己構成済みにする。
 *
 * @param list<int> $types
 */
function give(PreviewRig $rig, int $player, array $types, bool $compose): void
{
    foreach ($types as $type) {
        $id = (int) $rig->db->value(
            "SELECT MIN(`card_id`) FROM `memory_card` WHERE `card_type` = $type AND `card_loc` IN ('DECK1','DECK2','DISCARD1','DISCARD2')",
        );
        if ($id === 0) {
            throw new LogicException("no card of type $type is left");
        }
        $rig->memory->move($id, MemoryLocation::Hand, $player);
        if ($compose) {
            $rig->memory->compose($id, $player);
        }
    }
}

/**
 * 指定の手札・自己構成済み・自我を持つ 4 人の盤面。使うカードが場にあって作れないシードは飛ばす。
 *
 * @param list<int> $tableau
 * @param list<string> $egos
 * @param array<int, int> $personas
 */
function table(array $tableau, array $egos = ['I07'], GamePhase $phase = GamePhase::Construct, array $personas = PERSONAS): PreviewRig
{
    for ($seed = 9; $seed < 60; $seed++) {
        $rig = new PreviewRig(4, $seed);
        foreach ([11 => $egos, 22 => ['I02'], 33 => ['I06'], 44 => ['I04']] as $id => $owned) {
            $rig->players->setPersona($id, $personas[$id]);
            foreach ($owned as $ego) {
                $rig->egos->move($ego, EgoRepository::OWNED, $id);
            }
        }
        $rig->startTurn(11, 7, $phase);
        $rig->handSize(11, 0);
        try {
            give($rig, 11, HAND, false);
            give($rig, 11, $tableau, true);
        } catch (LogicException) {
            continue;
        }
        foreach ([22, 33, 44] as $player) {
            $rig->handSize($player, 5);
        }
        $rig->compose(22, 3, 0);
        $rig->compose(33, 4, 1);
        $rig->compose(44, 2, 0);
        $rig->players->setToken(11, 'player_light', 3);

        return $rig;
    }
    throw new LogicException('no seed has the cards');
}

/**
 * 選択が `$kind` になるまで解決して、その場面を書く。途中の確認は「使う」、他の選択は既定で答える。
 *
 * @param int|null $viewer 見るプレイヤー（null なら選択者）
 */
function choiceScene(string $dir, string $name, PreviewRig $rig, string $kind, ?int $viewer = null): void
{
    for ($i = 0; $i < 8; $i++) {
        $result = $rig->kit->resolver->resolve();
        if ($result->transition !== Transition::CHOICE) {
            throw new LogicException("$name: {$result->transition}");
        }
        $choice = $rig->kit->choices->args();
        $current = $choice['public']['choiceKind'] ?? 'BRANCH';
        if ($current === $kind) {
            $chooser = $result->activePlayer;
            $me = $viewer ?? $chooser;
            writeJson($dir, $name, scene($rig, $me, 'EffectChoice', [
                'turnPlayer' => 11,
                ...$choice['public'],
                '_private' => $me === $chooser ? [$chooser => $choice['private']] : [],
            ], $me === $chooser, $chooser));

            return;
        }
        if ($current === 'CONFIRM_USE' || $current === 'CONFIRM_MOVE') {
            $rig->kit->choices->answer($result->activePlayer, ['use' => true]);
        } else {
            $rig->kit->choices->auto($result->activePlayer);
        }
    }
    throw new LogicException("$name: $kind did not come");
}

/** ターン開始時の効果を誘発させた盤面 */
function turnStart(PreviewRig $rig): PreviewRig
{
    $rig->globals->setResume(StateId::MOVE);
    $rig->kit->triggers->emit([new GameEvent(Event::TURN_START, 11, [])]);

    return $rig;
}

// M071（自己構成したカードの想起効果を使ってよいか）の確認。M005 の想起効果は「引く」
$rig = table([71, 5]);
$rig->globals->setResume(StateId::CONSTRUCT);
$rig->kit->triggers->emit([new GameEvent(Event::COMPOSED, 11, ['card_type' => 'M005', 'ctx' => 'PHASE', 'composed_count' => 2])]);
choiceScene($outDir, 'c01-confirm-m071', $rig, 'CONFIRM_USE');

// ターン開始時の効果（部屋の入れ替え・ワープ・起業家・順序）
foreach (['c02-swapcards' => [52, 'SWAP_ROOM_CARDS'], 'c03-swapfloors' => [55, 'SWAP_ROOM_FLOORS'], 'c04-warp' => [72, 'WARP_ROOM']] as $name => [$card, $kind]) {
    choiceScene($outDir, $name, turnStart(table([$card, 5, 20], ['I07'], GamePhase::TurnStart)), $kind);
}
choiceScene($outDir, 'c05-entrepreneur', turnStart(table([5, 20], ['I05'], GamePhase::TurnStart)), 'ENTREPRENEUR_SWAP');
choiceScene($outDir, 'c06-order', turnStart(table([5, 20], ['I05', 'E03'], GamePhase::TurnStart)), 'ORDER_EFFECTS');

// 第三階層に着いて、強化自我を選ぶ
$rig = table([5, 20]);
$rig->spirit(11, 2);
$rig->globals->setResume(StateId::CONSTRUCT);
$rig->kit->mutator->advanceSpirit(11, $rig->view->nextSpiritIds(11)[0], 'ACTION');
choiceScene($outDir, 'c07-ego', $rig, 'PICK_ENHANCED_EGO');

// M088（精神トラックを進む）の行き先
$rig = table([88, 5]);
$rig->globals->setResume(StateId::CONSTRUCT);
$rig->kit->triggers->emit([new GameEvent(Event::COMPOSED, 11, ['card_type' => 'M088', 'ctx' => 'PHASE', 'composed_count' => 2])]);
choiceScene($outDir, 'c08-spirit', $rig, 'PICK_SPIRIT_BRANCH');

// 想起効果の選択
foreach ([
    'c09-discardlight' => [22, 'SELECT_DISCARD_FOR_LIGHT'],
    'c10-swaphandfield' => [24, 'SELECT_SWAP_HAND_FIELD'],
    'c11-swapsamecost' => [23, 'SELECT_SWAP_SAME_COST'],
    'c12-move' => [33, 'CONFIRM_MOVE'],
    'c13-take' => [15, 'PICK_FIELD_CARD'],
] as $name => [$card, $kind]) {
    $rig = table([5, 20], ['I07'], GamePhase::Recall);
    $rig->roomCard(2, $card);
    $rig->kit->recall->start();
    choiceScene($outDir, $name, $rig, $kind);
}

// M062: 想起効果の 2 回目を使うか
$together = [11 => 2, 22 => 2, 33 => 7, 44 => 10];
$rig = table([62, 5, 20], ['I07'], GamePhase::Recall, $together);
$rig->roomCard(2, 13);
$rig->kit->recall->start();
choiceScene($outDir, 'c14-again', $rig, 'CONFIRM_USE');

// 他の人の選択を待つ画面（c15 は手番の自分が待つ、c16 は手番でない人が選ぶ側）
foreach (['c15-other-waiting' => 11, 'c16-other-chooses' => 22] as $name => $viewer) {
    $rig = table([5, 20], ['I07'], GamePhase::Recall, $together);
    $rig->roomCard(2, 22);
    $rig->kit->recall->start();
    $rig->kit->resolver->resolve();
    $rig->kit->choices->auto(11);
    choiceScene($outDir, $name, $rig, 'SELECT_DISCARD_FOR_LIGHT', $viewer);
}

// 床アクションの捨て札（ATHENA）
$rig = table([5, 20], ['I07'], GamePhase::Floor, [11 => 3, 22 => 5, 33 => 7, 44 => 10]);
$rig->kit->floor->start();
choiceScene($outDir, 'c17-discard', $rig, 'PICK_DISCARD');

// 床アクションの選択（APHRODITE の分岐 + 代替、DEMETER + 代替、HEPHAESTUS の分岐）
foreach (['c18-floor-branch' => [9, 95], 'c19-floor-alt' => [1, 94], 'c20-hephaestus' => [12, 13]] as $name => [$position, $card]) {
    $rig = table([5, 20], ['I07'], GamePhase::Floor, [11 => $position, 22 => 5, 33 => 7, 44 => 10]);
    $rig->roomCard($position, $card);
    $rig->kit->recall->start();
    $rig->kit->resolver->resolve();
    $rig->kit->floor->start();
    $floor = sprintf('F%02d', $rig->kit->floor->floorNumber());
    writeJson($outDir, $name, scene($rig, 11, 'FloorActionChoose', [
        'turnPlayer' => 11,
        'floor' => $floor,
        'roomName' => FloorCards::get($floor)->roomName,
        'options' => $rig->kit->floor->options(),
    ]));
}

// 自己構成の支払い（建築家・追加の支払い・横向き）。1 枚目の手札を選んだところ
foreach (['c21-architect' => [['I03'], [4, 23, 5]], 'c22-extra' => [['I08'], [4, 23]], 'c23-tap' => [['I07'], [95, 5, 23, 2]]] as $name => [$egos, $tableau]) {
    $rig = table($tableau, $egos);
    $rig->globals->setResume(StateId::CONSTRUCT);
    $rig->kit->construct->startPhaseCompose(11);
    $rig->kit->resolver->resolve();
    $compose = $rig->kit->compose->args(11);
    writeJson($outDir, $name, scene($rig, 11, 'Compose', [
        'turnPlayer' => 11,
        ...$compose['public'],
        '_private' => [11 => $compose['private']],
    ], true, null, [['click' => '.ir-hand .ir-card.ir-can']]));
}

// 精神カード（第二階層）のボーナスの、エネルギーの要らない自己構成
$rig = table([5, 20], ['I08']);
$rig->spirit(11, 1);
$rig->globals->setResume(StateId::CONSTRUCT);
$rig->kit->mutator->advanceSpirit(11, 'R2', 'ACTION');
$rig->kit->resolver->resolve();
$compose = $rig->kit->compose->args(11);
writeJson($outDir, 'c24-free', scene($rig, 11, 'Compose', [
    'turnPlayer' => 11,
    ...$compose['public'],
    '_private' => [11 => $compose['private']],
]));

echo "choice fixtures written to $outDir\n";
