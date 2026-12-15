import s from './styles.module.scss'
import BoardGrid from './components/BoardGrid'
import BoardArrows from './components/BoardArrows'
import BoardResult from './components/BoardResult'
import ChessPieces from './components/ChessPieces'
import GameResult from './components/GameResult'
import PromotionPicker from './components/PromotionPicker'
import useChessBoard from './hooks/useChessBoard'
import type { Side } from '../../utils/types/game.types'
import type { PieceType, PieceCode, Square, PromotionPiece } from './utils/types/chess.types'
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameStore } from '@/store/gameStore';
import { selectAnnotationClearMode, selectAnnotationStyle, selectSquareHoverMode } from '@/store/gameplayPreferencesStore';
import { useUserStore } from '@/store/userStore';
import { cancelPremoves } from '../../utils/queuePremove';
import { isAnimatedGameResult, useGameResult } from '../../hooks/useGameResult';

type Props = {
    interactionKey: string;
    canInteract: boolean;
    analysisMode: boolean;
    analysisMate: boolean;
    animationPieces?: PieceType[];
    perspective: Side;
    currentUserSide: Side | null;
    currentTurn: Side;
    winnerSide: Side | null;
    showBoardResult: boolean;
    pieces: PieceType[];
    lastMove: {
        piece: PieceCode;
        from: Square;
        to: Square;
    } | null;
}

export default function ChessBoard(props: Props) {
    const gameStatus = useGameStore(s => s.gameStatus);
    const result = useGameResult();
    return (
        <div className={s.chess_board}>
            <GameResult
                isOpen={result.isOpen}
                onClose={result.close}
                gameStatus={gameStatus}
                winnerSide={props.winnerSide}
                currentUserSide={props.currentUserSide}
            />
            <BoardPosition {...props} />
        </div>
    );
}

