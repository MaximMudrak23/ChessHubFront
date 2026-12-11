import type { Color, PieceType } from '../components/ChessBoard/utils/types/chess.types';
import type { Side } from './types/game.types';
import type { PieceDisplayMode } from '@/types/user.types';
import { DEFAULT_PIECE_DISPLAY_MODE } from '@/utils/pieceDisplayPreference';

const startingCounts = { p: 8, b: 2, n: 2, r: 2, q: 1 };
type MaterialPiece = keyof typeof startingCounts;
const pieceOrder = Object.keys(startingCounts) as MaterialPiece[];

export type MissingPieceGroup = { kind: MaterialPiece; color: Color; count: number };
export type MissingPieces = Record<Side, MissingPieceGroup[]>;

export function getMissingPieces(pieces: readonly PieceType[], mode: PieceDisplayMode = DEFAULT_PIECE_DISPLAY_MODE): MissingPieces {
    const missingByColor = { w: { ...startingCounts }, b: { ...startingCounts } };
    for (const { piece } of pieces) {
        if (piece[1] === 'k') continue;
        missingByColor[piece[0] as Color][piece[1] as MaterialPiece] -= 1;
    }

    if (mode === 'net-difference') {
        for (const kind of pieceOrder) {
            const sharedLoss = Math.max(0, Math.min(missingByColor.w[kind], missingByColor.b[kind]));
            missingByColor.w[kind] -= sharedLoss;
            missingByColor.b[kind] -= sharedLoss;
        }
    }

    function groupsFor(color: Color): MissingPieceGroup[] {
        return pieceOrder.flatMap(kind => {
            const count = missingByColor[color][kind];
            return count > 0 ? [{ kind, color, count }] : [];
        });
    }

    return { white: groupsFor('b'), black: groupsFor('w') };
}
