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

export type ActiveSession = {
    device: string;
    createdAt: string;
    expiresAt: string;
    isCurrent: boolean;
};

export async function getActiveSessions(signal: AbortSignal): Promise<{ sessions: ActiveSession[] } | { retryAfterMs: number }> {
    const response = await apiFetch('/auth/sessions', { signal });
    if (response.status === 429) {
        const seconds = Number(response.headers.get('Retry-After'));
        return { retryAfterMs: seconds > 0 && seconds <= 60 ? seconds * 1000 : 10_000 };
    }
    if (!response.ok) throw new Error('Could not load active sessions.');
    return response.json();
}

async function endSessions(path: '/auth/logout' | '/auth/logout-all') {
    const response = await apiFetch(path, { method: 'POST' });
    if (!response.ok && response.status !== 401) throw new Error('Could not sign out. Please try again.');
}

export function logout() {
    return endSessions('/auth/logout');
}

export function logoutAll() {
    return endSessions('/auth/logout-all');
}

export class AuthError extends Error {
    readonly status: number;

    constructor(message: string, status: number) {
        super(message);
        this.status = status;
    }
}
