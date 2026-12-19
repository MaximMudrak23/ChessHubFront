import type { User } from '@/types/user.types';
import { apiFetch } from './apiFetch';

type SearchUsersResponse = {
    users: User[];
    totalPages: number;
};

export async function searchPlayers(q: string, page: number, limit: number = 10): Promise<SearchUsersResponse> {
    const res = await apiFetch(
        `/players/search?q=${encodeURIComponent(q)}&page=${page}&limit=${limit}`);

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
    }

    return res.json();
}

type GetUserByIdResponse = {
    user: User;
};

export async function getPlayerById(id: string): Promise<GetUserByIdResponse> {
    const res = await apiFetch(`/players/profile/${id}`);

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
    }

    return res.json();
}

export async function getPlayerActiveGame(id: string) {
    const res = await apiFetch(`/players/active-game/${id}`);

    if (!res.ok) {
        throw new Error('Failed to get player active game');
    }

    return res.json();
}

export type PlayerPresence = { playerId: string; online: boolean };

export async function getPlayerPresence(id: string): Promise<PlayerPresence> {
    const res = await apiFetch(`/players/presence/${id}`);
    if (!res.ok) throw new Error('Failed to get player presence');
    return res.json();
}
