import { useEffect, useId, useState } from 'react';
import type { RefObject } from 'react';
import clsx from 'clsx';
import type { AnnotationStyle } from '@/types/user.types';
import type { Side } from '../../../../utils/types/game.types';
import type { Square } from '../../utils/types/chess.types';
import { boardSize, coordsToSquare, squareToPosition } from '../../utils/lib/board';
import s from './styles.module.scss';

type Arrow = { from: Square; to: Square };

type Props = {
    boardRef: RefObject<HTMLDivElement | null>;
    perspective: Side;
    interactionKey: string;
    annotationStyle: AnnotationStyle;
    markedSquares: Square[];
    onToggleSquare: (square: Square) => void;
};

const SVG_CELL_SIZE = 100;
const SVG_BOARD_SIZE = SVG_CELL_SIZE * boardSize;
// Chessground measures these widths in 64ths of a square.
const LICHESS_ARROW_WIDTH = SVG_CELL_SIZE * 10 / 64;
const LICHESS_RING_WIDTH = SVG_CELL_SIZE * 4 / 64;

function squareCenter(square: Square, perspective: Side) {
    const { left, top } = squareToPosition(square, perspective);
    return {
        x: left * SVG_BOARD_SIZE / 100 + SVG_CELL_SIZE / 2,
        y: top * SVG_BOARD_SIZE / 100 + SVG_CELL_SIZE / 2,
    };
}

