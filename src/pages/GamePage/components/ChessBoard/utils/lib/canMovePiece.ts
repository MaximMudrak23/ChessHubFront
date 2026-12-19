import type { PieceType, Square } from '../types/chess.types';
import { canMoveRook } from './moveRules/canMoveRook';
import { canMoveBishop } from './moveRules/canMoveBishop';
import { canMoveQueen } from './moveRules/canMoveQueen';
import { canMoveKnight } from './moveRules/canMoveKnight';
import { canMoveKing } from './moveRules/canMoveKing';
import { canMovePawn } from './moveRules/canMovePawn';

// Returns whether the piece can make the requested move.

export function canMovePiece(
    piece: PieceType,
    pieces: PieceType[],
    targetSquare: Square,
    lastMove?: { piece: string; from: Square; to: Square } | null
) {
    if (piece.square === targetSquare) return false;
    
    const pieceName = piece.piece[1];

    if (pieceName === 'p') return canMovePawn(piece, pieces, targetSquare, lastMove);
    if (pieceName === 'r') return canMoveRook(piece, pieces, targetSquare);
    if (pieceName === 'n') return canMoveKnight(piece, targetSquare);
    if (pieceName === 'b') return canMoveBishop(piece, pieces, targetSquare)
    if (pieceName === 'k') return canMoveKing(piece, pieces, targetSquare);
    if (pieceName === 'q') return canMoveQueen(piece, pieces, targetSquare);;
    
    return false;
}