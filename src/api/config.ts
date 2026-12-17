import { resolveApiOrigin } from './apiOrigin';

export const API_URL = resolveApiOrigin(import.meta.env.VITE_API_URL);
