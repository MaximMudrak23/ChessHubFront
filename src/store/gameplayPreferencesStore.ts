import type { AnnotationClearMode, AnnotationStyle, GameplaySettings, PremoveMode, SquareHoverMode, User } from '@/types/user.types';

export type GameplayPreferencesState = {
    pendingGameplay: Partial<GameplaySettings>;
    gameplayErrors: Partial<Record<keyof GameplaySettings, string>>;
};

export function selectAnnotationClearMode(state: GameplayPreferencesState & { user: User | null }): AnnotationClearMode {
    const mode = state.pendingGameplay.annotationClearMode ?? state.user?.annotationClearMode;
    return mode === 'clicks-and-moves' ? mode : 'outside-click';
}

export function selectAnnotationStyle(state: GameplayPreferencesState & { user: User | null }): AnnotationStyle {
    const style = state.pendingGameplay.annotationStyle ?? state.user?.annotationStyle;
    return style === 'lichess' ? 'lichess' : 'chess-com';
}

export function selectSquareHoverMode(state: GameplayPreferencesState & { user: User | null }): SquareHoverMode {
    const mode = state.pendingGameplay.squareHoverMode ?? state.user?.squareHoverMode;
    return mode === 'while-dragging' || mode === 'off' ? mode : 'always';
}

export function selectPremoveMode(state: GameplayPreferencesState & { user: User | null }): PremoveMode {
    const mode = state.pendingGameplay.premoveMode ?? state.user?.premoveMode;
    return mode === 'off' || mode === 'unlimited' ? mode : 'single';
}