export default function BoardArrows({
    boardRef, perspective, interactionKey, annotationStyle, markedSquares, onToggleSquare,
}: Props) {
    const [arrows, setArrows] = useState<Arrow[]>([]);
    const [preview, setPreview] = useState<Arrow | null>(null);
    const markerId = useId();
    const isLichess = annotationStyle === 'lichess';
    const gestureKey = `${interactionKey}:${perspective}:${annotationStyle}`;
    const [previousGestureKey, setPreviousGestureKey] = useState(gestureKey);
    if (previousGestureKey !== gestureKey) {
        setPreviousGestureKey(gestureKey);
        setPreview(null);
    }

    useEffect(() => {
        const board = boardRef.current;
        if (!board) return;

        let start: Square | null = null;
        let pointerId: number | null = null;
        let movedFromStart = false;

        function getSquare(event: PointerEvent): Square | null {
            const rect = boardRef.current?.getBoundingClientRect();
            if (!rect) return null;
            const col = Math.floor((event.clientX - rect.left) / rect.width * boardSize);
            const row = Math.floor((event.clientY - rect.top) / rect.height * boardSize);
            if (col < 0 || col >= boardSize || row < 0 || row >= boardSize) return null;

            return perspective === 'black'
                ? coordsToSquare(boardSize - 1 - row, boardSize - 1 - col)
                : coordsToSquare(row, col);
        }

        function cancel() {
            start = null;
            setPreview(null);
            if (pointerId !== null && board?.hasPointerCapture(pointerId)) {
                board.releasePointerCapture(pointerId);
            }
            pointerId = null;
        }

        function down(event: PointerEvent) {
            if (event.button !== 2 || (event.buttons & 1) !== 0 || pointerId !== null) return;
            event.preventDefault();
            start = getSquare(event);
            if (!start) return;
            movedFromStart = false;
            pointerId = event.pointerId;
            board?.setPointerCapture(pointerId);
            if (isLichess) setPreview({ from: start, to: start });
        }

        function move(event: PointerEvent) {
            if (!start || event.pointerId !== pointerId) return;
            if ((event.buttons & 2) === 0) {
                cancel();
                return;
            }
            const to = getSquare(event);
            if (to !== start) movedFromStart = true;
            setPreview(to && (to !== start || isLichess) ? { from: start, to } : null);
        }

        function up(event: PointerEvent) {
            if (event.button !== 2 || !start || event.pointerId !== pointerId) return;
            const from = start;
            const to = getSquare(event);
            cancel();
            if (!to) return;
            if (to === from) {
                if (isLichess || !movedFromStart) onToggleSquare(to);
                return;
            }

            setArrows(current => current.some(arrow => arrow.from === from && arrow.to === to)
                ? current.filter(arrow => arrow.from !== from || arrow.to !== to)
                : [...current, { from, to }]);
        }

        function preventContextMenu(event: MouseEvent) {
            event.preventDefault();
        }

        function handleLostPointerCapture(event: PointerEvent) {
            // Document listeners can continue the gesture while the right button is held.
            if (event.pointerId === pointerId && (event.buttons & 2) === 0) cancel();
        }

        board.addEventListener('pointerdown', down, true);
        board.addEventListener('contextmenu', preventContextMenu);
        board.addEventListener('lostpointercapture', handleLostPointerCapture);
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up);
        document.addEventListener('pointercancel', cancel);
        window.addEventListener('blur', cancel);
        return () => {
            board.removeEventListener('pointerdown', down, true);
            board.removeEventListener('contextmenu', preventContextMenu);
            board.removeEventListener('lostpointercapture', handleLostPointerCapture);
            document.removeEventListener('pointermove', move);
            document.removeEventListener('pointerup', up);
            document.removeEventListener('pointercancel', cancel);
            window.removeEventListener('blur', cancel);
            if (pointerId !== null && board.hasPointerCapture(pointerId)) {
                board.releasePointerCapture(pointerId);
            }
        };
    }, [boardRef, perspective, interactionKey, isLichess, onToggleSquare]);

    const visibleArrows = preview && preview.from !== preview.to
        ? [...arrows.filter(arrow => arrow.from !== preview.from || arrow.to !== preview.to), preview]
        : arrows;
    const previewSquare = preview && preview.from === preview.to ? preview.to : null;
    const visibleCircles = previewSquare
        ? [...markedSquares.filter(square => square !== previewSquare), previewSquare]
        : markedSquares;

    return (
        <svg
            className={clsx(s.board_arrows, isLichess && s.lichess)}
            viewBox={`0 0 ${SVG_BOARD_SIZE} ${SVG_BOARD_SIZE}`}
            aria-hidden="true"
        >
            {isLichess && (
                <defs>
                    <marker id={markerId} orient="auto" overflow="visible" markerWidth={4} markerHeight={4} refX={2.05} refY={2}>
                        <polygon points="0,0 0,4 3,2" />
                    </marker>
                </defs>
            )}
            {isLichess && visibleCircles.map(square => {
                const { x, y } = squareCenter(square, perspective);
                const isPreview = square === previewSquare;

                return (
                    <circle
                        key={square}
                        cx={x}
                        cy={y}
                        r={(SVG_CELL_SIZE - LICHESS_RING_WIDTH) / 2}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={LICHESS_RING_WIDTH * (isPreview ? 0.75 : 1)}
                        opacity={isPreview ? 0.9 : 1}
                    />
                );
            })}
            {visibleArrows.map(arrow => {
                const { from, to } = arrow;
                const origin = squareCenter(from, perspective);
                const target = squareCenter(to, perspective);
                const dx = target.x - origin.x;
                const dy = target.y - origin.y;
                const length = Math.hypot(dx, dy);
                const angle = Math.atan2(dy, dx) * 180 / Math.PI;
                const transform = `translate(${origin.x} ${origin.y}) rotate(${angle})`;
                const key = `${from}-${to}`;

                if (isLichess) {
                    const isPreview = arrow === preview;
                    return (
                        <line
                            key={key}
                            transform={transform}
                            x2={length - LICHESS_ARROW_WIDTH}
                            stroke="currentColor"
                            strokeWidth={LICHESS_ARROW_WIDTH * (isPreview ? 0.85 : 1)}
                            strokeLinecap="round"
                            markerEnd={`url(#${markerId})`}
                            opacity={isPreview ? 0.9 : 1}
                        />
                    );
                }

                return (
                    <path
                        key={key}
                        transform={transform}
                        d={`M 0 -7.5 H ${length - 30} V -20 L ${length} 0 L ${length - 30} 20 V 7.5 H 0 A 7.5 7.5 0 0 1 0 -7.5 Z`}
                    />
                );
            })}
        </svg>
    );
}
