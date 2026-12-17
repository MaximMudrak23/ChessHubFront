import { API_URL } from './config';
import { useUserStore } from '@/store/userStore';

export async function apiFetch(path: string, options: RequestInit = {}, sessionBound = true) {
    const { user, sessionVersion } = useUserStore.getState();
    const headers = new Headers(options.headers);
    if (options.method && !['GET', 'HEAD', 'OPTIONS'].includes(options.method)) {
        headers.set('X-ChessHub-Request', '1');
    }
    if (sessionBound && user) headers.set('X-ChessHub-User', user.id);

    const response = await fetch(`${API_URL}${path}`, { ...options, headers, credentials: 'include' });
    const current = useUserStore.getState();
    if (response.status === 401 && sessionBound && user && current.sessionVersion === sessionVersion) {
        current.logout();
    }
    return response;
}
