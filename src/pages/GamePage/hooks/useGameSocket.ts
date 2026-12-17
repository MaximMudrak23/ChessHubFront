import { useEffect, useMemo, useState } from 'react';

import { socket, getSocketSessionVersion } from '@/socket/socket';
import { isObjectId, subscribeToSocketState } from '@/socket/subscribeToSocketState';
import { useGameStore } from '@/store/gameStore';
import { useUserStore } from '@/store/userStore';
import { getGameById } from '@/api/gameApi';
import { mapServerGameToClientGame, type ServerGame } from '@/utils/mapServerGameToClientGame';

export function useGameSocket(gameId?: string) {
    const setGame = useGameStore(s => s.setGame);
    const activeSessionVersion = useUserStore(s => s.isAuth ? s.sessionVersion : 0);
    const userId = useUserStore(s => s.user?.id);
    const subscription = useMemo(() => ({ gameId, activeSessionVersion, userId }), [gameId, activeSessionVersion, userId]);
    const [loadedSubscription, setLoadedSubscription] = useState<typeof subscription | null>(null);

    useEffect(() => {
        if (!gameId || !isObjectId(gameId)) return;
        const session = getSocketSessionVersion();
        function resetPremoves() {
            if (useGameStore.getState().gameId === gameId) useGameStore.setState({ premoves: [] });
        }
        socket.on('disconnect', resetPremoves);
        const unsubscribe = subscribeToSocketState<ServerGame>({
            event: 'game:update',
            join: () => { socket.emit('game:join', gameId); },
            leave: () => { socket.emit('game:leave', gameId); },
            loadSnapshot: async () => (await getGameById(gameId)).game,
            getSnapshotVersion: () => useGameStore.getState().revision,
            accepts: game => String(game._id) === gameId,
            onUpdate: game => {
                setGame(mapServerGameToClientGame(game));
                setLoadedSubscription(subscription);
            },
        });

        return () => {
            socket.off('disconnect', resetPremoves);
            resetPremoves();
            unsubscribe();
            const game = useGameStore.getState();
            const isParticipant = game.players && Object.values(game.players).some(player => player.userId === userId);
            if (session === getSocketSessionVersion() && game.gameId === gameId && !isParticipant) {
                game.clearGame();
            }
        };
    }, [gameId, activeSessionVersion, userId, setGame, subscription]);

    return loadedSubscription === subscription;
}
