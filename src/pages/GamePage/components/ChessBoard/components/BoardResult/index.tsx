import type { CSSProperties } from 'react';
import { SVG } from '@/constants/paths';
import { boardResultAnimationMs, type AnimatedGameResult } from '../../../../hooks/useGameResult';
import type { Side } from '../../../../utils/types/game.types';
import { cellSize, squareToPosition } from '../../utils/lib/board';
import { getPieceSide } from '../../utils/lib/getPiece';
import type { PieceType } from '../../utils/types/chess.types';
import s from './styles.module.scss';

const outcomes = {
    winner: { label: 'Winner', icon: '/svg/game-winner-icon.svg' },
    resignation: { label: 'Resign', icon: SVG.resignIcon },
    checkmate: { label: 'Checkmate', icon: '/svg/game-checkmate-icon.svg' },
    timeout: { label: 'Timeout', icon: SVG.timeoutIcon },
};

type Props = {
    reason: AnimatedGameResult;
    winnerSide: Side;
    showWinner: boolean;
    pieces: PieceType[];
    perspective: Side;
};

export default function BoardResult({ reason, winnerSide, showWinner, pieces, perspective }: Props) {
    return (
        <div className={s.result} data-reason={reason} style={{ '--result-duration': `${boardResultAnimationMs}ms` } as CSSProperties}>
            {pieces.filter(piece => piece.piece[1] === 'k').map(king => {
                const side = getPieceSide(king);
                if (!showWinner && side === winnerSide) return null;
                const outcome = side === winnerSide ? 'winner' : reason;
                const { label, icon } = outcomes[outcome];
                const { top, left } = squareToPosition(king.square, perspective);

                return (
                    <div
                        key={king.piece}
                        className={s.king_square}
                        role="img"
                        aria-label={`${side === 'white' ? 'White' : 'Black'}: ${label}`}
                        data-outcome={outcome}
                        data-top-edge={top === 0}
                        data-right-edge={left === 100 - cellSize}
                        data-bottom-edge={top === 100 - cellSize}
                        data-left-edge={left === 0}
                        style={{ top: `${top}%`, left: `${left}%`, width: `${cellSize}%`, height: `${cellSize}%` }}
                    >
                        <div className={s.highlight} />
                        <div className={s.badge}>
                            <span className={s.label}>{label}</span>
                        </div>
                        <img className={s.icon} src={icon} alt="" />
                    </div>
                );
            })}
        </div>
    );
}
