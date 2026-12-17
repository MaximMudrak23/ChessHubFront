const DEFAULT_API_ORIGIN = 'http://localhost:3000';

export function resolveApiOrigin(value: string | undefined) {
    const url = new URL(value?.trim() || DEFAULT_API_ORIGIN);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
        url.pathname !== '/' || url.search || url.hash || !/^[a-z0-9.:[\]-]+$/i.test(url.host)) {
        throw new Error('VITE_API_URL must be an HTTP(S) origin without a path, credentials, query, or fragment.');
    }
    return url.origin;
}
