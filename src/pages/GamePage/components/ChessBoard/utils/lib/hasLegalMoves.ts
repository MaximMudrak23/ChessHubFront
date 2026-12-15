import type { BoardPosition } from '../../../../utils/moveNavigation';
import { isKingInCheck } from './isKingInCheck';
import { getPieceSide } from './getPiece';
import { getAvailableMoves } from './getAvaibleMoves';

export function hasLegalMoves({ pieces, currentTurn, lastMove }: BoardPosition) {
    const sidePieces = pieces.filter(p => getPieceSide(p) === currentTurn);

    return sidePieces.some(piece =>
        getAvailableMoves(piece, pieces, lastMove).length > 0
    );
}

export function isCheckmate(position: BoardPosition) {
    return isKingInCheck(position.pieces, position.currentTurn) && !hasLegalMoves(position);
}
