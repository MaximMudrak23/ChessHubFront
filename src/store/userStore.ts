import { create } from "zustand";
import type { User } from "@/types/user.types";
import type { GameRatings } from '@/types/gameMode.types';
import type { BACKGROUNDS } from '@/constants/paths';
import { getPieceDisplayMode } from '@/utils/pieceDisplayPreference';
import type { GameplayPreferencesState } from './gameplayPreferencesStore';

type UserStore = GameplayPreferencesState & {
    user: User | null;
    token: string | null;
    isAuth: boolean;
    isLoading: boolean;
    backgroundOverride: keyof typeof BACKGROUNDS | null;

    setAuth: (user: User, token: string) => void;
    setUser: (user: User) => void;
    setRatings: (ratings: GameRatings) => void;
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
    pendingGameplay: {},
    gameplayErrors: {},

    setAuth: (user, token) => set(state => ({
        user,
        token,
        isAuth: true,
        backgroundOverride: null,
        ...(state.user?.id !== user.id || state.token !== token ? {
            pendingGameplay: {},
            gameplayErrors: {},
        } : {}),
    })),

    setUser: (user) => set(state => {
        if (!state.user || state.user.id !== user.id) return state;

        const { role, pieceDisplayMode, annotationClearMode, annotationStyle, squareHoverMode, premoveMode } = state.user;
        // A response from a different profile update may predate a gameplay save.
        if (user.role === role && user.pieceDisplayMode === pieceDisplayMode &&
            user.annotationClearMode === annotationClearMode && user.annotationStyle === annotationStyle &&
            user.squareHoverMode === squareHoverMode && user.premoveMode === premoveMode) return { user };
        const nextUser: User = { ...user, role, pieceDisplayMode, annotationClearMode, annotationStyle, squareHoverMode, premoveMode };
        if (pieceDisplayMode === undefined) delete nextUser.pieceDisplayMode;
        if (annotationClearMode === undefined) delete nextUser.annotationClearMode;
        if (annotationStyle === undefined) delete nextUser.annotationStyle;
        if (premoveMode === undefined) delete nextUser.premoveMode;
        if (squareHoverMode === undefined) delete nextUser.squareHoverMode;
        return { user: nextUser };
    }),
    setBackgroundOverride: backgroundOverride => set({backgroundOverride}),
    setRatings: ratings => set(state => state.user ? { user: { ...state.user, ratings, elo: ratings.rapid } } : state),

    finishLoading: () => set({
        isLoading: false,
    }),

    logout: () => set({
        user: null,
        token: null,
        isAuth: false,
        isLoading: false,
        backgroundOverride: null,
        pendingGameplay: {},
        gameplayErrors: {},
    }),
}));

export const selectPieceDisplayMode = (state: UserStore) =>
    state.pendingGameplay.pieceDisplayMode ?? getPieceDisplayMode(state.user?.pieceDisplayMode);
