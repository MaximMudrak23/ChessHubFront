import { io } from 'socket.io-client';
import { API_URL } from '@/api/config';
import { useUserStore } from '@/store/userStore';
import { useGameStore } from '@/store/gameStore';
import { useMatchmakingStore } from '@/store/matchmakingStore';
import type { GameRatings } from '@/types/gameMode.types';

export const socket = io(API_URL, {
    autoConnect: false,
    withCredentials: true,
});

export function getSocketSessionVersion() {
    return useUserStore.getState().sessionVersion;
}

function updateSession() {
    const { user } = useUserStore.getState();
    socket.disconnect();
    // Buffered packets belong to the previous authenticated session.
    socket.sendBuffer = [];
    socket.receiveBuffer = [];
    socket.auth = user ? { userId: user.id } : {};

    if (user) socket.connect();
}

useUserStore.subscribe((state, previous) => {
    if (state.sessionVersion === previous.sessionVersion) return;

    useGameStore.getState().clearGame();
    if (state.user?.id !== previous.user?.id) {
        useMatchmakingStore.getState().clearMatchmaking();
    }
    updateSession();
});

function requireLogin() {
    if (useUserStore.getState().isAuth) useUserStore.getState().logout();
}

socket.on('connect_error', error => {
    if (error.message === 'Unauthorized') requireLogin();
});

socket.on('user:ratings:update', (ratings: GameRatings) => useUserStore.getState().setRatings(ratings));

socket.on('disconnect', reason => {
    if (reason === 'io server disconnect') {
        requireLogin();
    }
});

// Also covers importing this module after authentication has already completed.
updateSession();
