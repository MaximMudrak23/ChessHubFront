import { apiFetch } from './apiFetch'
import type { User } from '@/types/user.types'
import type { EngineType } from '@/constants/engineConfig'

export async function getAdminUsers(): Promise<{ users: User[] }> {
    const res = await apiFetch(`/admin/users`);

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
    }

    return res.json();
}

export async function deleteAdminUser(id: string) {
    const res = await apiFetch(`/admin/users/${id}`, { method: 'DELETE' });

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
    }

    return res.json();
}

type AdminKey = {
    _id: string;
    code: string;
    createdAt: string;
    updatedAt: string;
};

export async function getAdminKeys(): Promise<{ keys: AdminKey[] }> {
    const res = await apiFetch(`/admin/keys`);

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
    }

    return res.json();
}

export async function createAdminKey(): Promise<{ key: AdminKey }> {
    const res = await apiFetch(`/admin/keys`, { method: 'POST' });

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
    }

    return res.json();
}

export async function deleteAdminKey(id: string) {
    const res = await apiFetch(`/admin/keys/${id}`, { method: 'DELETE' });

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
    }

    return res.json();
}

export type CreateBotData = {
    name: string;
    engine: EngineType;
    skillLevel: number;
    avatarFile?: File;
};

export async function createAdminBot(data: CreateBotData): Promise<{ message: string; bot: AdminBot }> {
    const formData = new FormData();
    formData.append('name', data.name);
    formData.append('engine', data.engine);
    formData.append('skillLevel', String(data.skillLevel));

    if (data.avatarFile) {
        formData.append('avatar', data.avatarFile);
    }

    const res = await apiFetch(`/admin/bots`, {
        method: 'POST',

        body: formData,
    });

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
    }

    return res.json();
}

type UpdateBotData = {
    name?: string;
    avatarFile?: File;
};

export async function updateAdminBot(id: string, data: UpdateBotData): Promise<{ message: string; bot: AdminBot }> {
    const formData = new FormData();

    if (data.name !== undefined) {
        formData.append('name', data.name);
    }

    if (data.avatarFile) {
        formData.append('avatar', data.avatarFile);
    }

    const res = await apiFetch(`/admin/bots/${id}`, {
        method: 'PATCH',

        body: formData,
    });

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
    }

    return res.json();
}

export type AdminBot = {
    id: string;
    isBot: true;
    botType: 'classic';
    name: string;
    description?: string;
    avatarURL?: string;
    avatarFrameURL?: string;
    userIcons?: { title: string; iconURL: string }[];
    profileBackground?: any;
    profileSong?: any;
    elo: number;
    engine: EngineType;
    skillLevel: number;
    pgnFiles: string[];
    status: 'idle' | 'searching' | 'playing' | 'disabled';
};

export async function getAdminBots(): Promise<{ bots: AdminBot[] }> {
    const res = await apiFetch(`/admin/bots`);

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
    }

    return res.json();
}

export async function deleteAdminBot(id: string) {
    const res = await apiFetch(`/admin/bots/${id}`, { method: 'DELETE' });

    if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
    }

    return res.json();
}

export async function disableAdminBot(id: string) {
    const res = await apiFetch(`/admin/bots/${id}/disable`, { method: 'PATCH' });

    if (!res.ok) {
        throw new Error('Failed to disable bot');
    }

    return res.json();
}

export async function activateAdminBot(id: string) {
    const res = await apiFetch(`/admin/bots/${id}/activate`, { method: 'PATCH' });

    if (!res.ok) {
        throw new Error('Failed to activate bot');
    }

    return res.json();
}
