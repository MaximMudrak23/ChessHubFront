import type { AppearanceSettings, AuthResponse, GameplaySettings, ProfileBackground, ProfileSong, User } from '@/types/user.types';
import { apiFetch } from './apiFetch';

export async function updateAppearance(data: AppearanceSettings): Promise<AuthResponse> {
    const res = await apiFetch(`/users/appearance`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
    });

    if (!res.ok) {
        const error = await res.json().catch(() => null);
        throw new Error(error?.message || 'Unable to save appearance. Please try again.');
    }

    return res.json();
}

export async function updateGameplay(data: Partial<GameplaySettings>): Promise<AuthResponse> {
    const res = await apiFetch(`/users/gameplay`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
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

export async function updateProfile(data: UpdateProfileData): Promise<AuthResponse> {
    const res = await apiFetch(`/users/profile`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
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

export async function updateAvatar(data: UpdateAvatarData): Promise<AuthResponse> {
    const formData = new FormData();

    if (data.avatarFile) {
        formData.append('avatar', data.avatarFile);
    }

    if (data.avatarFrameURL !== undefined) {
        formData.append('avatarFrameURL', data.avatarFrameURL);
    }

    const res = await apiFetch(`/users/avatar`, {
        method: 'PATCH',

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

export async function updateBackground(data: UpdateBackgroundData): Promise<AuthResponse> {
    const res = await apiFetch(`/users/profile-background`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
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

export async function updateSong(data: UpdateSongData): Promise<AuthResponse> {
    const res = await apiFetch(`/users/song`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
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

export async function searchUsers(q: string, page: number, limit: number = 10): Promise<SearchUsersResponse> {
    const res = await apiFetch(
        `/users/search?q=${encodeURIComponent(q)}&page=${page}&limit=${limit}`);

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
    }

    return res.json();
}

type GetUserByIdResponse = {
    user: User;
};

export async function getUserById(id: string): Promise<GetUserByIdResponse> {
    const res = await apiFetch(`/users/profile/${id}`);

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
    }

    return res.json();
}
