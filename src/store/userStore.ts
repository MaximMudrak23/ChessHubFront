import { create } from "zustand";
import type { PieceDisplayMode, User } from "@/types/user.types";
import type { BACKGROUNDS } from '@/constants/paths';
import { getPieceDisplayMode } from '@/utils/pieceDisplayPreference';

type UserStore = {
    user: User | null;
    token: string | null;
    isAuth: boolean;
    isLoading: boolean;
    backgroundOverride: keyof typeof BACKGROUNDS | null;
    pendingPieceDisplayMode: PieceDisplayMode | null;
    pieceDisplayError: string | null;

    setAuth: (user: User, token: string) => void;
    setUser: (user: User) => void;
    setBackgroundOverride: (background: keyof typeof BACKGROUNDS | null) => void;
    finishLoading: () => void;
    logout: () => void;
}

export const useUserStore = create<UserStore>(set => ({
    user: null,
    token: null,
    isAuth: false,
    isLoading: true,
    backgroundOverride: null,
    pendingPieceDisplayMode: null,
    pieceDisplayError: null,

    setAuth: (user, token) => set(state => ({
        user,
        token,
        isAuth: true,
        backgroundOverride: null,
        ...(state.user?.id !== user.id || state.token !== token ? {
            pendingPieceDisplayMode: null,
            pieceDisplayError: null,
        } : {}),
    })),

    setUser: (user) => set(state => {
        if (!state.user || state.user.id !== user.id) return state;

        const { role, pieceDisplayMode } = state.user;
        // A response from a different profile update may predate a gameplay save.
        if (user.role === role && user.pieceDisplayMode === pieceDisplayMode) return { user };
        const nextUser: User = { ...user, role, pieceDisplayMode };
        if (pieceDisplayMode === undefined) delete nextUser.pieceDisplayMode;
        return { user: nextUser };
    }),
    setBackgroundOverride: backgroundOverride => set({backgroundOverride}),

    finishLoading: () => set({
        isLoading: false,
    }),

    logout: () => set({
        user: null,
        token: null,
        isAuth: false,
        isLoading: false,
        backgroundOverride: null,
        pendingPieceDisplayMode: null,
        pieceDisplayError: null,
    }),
}));

export const selectPieceDisplayMode = (state: UserStore) =>
    state.pendingPieceDisplayMode ?? getPieceDisplayMode(state.user?.pieceDisplayMode);