function BoardPosition(props: Props) {
    const boardRef = useRef<HTMLDivElement | null>(null);
    const clearOnClickOrMove = useUserStore(selectAnnotationClearMode) === 'clicks-and-moves';
    const annotationStyle = useUserStore(selectAnnotationStyle);
    const squareHoverMode = useUserStore(selectSquareHoverMode);
    const [annotationsRevision, setAnnotationsRevision] = useState(0);
    const [markedSquares, setMarkedSquares] = useState<Square[]>([]);
    const clearAnnotations = useCallback(() => {
        setMarkedSquares([]);
        setAnnotationsRevision(revision => revision + 1);
    }, []);
    const toggleMarkedSquare = useCallback((square: Square) => {
        setMarkedSquares(current => current.includes(square)
            ? current.filter(marked => marked !== square)
            : [...current, square]);
    }, []);

    const {
        displayedPieces,
        premoving,
        premoves,
        selectedPieceID,
        selectPiece,
        movePiece,
        availableMoves,
        isCheck,
        gameStatus,
        clearSelection,
        pendingPromotion,
        cancelPromotion,
        choosePromotion,
    } = useChessBoard(
        props.currentUserSide,
        props.currentTurn,
        props.pieces,
        props.lastMove,
        props.interactionKey,
        props.analysisMode,
        clearOnClickOrMove ? clearAnnotations : undefined,
    );

    const previewWinner = useGameStore(s => s.selectedPly === null ? s.previewMateWinner : null);
    const mateWinner = props.analysisMate ? (props.currentTurn === 'white' ? 'black' : 'white') : previewWinner;
    const reason = mateWinner ? 'checkmate' : gameStatus;
    const winner = mateWinner ?? props.winnerSide;
    const showResultAnimation = (props.showBoardResult || !!mateWinner) && isAnimatedGameResult(reason);
    const checkedSquare = isCheck && !showResultAnimation
        ? props.pieces.find(piece => piece.piece === (props.currentTurn === 'white' ? 'wk' : 'bk'))?.square
        : undefined;
    
    function handleSquareClick(e: React.MouseEvent, square: Square) {
        e.stopPropagation();
        if (e.ctrlKey || e.metaKey) {
            toggleMarkedSquare(square);
            return;
        }
        
        const moved = movePiece(square);
        if (!moved) { clearSelection(); }
    }
    
    useEffect(() => {
        function clearAnnotationsAndSelection() {
            clearSelection();
            clearAnnotations();
        }

        function handleDocumentClick(e: MouseEvent) {
            const board = boardRef.current;
            if (!board || e.button !== 0 || !(e.target instanceof Node)) return;

            if (!board.contains(e.target)) {
                clearAnnotationsAndSelection();
            } else if (clearOnClickOrMove && !e.ctrlKey && !e.metaKey) {
                clearAnnotations();
            }
        }

        function handleKeyDown(e: KeyboardEvent) {
            if (e.key === 'Escape') clearAnnotationsAndSelection();
        }

        document.addEventListener('click', handleDocumentClick, clearOnClickOrMove);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('click', handleDocumentClick, clearOnClickOrMove);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [clearAnnotations, clearOnClickOrMove, clearSelection]);

    useEffect(() => {
        if (!clearOnClickOrMove) return;

        return useGameStore.subscribe((game, previous) => {
            if (game.gameId !== previous.gameId) return;

            if (game.viewRevision !== previous.viewRevision) {
                clearAnnotations();
                return;
            }

            if (game.latestPly <= previous.latestPly) return;

            const move = game.lastMove;
            const confirmedPreview = previous.isMovePending &&
                game.latestPly === previous.latestPly + 1 && game.currentTurn === previous.currentTurn &&
                move && previous.lastMove?.piece === move.piece &&
                previous.lastMove.from === move.from && previous.lastMove.to === move.to;
            if (!confirmedPreview) clearAnnotations();
        });
    }, [clearAnnotations, clearOnClickOrMove]);

    const [hoveredSquare, setHoveredSquare] = useState<Square | null>(null);
    const hoveredSquareRef = useRef<Square | null>(null);
    const [isDraggingPiece, setIsDraggingPiece] = useState(false);
    const showHoverOutline = squareHoverMode === 'always' || (squareHoverMode === 'while-dragging' && isDraggingPiece);
    
    function handleBoardMouseMove(e: React.MouseEvent) {
        if (!boardRef.current) return;

        const rect = boardRef.current.getBoundingClientRect();

        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const size = rect.width / 8;

        const col = Math.floor(x / size);
        const row = Math.floor(y / size);

        if (col < 0 || col >= 8 || row < 0 || row >= 8) {
            hoveredSquareRef.current = null;
            setHoveredSquare(null);
            return;
        }

        const realCol = props.perspective === 'black' ? 7 - col : col;
        const realRow = props.perspective === 'black' ? 7 - row : row;

        const square = `${'abcdefgh'[realCol]}${8 - realRow}` as Square;

        hoveredSquareRef.current = square;
        setHoveredSquare(square);
    }

    function handleBoardMouseLeave() {
        hoveredSquareRef.current = null;
        setHoveredSquare(null);
    }

    const promotionPieces: readonly PromotionPiece[] = [
        'q',
        'r',
        'b',
        'n',
    ];

    return (
        <div
            data-chess-board
            className={s.board_position}
            ref={boardRef}
            onPointerDownCapture={event => {
                if (event.button !== 2 || props.analysisMode || (!premoves.length && !(premoving && pendingPromotion))) return;
                event.preventDefault();
                event.stopPropagation();
                cancelPremoves();
                clearSelection();
                cancelPromotion();
            }}
            onMouseMove={handleBoardMouseMove}
            onMouseLeave={handleBoardMouseLeave}
        >
            <BoardGrid
                perspective={props.perspective}
                selectedPieceID={selectedPieceID}
                availableMoves={availableMoves}
                lastMove={props.lastMove}
                markedSquares={[
                    ...(annotationStyle === 'chess-com' ? markedSquares : []),
                    ...(premoving ? premoves.map(move => move.targetSquare) : []),
                ]}
                checkedSquare={checkedSquare}
                pieces={displayedPieces}
                onSquareClick={handleSquareClick}
                hoveredSquare={showHoverOutline ? hoveredSquare : null}
            />
            <ChessPieces
                pieces={displayedPieces}
                perspective={props.perspective}
                selectedPieceID={selectedPieceID}
                selectPiece={selectPiece}
                onSquareClick={handleSquareClick}
                movePiece={movePiece}
                hoveredSquareRef={hoveredSquareRef}
                onDragChange={setIsDraggingPiece}
                currentUserSide={props.analysisMode ? props.currentTurn : props.currentUserSide}
                canInteract={props.canInteract || premoving}
                premoveTargets={premoving ? availableMoves : []}
                previewingPremoves={premoving && premoves.length > 0}
                animationPieces={props.animationPieces}
                interactionKey={props.interactionKey}
            />
            <BoardArrows
                key={annotationsRevision}
                boardRef={boardRef}
                perspective={props.perspective}
                interactionKey={props.interactionKey}
                annotationStyle={annotationStyle}
                markedSquares={markedSquares}
                onToggleSquare={toggleMarkedSquare}
            />
            {showResultAnimation && winner && (
                <BoardResult
                    key={reason}
                    reason={reason}
                    winnerSide={winner}
                    showWinner={!props.analysisMate}
                    pieces={props.pieces}
                    perspective={props.perspective}
                />
            )}
            {pendingPromotion && (
                <PromotionPicker
                    side={pendingPromotion.side}
                    square={pendingPromotion.targetSquare}
                    perspective={props.perspective}
                    pieces={promotionPieces}
                    onSelect={choosePromotion}
                    onClose={cancelPromotion}
                />
            )}
        </div>
    )
}
