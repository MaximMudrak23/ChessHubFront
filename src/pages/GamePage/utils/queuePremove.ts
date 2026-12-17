import { socket } from '@/socket/socket';
import { useGameStore } from '@/store/gameStore';
import { selectPremoveMode } from '@/store/gameplayPreferencesStore';
import { useUserStore } from '@/store/userStore';
import { playSound } from '../components/ChessBoard/utils/lib/playSound';
import type { Premove } from './premoves';

export function canQueuePremove(gameId: string | null) {
    const game = useGameStore.getState();
    const account = useUserStore.getState();
    const waiting = game.currentTurn === 'white' ? 'black' : 'white';
    return Boolean(gameId && game.gameId === gameId && game.isActive && game.gameStatus === 'playing' &&
        game.selectedPly === null && !game.variation && !game.isMovePending && account.user && account.isAuth &&
        game.players?.[waiting].userId === account.user.id && selectPremoveMode(account) !== 'off' &&
        socket.connected && game.serverRevision !== null);
}

export function queuePremove(gameId: string, move: Premove) {
    if (!canQueuePremove(gameId)) return false;
    const game = useGameStore.getState();
    const moves = selectPremoveMode(useUserStore.getState()) === 'single' ? [move] : [...game.premoves, move];
    useGameStore.setState({ premoves: moves });
    playSound('premove');
    socket.emit('game:premoves', { gameId, version: game.serverRevision, moves }, (accepted: boolean) => {
        if (!accepted && useGameStore.getState().premoves === moves) {
            useGameStore.setState({ premoves: [] });
        }
    });
    return true;
}

export function cancelPremoves() {
    const game = useGameStore.getState();
    if (!game.premoves.length) return;
    useGameStore.setState({ premoves: [] });
    if (socket.connected) socket.emit('game:premoves', { gameId: game.gameId, moves: [] });
}
