import { updateGameplay } from '@/api/userApi';
import { getSocketSessionVersion } from '@/socket/socket';
import { selectPieceDisplayMode, useUserStore } from '@/store/userStore';
import type { PieceDisplayMode } from '@/types/user.types';

const SAVE_ERROR = 'Unable to save gameplay settings. Please try again.';

export async function saveGameplay(mode: PieceDisplayMode): Promise<void> {
    const state = useUserStore.getState();
    const { user, token, pendingPieceDisplayMode } = state;
    if (!user || !token || pendingPieceDisplayMode || selectPieceDisplayMode(state) === mode) return;

    const session = getSocketSessionVersion();
    const isCurrentSession = () => {
        const current = useUserStore.getState();
        return current.user?.id === user.id && current.token === token && getSocketSessionVersion() === session;
    };

    useUserStore.setState({ pendingPieceDisplayMode: mode, pieceDisplayError: null });
    try {
        const { user: savedUser } = await updateGameplay(token, mode);
        const currentUser = useUserStore.getState().user;
        if (!currentUser || !isCurrentSession()) return;
        if (savedUser?.id !== user.id || savedUser.pieceDisplayMode !== mode) throw new Error(SAVE_ERROR);

        useUserStore.setState({
            user: { ...currentUser, pieceDisplayMode: savedUser.pieceDisplayMode },
            pendingPieceDisplayMode: null,
        });
    } catch (error) {
        if (!isCurrentSession()) return;
        useUserStore.setState({
            pendingPieceDisplayMode: null,
            pieceDisplayError: error instanceof Error ? error.message : SAVE_ERROR,
        });
    }
}
