import { useNavigate } from "react-router-dom";
import { useMemo } from "react";
import { useUserStore } from '@/store/userStore'
import { useGameStore } from '@/store/gameStore'
import { useMatchmakingStore } from '@/store/matchmakingStore'
import { logout as endSession } from '@/api/authApi';
import { getSocketSessionVersion } from '@/socket/socket';
import { cancelSearch } from '@/api/gameApi';
import { SVG } from "@/constants/paths";

export function useHeaderOptions() {
    const navigate = useNavigate();
    
    const user = useUserStore(s => s.user);
    const isSearching = useMatchmakingStore(s => s.isSearching);

    const logout = useUserStore(s => s.logout);
    const clearGame = useGameStore(s => s.clearGame);
    const clearMatchmaking = useMatchmakingStore(s => s.clearMatchmaking);

    const options = useMemo(() => {
        const baseOptions = [
            {
                img: SVG.menuIcon,
                text: 'Main',
                onClick: () => navigate('/main'),
            },
            {
                img: SVG.profileIcon,
                text: 'Profile',
                onClick: () => {
                    if (!user) {
                        alert('I Can`t find your profile!');
                        return;
                    }

                    navigate(`/profile/${user.id}`);
                },
            },
            {
                img: SVG.searchIcon,
                text: 'Search',
                onClick: () => navigate('/search'),
            },
        ];

        if (user?.role === 'admin') {
            baseOptions.push({
                img: SVG.adminIcon,
                text: 'Admin',
                onClick: () => navigate('/admin'),
            });
        }

        baseOptions.push(
            {
                img: SVG.options,
                text: 'Options',
                onClick: () => navigate('/options'),
            },
            {
                img: SVG.logoutIcon,
                text: 'Logout',
                onClick: async () => {
                    const version = getSocketSessionVersion();
                    if (isSearching) await cancelSearch().catch(() => {});
                    if (version !== getSocketSessionVersion()) return;
                    try {
                        await endSession();
                        if (version !== getSocketSessionVersion()) return;
                        logout();
                        clearGame();
                        clearMatchmaking();
                        navigate('/');
                    } catch (error) {
                        alert(error instanceof Error ? error.message : 'Could not sign out');
                    }
                },
            }
        );

        return baseOptions;
    }, [navigate, user, isSearching, logout, clearGame, clearMatchmaking]);

    return options;
}
