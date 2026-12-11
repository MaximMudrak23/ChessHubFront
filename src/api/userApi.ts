import type { AppearanceSettings, AuthResponse, PieceDisplayMode, ProfileBackground, ProfileSong, User } from '@/types/user.types';
import { API_URL } from './config';

export async function updateAppearance(token: string, data: AppearanceSettings): Promise<Omit<AuthResponse, 'token'>> {
    const res = await fetch(`${API_URL}/users/appearance`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
    });

    if (!res.ok) {
        const error = await res.json().catch(() => null);
        throw new Error(error?.message || 'Unable to save appearance. Please try again.');
    }

    return res.json();
}

export async function updateGameplay(token: string, pieceDisplayMode: PieceDisplayMode): Promise<Omit<AuthResponse, 'token'>> {
    const res = await fetch(`${API_URL}/users/gameplay`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ pieceDisplayMode }),
    });

    if (!res.ok) {
        const error = await res.json().catch(() => null);
        throw new Error(error?.message || 'Unable to save gameplay settings. Please try again.');
    }

    return res.json();
}

type UpdateProfileData = {
    name?: string;
    description?: string;
};

export async function updateProfile(token: string, data: UpdateProfileData): Promise<Omit<AuthResponse, 'token'>> {
    const res = await fetch(`${API_URL}/users/profile`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
    });

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
    }

    return res.json();
}

type UpdateAvatarData = {
    avatarFile?: File;
    avatarFrameURL?: string;
};

export async function updateAvatar(token: string, data: UpdateAvatarData): Promise<Omit<AuthResponse, 'token'>> {
    const formData = new FormData();

    if (data.avatarFile) {
        formData.append('avatar', data.avatarFile);
    }

    if (data.avatarFrameURL !== undefined) {
        formData.append('avatarFrameURL', data.avatarFrameURL);
    }

    const res = await fetch(`${API_URL}/users/avatar`, {
        method: 'PATCH',
        headers: {
            Authorization: `Bearer ${token}`,
        },
        body: formData,
    });

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
    }

    return res.json();
}

type UpdateBackgroundData = {
    profileBackground: ProfileBackground | null;
};

export async function updateBackground(token: string, data: UpdateBackgroundData): Promise<Omit<AuthResponse, 'token'>> {
    const res = await fetch(`${API_URL}/users/profile-background`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
    });

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
    }

    return res.json();
}

type UpdateSongData = {
    profileSong: ProfileSong | null;
};

export async function updateSong(token: string, data: UpdateSongData): Promise<Omit<AuthResponse, 'token'>> {
    const res = await fetch(`${API_URL}/users/song`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
    });

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
    }

    return res.json();
}

type SearchUsersResponse = {
    users: User[];
    totalPages: number;
};

export async function searchUsers(token: string, q: string, page: number, limit: number = 10): Promise<SearchUsersResponse> {
    const res = await fetch(
        `${API_URL}/users/search?q=${encodeURIComponent(q)}&page=${page}&limit=${limit}`,
        {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        }
    );

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
    }

    return res.json();
}

type GetUserByIdResponse = {
    user: User;
};

export async function getUserById(token: string, id: string): Promise<GetUserByIdResponse> {
    const res = await fetch(`${API_URL}/users/profile/${id}`, {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
    }

    return res.json();
}
