import s from './styles.module.scss';
import type { MissingPieceGroup } from '../../../../utils/capturedPieces';

type Props = {
    groups: readonly MissingPieceGroup[];
};

// Coordinates in the upper, double-resolution part of the PNG. Widths start at one piece.
const frames = {
    p: { x: { b: 1, w: 360 }, firstRow: 7, widths: [25, 39, 53, 67, 81, 95, 109, 123], name: 'pawn' },
    b: { x: { b: 135, w: 495 }, firstRow: 1, widths: [28, 44], name: 'bishop' },
    n: { x: { b: 190, w: 549 }, firstRow: 1, widths: [30, 44], name: 'knight' },
    r: { x: { b: 241, w: 600 }, firstRow: 1, widths: [29, 44], name: 'rook' },
    q: { x: { b: 289, w: 649 }, firstRow: 0, widths: [35], name: 'queen' },
};

export default function CapturedPieceList({ groups }: Props) {
    return (
        <div className={s.captured_pieces} role="group" aria-label="Missing opponent pieces">
            {groups.map(({ kind, color, count }) => {
                const { x, firstRow, widths, name } = frames[kind];
                const y = (firstRow - count + 1) * 50;
                const label = `${count} ${color === 'w' ? 'white' : 'black'} ${name}${count === 1 ? '' : 's'}`;

                return (
                    <span
                        key={kind}
                        className={s.piece_group}
                        role="img"
                        aria-label={label}
                        style={{ width: widths[count - 1] / 2, backgroundPosition: `${-x[color] / 2}px ${-y / 2}px` }}
                    />
                );
            })}
        </div>
    );
}
