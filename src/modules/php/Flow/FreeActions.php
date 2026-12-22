<?php

/**
 * © だんじり協奏曲 (Danjiri Concerto)
 * https://x.com/danjiriconcerto
 */

declare(strict_types=1);

namespace Bga\Games\IRevolveThereforeIAm\Flow;

use Bga\GameFramework\Actions\Types\IntArrayParam;
use Bga\GameFramework\States\PossibleAction;
use Bga\GameFramework\UserException;
use Bga\Games\IRevolveThereforeIAm\Effects\EffectViolation;

/**
 * フリーアクション（目標カードの獲得、想い出カードを捨てて心光を得る。仕様書 006 §6）。
 * アクティブプレイヤーがターンプレイヤーである状態（31・51・60・61・62・71・72・81）だけが使う。
 * BGA は States/ の全クラスを状態として読むので、トレイトは States/ に置かない。
 * 使う側は $game（Game）を持つこと。
 */
trait FreeActions
{
    /**
     * 目標カードを獲得する（1 ターンに 1 枚。条件はサーバーが評価。001 §11-2）。
     * 獲得の直後に勝利判定（断片の結集）を呼ぶ。勝利が成立したら終局へ、そうでなければその状態に留まる（`null`）。
     */
    #[PossibleAction]
    public function actClaimObjective(int $objectiveId, int $activePlayerId): ?string
    {
        $this->irRequireTurnPlayer($activePlayerId);
        try {
            $notices = $this->game->irObjectiveService()->claim($activePlayerId, $objectiveId, $this->game->irObjectiveWindow());
        } catch (EffectViolation $e) {
            throw new UserException($e->getMessage());
        }
        $this->game->irSend(...$notices);

        return $this->irAfterFreeAction($activePlayerId);
    }

    /**
     * 想い出カードを捨てて心光を得る（レベル 1 は 1 枚分、レベル 2 は 2 枚分。2 枚分につき心光 1。回数無制限）。
     * 後の遷移は状態ごとに違う（{@see self::irAfterFreeAction()}）。
     *
     * @param list<int> $cardIds
     */
    #[PossibleAction]
    public function actDiscardForLight(#[IntArrayParam] array $cardIds, int $activePlayerId): ?string
    {
        $this->irRequireTurnPlayer($activePlayerId);
        try {
            $notices = $this->game->irTurn()->free->discardForLight($activePlayerId, $cardIds);
        } catch (EffectViolation $e) {
            throw new UserException($e->getMessage());
        }
        $this->game->irSend(...$notices);

        return $this->irAfterFreeAction($activePlayerId);
    }

    /**
     * フリーアクションの後の遷移。勝利が成立していれば終局、そうでなければ {@see self::irStayTransition()}。
     */
    protected function irAfterFreeAction(int $playerId): ?string
    {
        // 勝利判定が溜めた通知（N21 scoreUpdated など）を送る
        $this->game->irSend(...$this->game->irTurn()->mutator->drain());

        return $this->game->irGlobals()->endReason() !== null ? Transition::GAME_END : $this->irStayTransition($playerId);
    }

    /**
     * ゲームが続くときの遷移。`null` はその状態に留まる（args を取り直さない。31・61・62 は画面の選択を保つ。81）。
     * 51・60・71・72 は上書きする（016 §A-4）。
     */
    protected function irStayTransition(int $playerId): ?string
    {
        return null;
    }

    /**
     * フリーアクションを呼べるのはターンプレイヤーだけ（仕様書 006 §6.2）。
     */
    private function irRequireTurnPlayer(int $playerId): void
    {
        if ($this->game->irGlobals()->turnPlayer() !== $playerId) {
            throw new UserException(clienttranslate('Only the turn player can do this'));
        }
    }
}
