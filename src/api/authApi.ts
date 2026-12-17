import type { AuthResponse } from '@/types/user.types';
import { apiFetch } from './apiFetch';

async function authenticate(path: '/auth/login' | '/auth/register', body: object): Promise<AuthResponse> {
    const response = await apiFetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    }, false);
    if (!response.ok) throw new Error((await response.json()).message);
    return response.json();
}

export function login(login: string, password: string) {
    return authenticate('/auth/login', { login, password });
}

export function register(login: string, password: string, key: string) {
    return authenticate('/auth/register', { login, password, key });
}

export async function me(): Promise<AuthResponse> {
    const response = await apiFetch('/auth/me');
    if (!response.ok) {
        const { message } = await response.json();
        throw new AuthError(message, response.status);
    }
    return response.json();
}

export async function logout() {
    const response = await apiFetch('/auth/logout', { method: 'POST' });
    if (!response.ok && response.status !== 401) throw new Error('Could not sign out. Please try again.');
}

export class AuthError extends Error {
    readonly status: number;

    constructor(message: string, status: number) {
        super(message);
        this.status = status;
    }
}
