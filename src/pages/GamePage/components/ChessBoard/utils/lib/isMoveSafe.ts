import type { PieceType, Square } from '../types/chess.types';
import { getPieceSide } from './getPiece';
import { isKingInCheck } from './isKingInCheck';

export function isMoveSafe(piece: PieceType, pieces: PieceType[], targetSquare: Square) {
    const side = getPieceSide(piece);
    // A legal diagonal pawn move to an empty square removes the pawn beside it.
    const enPassant = piece.piece[1] === 'p' && piece.square[0] !== targetSquare[0] &&
        !pieces.some(p => p.square === targetSquare);
    const capturedSquare = enPassant ? targetSquare[0] + piece.square[1] : targetSquare;
    const nextPieces = pieces.filter(p => p.square !== capturedSquare)
        .map(p => p.id === piece.id ? { ...p, square: targetSquare } : p);
    return !isKingInCheck(nextPieces, side);
}