export type GameMode = 'bullet' | 'blitz' | 'rapid';

export type GameRatings = Record<GameMode, number>;

export const DEFAULT_GAME_MODE: GameMode = 'rapid';
export const INITIAL_GAME_RATING = 1000;
