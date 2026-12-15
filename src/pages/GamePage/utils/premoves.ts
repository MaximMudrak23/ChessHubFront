import type { GameStore } from '@/store/gameStore';
import type { PieceCode, PieceType, PromotionPiece, Square } from '../components/ChessBoard/utils/types/chess.types';
import { canMovePiece } from '../components/ChessBoard/utils/lib/canMovePiece';

export type Premove = { pieceID: string; from: Square; targetSquare: Square; promotion?: PromotionPiece };

// The opponent can move a blocker, give check or enable a pawn capture.
// Only the server knows the actual position in which this will be played.
export function canPremove(piece: PieceType, pieces: PieceType[], target: Square) {
    const own = pieces.filter(p => p.piece[0] === piece.piece[0]);
    // A friendly piece may be captured before our turn, allowing a recapture.
    if (own.some(p => p.square === target && p.piece[1] === 'k')) return false;
    if (piece.piece[1] === 'p' && Math.abs(piece.square.charCodeAt(0) - target.charCodeAt(0)) === 1) {
        return Number(target[1]) - Number(piece.square[1]) === (piece.piece[0] === 'w' ? 1 : -1);
    }
    return canMovePiece(piece, own, target);
}

export function premoveHint(piece: PieceType, pieces: PieceType[], target: Square): 'move' | 'capture' | false {
    if (!canPremove(piece, pieces, target)) return false;

    const occupant = pieces.find(p => p.square === target);
    if (piece.piece[1] !== 'p') {
        return occupant && occupant.piece[1] !== 'k' && canMovePiece(piece, pieces, target) ? 'capture' : 'move';
    }
    if (piece.square[0] === target[0]) return 'move';
    if (occupant) return occupant.piece[1] === 'k' ? 'move' : 'capture';

    // Only a pawn that can advance two squares alongside ours enables en passant.
    const white = piece.piece[0] === 'w';
    if (piece.square[1] !== (white ? '5' : '4')) return 'move';
    const pawn = pieces.find(p => p.square === target[0] + (white ? '7' : '2') && p.piece === (white ? 'bp' : 'wp'));
    const adjacent = (target[0] + piece.square[1]) as Square;
    return pawn && canMovePiece(pawn, pieces, adjacent) ? 'capture' : 'move';
}

export function previewPremoves(pieces: PieceType[], moves: Premove[]) {
    let board = pieces;
    for (const { pieceID, from, targetSquare, promotion } of moves) {
        const moving = board.find(p => p.id === pieceID && p.square === from);
        if (!moving) break;
        const castle = moving.piece[1] === 'k' && Math.abs(from.charCodeAt(0) - targetSquare.charCodeAt(0)) === 2;
        const kingSide = targetSquare[0] === 'g';
        board = board.filter(p => p.square !== targetSquare).map(p => {
            if (p.id === pieceID) return {
                ...p, square: targetSquare, hasMoved: true,
                piece: promotion ? `${p.piece[0]}${promotion}` as PieceCode : p.piece,
            };
            if (castle && p.square === `${kingSide ? 'h' : 'a'}${from[1]}`) {
                return { ...p, square: `${kingSide ? 'f' : 'd'}${from[1]}` as Square, hasMoved: true };
            }
            return p;
        });
    }
    return board;
}

export function playedPremove(previous: GameStore, game: Pick<GameStore, 'gameId' | 'lastMove' | 'pieces'>, ply: number) {
    const head = previous.premoves[0];
    return Boolean(head && previous.gameId === game.gameId && ply === previous.latestPly + 2 &&
        game.lastMove?.from === head.from && game.lastMove.to === head.targetSquare &&
        game.pieces.some(p => p.id === head.pieceID && p.square === head.targetSquare &&
            (!head.promotion || p.piece[1] === head.promotion)));
}
