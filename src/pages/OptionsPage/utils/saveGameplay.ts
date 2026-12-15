import { updateGameplay } from '@/api/userApi';
import { getSocketSessionVersion } from '@/socket/socket';
import { selectAnnotationClearMode, selectAnnotationStyle, selectPremoveMode, selectSquareHoverMode } from '@/store/gameplayPreferencesStore';
import { selectPieceDisplayMode, useUserStore } from '@/store/userStore';
import type { GameplaySettings } from '@/types/user.types';

const SAVE_ERROR = 'Unable to save gameplay settings. Please try again.';
const selectors = {
    pieceDisplayMode: selectPieceDisplayMode,
    annotationClearMode: selectAnnotationClearMode,
    annotationStyle: selectAnnotationStyle,
    premoveMode: selectPremoveMode,
    squareHoverMode: selectSquareHoverMode,
};

export async function saveGameplay<Field extends keyof GameplaySettings>(
    field: Field,
    value: GameplaySettings[Field],
): Promise<void> {
    const state = useUserStore.getState();
    const { user, token } = state;
    if (!user || !token || state.pendingGameplay[field] || selectors[field](state) === value) return;

    const session = getSocketSessionVersion();
    const isCurrentSession = () => {
        const current = useUserStore.getState();
        return current.user?.id === user.id && current.token === token && getSocketSessionVersion() === session;
    };

    useUserStore.setState({
        pendingGameplay: { ...state.pendingGameplay, [field]: value },
        gameplayErrors: { ...state.gameplayErrors, [field]: undefined },
    });
    try {
        const { user: savedUser } = await updateGameplay(token, { [field]: value });
        const current = useUserStore.getState();
        if (!current.user || !isCurrentSession()) return;
        if (savedUser?.id !== user.id || savedUser[field] !== value) throw new Error(SAVE_ERROR);

        // The response can predate a concurrent save of the other setting.
        useUserStore.setState({
            user: { ...current.user, [field]: savedUser[field] },
            pendingGameplay: { ...current.pendingGameplay, [field]: undefined },
        });
    } catch (error) {
        if (!isCurrentSession()) return;
        useUserStore.setState(current => ({
            pendingGameplay: { ...current.pendingGameplay, [field]: undefined },
            gameplayErrors: {
                ...current.gameplayErrors,
                [field]: error instanceof Error ? error.message : SAVE_ERROR,
            },
        }));
    }
}
