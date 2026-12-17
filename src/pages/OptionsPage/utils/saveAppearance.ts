import { updateAppearance } from '@/api/userApi';
import { getSocketSessionVersion } from '@/socket/socket';
import { useUserStore } from '@/store/userStore';
import type { AppearanceSettings } from '@/types/user.types';

export async function saveAppearance(settings: AppearanceSettings) {
    const { user, isAuth } = useUserStore.getState();
    if (!user || !isAuth) throw new Error('Please sign in to save your appearance.');

    const session = getSocketSessionVersion();
    const isCurrentSession = () => {
        const current = useUserStore.getState();
        return current.user?.id === user.id && getSocketSessionVersion() === session;
    };

    try {
        const response = await updateAppearance(settings);
        if (!isCurrentSession()) return false;

        useUserStore.getState().setUser(response.user);
        useUserStore.getState().setBackgroundOverride(null);
        return true;
    } catch (error) {
        if (!isCurrentSession()) return false;
        throw error;
    }
}
