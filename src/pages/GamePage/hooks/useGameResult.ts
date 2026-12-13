import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import type { GameStatus } from '../components/ChessBoard/utils/types/chess.types';

export const boardResultAnimationMs = 1400;

export type AnimatedGameResult = 'checkmate' | 'resignation' | 'timeout';

export function isAnimatedGameResult(status: GameStatus): status is AnimatedGameResult {
    return status === 'checkmate' || status === 'resignation' || status === 'timeout';
}

export function useGameResult() {
    const [isOpen, setIsOpen] = useState(false);
    const shownRef = useRef(false);

    useEffect(() => {
        let openTimer: number | undefined;
        const unsubscribe = useGameStore.subscribe((state, previous) => {
            // Leaving the final position dismisses the result permanently for this visit.
            if (state.selectedPly !== previous.selectedPly || state.gameId !== previous.gameId ||
                (state.isActive && !previous.isActive)) {
                window.clearTimeout(openTimer);
                setIsOpen(false);
            }
            if (shownRef.current || !previous.isActive || state.isActive ||
                state.gameId !== previous.gameId || state.selectedPly !== null || previous.selectedPly !== null) return;
            shownRef.current = true;

            if (state.winnerSide && isAnimatedGameResult(state.gameStatus)) {
                openTimer = window.setTimeout(() => setIsOpen(true), boardResultAnimationMs);
            } else {
                setIsOpen(true);
            }
        });

        return () => {
            unsubscribe();
            window.clearTimeout(openTimer);
        };
    }, []);

    return { isOpen, close: () => setIsOpen(false) };
}
