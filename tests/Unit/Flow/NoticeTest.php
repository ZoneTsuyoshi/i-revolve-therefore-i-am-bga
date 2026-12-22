<?php

declare(strict_types=1);

namespace IRevolveTests\Unit\Flow;

use Bga\Games\IRevolveThereforeIAm\Flow\Notification;
use PHPUnit\Framework\TestCase;

/**
 * 通知の送信用の引数とログ文（016 B-14、007 §10）。
 */
final class NoticeTest extends TestCase
{
    /** 履歴のログで落ちないように、整形に使う引数を preserve に並べる。 */
    public function testSendArgsPreservesTheArgumentsUsedByTheLogFormatter(): void
    {
        $token = Notification::tokensChanged(1, 'A', ['light' => 1], ['light' => 1], 'FLOOR', null, 'Psychic Light', 1);
        self::assertSame(['delta'], $token->sendArgs()['preserve']);
        self::assertSame($token->args, array_diff_key($token->sendArgs(), ['preserve' => true]));

        $recall = Notification::recallStarted(1, 'A', 1, 'DEMETER', Notification::cardRef(9, 1), 'x', [1], [1 => 1]);
        self::assertSame(['card'], $recall->sendArgs()['preserve']);

        $effect = Notification::effectActivated(1, 'A', 'I05', 'x', null);
        self::assertSame(['source'], $effect->sendArgs()['preserve']);

        $ego = Notification::enhancedEgoObtained(1, 'A', 'E02', 'x', 3);
        self::assertSame(['ego_id'], $ego->sendArgs()['preserve']);

        $goal = Notification::objectiveClaimed(1, 'A', 4, 'x', 3);
        self::assertSame(['obj_id'], $goal->sendArgs()['preserve']);
    }

    /** ログに出さない通知と、整形に使う引数が無い通知には何も足さない。 */
    public function testSendArgsAddsNothingWhenNotNeeded(): void
    {
        $silent = Notification::tokensChanged(1, 'A', ['light' => -1], ['light' => 0], 'PAYMENT');
        self::assertSame($silent->args, $silent->sendArgs());

        $skip = Notification::roomSkipped(1, 'A', 2, 'DEMETER');
        self::assertSame($skip->args, $skip->sendArgs());
    }

    /** 軽減のログは量を出す。消費（次の自己構成で使い切った）はログに出さない。 */
    public function testComposeDiscountLogShowsTheAmount(): void
    {
        $turn = Notification::composeDiscountChanged(1, 'A', 1, 0, 'TURN', 1);
        self::assertSame('${player_name} reduces Construction energy by ${amount} for this turn', $turn->message);
        self::assertSame(1, $turn->args['amount']);

        $next = Notification::composeDiscountChanged(1, 'A', 0, 3, 'NEXT', 2);
        self::assertSame('${player_name} reduces the Construction energy of their next Construction by ${amount}', $next->message);
        self::assertSame(2, $next->args['amount']);

        $used = Notification::composeDiscountChanged(1, 'A', 1, 0);
        self::assertSame('', $used->message);
        self::assertSame(0, $used->args['next_compose_discount']);
    }

    /** 床アクションの代わりにできるアクションの名前を出す。 */
    public function testFloorAlternativeLogNamesTheActions(): void
    {
        $analysis = ['kind' => 'ANALYSIS', 'discount' => 0];
        $compose = ['kind' => 'COMPOSE', 'discount' => 1];
        self::assertSame(
            '${player_name} may perform a Psychoanalysis instead of the floor action',
            Notification::floorAlternativeRecorded(1, 'A', [$analysis])->message,
        );
        self::assertSame(
            '${player_name} may perform a Construction instead of the floor action',
            Notification::floorAlternativeRecorded(1, 'A', [$compose])->message,
        );
        self::assertSame(
            '${player_name} may perform a Construction or a Psychoanalysis instead of the floor action',
            Notification::floorAlternativeRecorded(1, 'A', [$analysis, $compose])->message,
        );
    }

    /** 床アクションの部屋名は room_name で送る（ログで太字にする）。代替は action_name のまま。 */
    public function testFloorActionUsesRoomName(): void
    {
        $floor = Notification::floorActionChosen(1, 'A', 'FLOOR', 'DEMETER');
        self::assertSame('${player_name} performs ${room_name}', $floor->message);
        self::assertSame('DEMETER', $floor->args['room_name']);
        self::assertSame(['room_name'], $floor->args['i18n']);

        $alternative = Notification::floorActionChosen(1, 'A', 'ALT_ANALYSIS', 'a Psychoanalysis');
        self::assertSame('${player_name} performs ${action_name}', $alternative->message);
        self::assertSame(['action_name'], $alternative->args['i18n']);
    }
}
