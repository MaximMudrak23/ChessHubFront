import type { PieceDisplayMode } from '@/types/user.types';

export const DEFAULT_PIECE_DISPLAY_MODE: PieceDisplayMode = 'missing-pieces';

export function getPieceDisplayMode(value?: PieceDisplayMode): PieceDisplayMode {
    return value === 'net-difference' ? value : DEFAULT_PIECE_DISPLAY_MODE;
}
