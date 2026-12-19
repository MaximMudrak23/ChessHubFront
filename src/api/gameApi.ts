import type { PromotionPiece, Square } from '@/pages/GamePage/components/ChessBoard/utils/types/chess.types';
import type { GameHistoryResponse } from '@/types/gameHistory.types';
import { apiFetch } from './apiFetch';
import { API_URL } from './config';
import type { ServerGame } from '@/utils/mapServerGameToClientGame';
import type { GameStatus } from '@/pages/GamePage/components/ChessBoard/utils/types/chess.types';
import type { GameMode } from '@/types/gameMode.types';

export class GameMoveError extends Error {
    readonly status: number;

    constructor(message: string, status: number) {
        super(message);
        this.status = status;
    }
}

export async function getGameHistory(
    page = 1,
    limit = 20,
    signal?: AbortSignal,
    playerId?: string,
): Promise<GameHistoryResponse> {
    const path = playerId ? `/game/history/${encodeURIComponent(playerId)}` : '/game/history';
    const res = await apiFetch(`${path}?page=${page}&limit=${limit}`, {
        signal,
    });

    if (!res.ok) {
        throw new Error('Could not load game history. Please try again.');
    }

    return res.json();
}

export async function findGame(mode: GameMode) {
    const res = await apiFetch(`/game/find`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ mode }),
    });

    if (!res.ok) {
        throw new Error('Failed to find game');
    }

    return res.json();
}

export async function cancelSearch() {
    const res = await apiFetch(`/game/cancel-search`, { method: 'POST' });

    if (!res.ok) {
        throw new Error('Failed to cancel search');
    }

    return res.json();
}

export async function finishGame(
    data: {
        gameId: string;
        winner: 'white' | 'black' | 'draw';
        finishedReason: string;
        moves: unknown[];
    }
) {
    const res = await apiFetch(`/game/finish`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
    });

    if (!res.ok) {
        throw new Error('Failed to finish game');
    }

    return res.json();
}

export async function getGameById(id: string) {
    const res = await fetch(`${API_URL}/game/by-id/${id}`);

    if (!res.ok) {
        throw new Error('Failed to get game');
    }

    return res.json();
}

export async function getActiveGame() {
    const res = await apiFetch(`/game/active-game`);

    if (!res.ok) {
        throw new Error('Failed to get active game');
    }

    return res.json();
}

export async function makeMove(
    data: {
        gameId: string;
        pieceID: string;
        targetSquare: Square;
        promotion?: PromotionPiece;
    }
): Promise<{ game: ServerGame; gameStatus: GameStatus }> {
    const res = await apiFetch(`/game/move`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
    });

    if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new GameMoveError(body?.message ?? 'Failed to make move', res.status);
    }

    return res.json();
}

export async function getSearchStatus() {
    const res = await apiFetch(`/game/search-status`);

    if (!res.ok) {
        throw new Error('Failed to get search status');
    }

    return res.json();
}
