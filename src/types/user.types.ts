import type { BACKGROUNDS, BOARDS, CHESS_PIECES } from '@/constants/paths';
import type { GameRatings } from './gameMode.types';

export type IconType = { title: string; iconURL: string; }
export type BoardTheme = keyof typeof BOARDS;
export type PieceSet = keyof typeof CHESS_PIECES;
export type MenuBackground = keyof typeof BACKGROUNDS;
export type PieceDisplayMode = 'missing-pieces' | 'net-difference';
export type AnnotationClearMode = 'outside-click' | 'clicks-and-moves';
export type AnnotationStyle = 'chess-com' | 'lichess';
export type PremoveMode = 'off' | 'single' | 'unlimited';
export type SquareHoverMode = 'always' | 'while-dragging' | 'off';
export type UserRole = 'user' | 'admin';
export type ProfileBackground = {
    type: 'image' | 'video';
    url: string;
}
export type ProfileSong = {
    songName: string;
    songAuthor: string;
    songURL: string;
    songAvatarURL: string;
}

export type User = {
    id: string;
    isBot?: boolean;
    name: string;
    email: string;
    elo: number;
    ratings?: GameRatings;
    role: UserRole;
    userIcons?: IconType[];
    description?: string;
    avatarURL?: string
    avatarFrameURL?: string;
    unlockedFrames: string[];
    unlockedProfileBackgrounds: ProfileBackground[];
    unlockedProfileSongs: ProfileSong[];
    profileBackground?: ProfileBackground;
    profileSong?: ProfileSong;
    boardTheme: string;
    pieceSet: string;
    menuBackground: string;
    pieceDisplayMode?: PieceDisplayMode;
    annotationClearMode?: AnnotationClearMode;
    annotationStyle?: AnnotationStyle;
    premoveMode?: PremoveMode;
    squareHoverMode?: SquareHoverMode;
}

export type AppearanceSettings = Pick<User, 'boardTheme' | 'pieceSet' | 'menuBackground'>;
export type GameplaySettings = Required<Pick<User,
    'pieceDisplayMode' | 'annotationClearMode' | 'annotationStyle' | 'squareHoverMode' | 'premoveMode'
>>;

export type AuthResponse = {
    user: User;
    token: string;
}
