import type { PromotionPiece, Square } from '@/pages/GamePage/components/ChessBoard/utils/types/chess.types';
import type { GameHistoryResponse } from '@/types/gameHistory.types';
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
    token: string,
    page = 1,
    limit = 20,
    signal?: AbortSignal,
): Promise<GameHistoryResponse> {
    const res = await fetch(`${API_URL}/game/history?page=${page}&limit=${limit}`, {
        headers: { Authorization: `Bearer ${token}` },
        signal,
    });

    if (!res.ok) {
        throw new Error('Could not load game history. Please try again.');
    }

    return res.json();
}

export async function findGame(token: string, mode: GameMode) {
    const res = await fetch(`${API_URL}/game/find`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ mode }),
    });

    if (!res.ok) {
        throw new Error('Failed to find game');
    }

    return res.json();
}

export async function cancelSearch(token: string) {
    const res = await fetch(`${API_URL}/game/cancel-search`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    if (!res.ok) {
        throw new Error('Failed to cancel search');
    }

    return res.json();
}

export async function finishGame(
    token: string,
    data: {
        gameId: string;
        winner: 'white' | 'black' | 'draw';
        finishedReason: string;
        moves: unknown[];
    }
) {
    const res = await fetch(`${API_URL}/game/finish`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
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

export async function getActiveGame(token: string) {
    const res = await fetch(`${API_URL}/game/active-game`, {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    if (!res.ok) {
        throw new Error('Failed to get active game');
    }

    return res.json();
}

export async function makeMove(
    token: string,
    data: {
        gameId: string;
        pieceID: string;
        targetSquare: Square;
        promotion?: PromotionPiece;
    }
): Promise<{ game: ServerGame; gameStatus: GameStatus }> {
    const res = await fetch(`${API_URL}/game/move`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
    });

    if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new GameMoveError(body?.message ?? 'Failed to make move', res.status);
    }

    return res.json();
}

export async function getSearchStatus(token: string) {
    const res = await fetch(`${API_URL}/game/search-status`, {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    if (!res.ok) {
        throw new Error('Failed to get search status');
    }

    return res.json();
}
