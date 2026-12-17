import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserStore } from '@/store/userStore';
import { watchMatchmaking } from '@/socket/watchMatchmaking';
import { playGameStartOnce } from '@/pages/GamePage/components/ChessBoard/utils/lib/playSound';

export default function MatchmakingWatcher() {
    const navigate = useNavigate();
    const userId = useUserStore(s => s.user?.id);
    const activeSessionVersion = useUserStore(s => s.isAuth ? s.sessionVersion : 0);

    useEffect(() => {
        if (!userId || !activeSessionVersion) return;

        return watchMatchmaking(userId, (gameId, announce) => {
            if (announce) playGameStartOnce(gameId);
            navigate(`/game/${gameId}`, { state: announce ? { matchFoundAt: Date.now() } : null });
        });
    }, [userId, activeSessionVersion, navigate]);

    return null;
}
