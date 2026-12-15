import s from './styles.module.scss';
import RadioButton from '@/components/UI/RadioButton';
import { selectPieceDisplayMode, useUserStore } from '@/store/userStore';
import { selectAnnotationClearMode, selectAnnotationStyle, selectPremoveMode, selectSquareHoverMode } from '@/store/gameplayPreferencesStore';
import { saveGameplay } from '../../utils/saveGameplay';

const PIECE_DISPLAY_OPTIONS = [
    {
        value: 'missing-pieces',
        label: 'Missing Opponent Pieces',
        description: 'Show which pieces each side is missing from its starting set.',
    },
    {
        value: 'net-difference',
        label: 'Net Piece Difference',
        description: 'Compare each piece type across both sides. Matching losses cancel out.',
    },
] as const;

const ANNOTATION_CLEAR_OPTIONS = [
    {
        value: 'outside-click',
        label: 'Outside Click Only',
        description: 'Keep arrows and square highlights through moves. Click outside the board to clear them.',
    },
    {
        value: 'clicks-and-moves',
        label: 'Any Click or Move',
        description: 'Clear arrows and square highlights on a left-click, a move by either player, or a step through the move history.',
    },
] as const;

const ANNOTATION_STYLE_OPTIONS = [
    { value: 'chess-com', label: 'Chess.com', description: 'Yellow arrows and red square highlights.' },
    { value: 'lichess', label: 'Lichess', description: 'Green arrows and circles.' },
] as const;

const SQUARE_HOVER_OPTIONS = [
    { value: 'always', label: 'Always', description: 'Outline the square under the pointer.' },
    { value: 'while-dragging', label: 'While Dragging', description: 'Outline the square under the pointer while dragging a piece.' },
    { value: 'off', label: 'Off', description: 'Hide the hover outline.' },
] as const;

const PREMOVE_OPTIONS = [
    { value: 'off', label: 'Off', description: 'Move pieces only on your turn.' },
    { value: 'single', label: 'Single Premove', description: 'Plan one move during your opponent’s turn. A new premove replaces the previous one.' },
    { value: 'unlimited', label: 'Unlimited Premoves', description: 'Queue as many moves as you like. An illegal premove cancels it and all remaining moves.' },
] as const;

export default function GameplayOption() {
    const pieceDisplayMode = useUserStore(selectPieceDisplayMode);
    const annotationClearMode = useUserStore(selectAnnotationClearMode);
    const annotationStyle = useUserStore(selectAnnotationStyle);
    const squareHoverMode = useUserStore(selectSquareHoverMode);
    const premoveMode = useUserStore(selectPremoveMode);
    const pending = useUserStore(s => s.pendingGameplay);
    const errors = useUserStore(s => s.gameplayErrors);

    return (
        <>
            <fieldset className={s.setting} disabled={Boolean(pending.pieceDisplayMode)}>
                <legend>Captured Pieces</legend>
                {PIECE_DISPLAY_OPTIONS.map(({ value, label, description }) => (
                    <div className={s.option} key={value}>
                        <RadioButton
                            radioName={label}
                            value={value}
                            group="captured-pieces-display"
                            checked={pieceDisplayMode === value}
                            isActive={pieceDisplayMode === value}
                            describedBy={`${value}-description`}
                            onChangeHandler={() => void saveGameplay('pieceDisplayMode', value)}
                        />
                        <p id={`${value}-description`}>{description}</p>
                    </div>
                ))}
                {pending.pieceDisplayMode && <p className={s.save_status} role="status">Saving…</p>}
                {errors.pieceDisplayMode && <p className={s.save_error} role="alert">{errors.pieceDisplayMode}</p>}
            </fieldset>

            <fieldset className={s.setting} disabled={Boolean(pending.annotationClearMode)}>
                <legend>Clear Board Annotations</legend>
                {ANNOTATION_CLEAR_OPTIONS.map(({ value, label, description }) => (
                    <div className={s.option} key={value}>
                        <RadioButton
                            radioName={label}
                            value={value}
                            group="annotation-clear-mode"
                            checked={annotationClearMode === value}
                            isActive={annotationClearMode === value}
                            describedBy={`${value}-description`}
                            onChangeHandler={() => void saveGameplay('annotationClearMode', value)}
                        />
                        <p id={`${value}-description`}>{description}</p>
                    </div>
                ))}
                {pending.annotationClearMode && <p className={s.save_status} role="status">Saving…</p>}
                {errors.annotationClearMode && <p className={s.save_error} role="alert">{errors.annotationClearMode}</p>}
            </fieldset>

            <fieldset className={s.setting} disabled={Boolean(pending.squareHoverMode)}>
                <legend>Square Hover Outline</legend>
                {SQUARE_HOVER_OPTIONS.map(({ value, label, description }) => (
                    <div className={s.option} key={value}>
                        <RadioButton
                            radioName={label}
                            value={value}
                            group="square-hover-mode"
                            checked={squareHoverMode === value}
                            isActive={squareHoverMode === value}
                            describedBy={`square-hover-${value}-description`}
                            onChangeHandler={() => void saveGameplay('squareHoverMode', value)}
                        />
                        <p id={`square-hover-${value}-description`}>{description}</p>
                    </div>
                ))}
                {pending.squareHoverMode && <p className={s.save_status} role="status">Saving…</p>}
                {errors.squareHoverMode && <p className={s.save_error} role="alert">{errors.squareHoverMode}</p>}
            </fieldset>

            <fieldset className={s.setting} disabled={Boolean(pending.annotationStyle)}>
                <legend>Board Annotation Style</legend>
                {ANNOTATION_STYLE_OPTIONS.map(({ value, label, description }) => (
                    <div className={s.option} key={value}>
                        <RadioButton
                            radioName={label}
                            value={value}
                            group="annotation-style"
                            checked={annotationStyle === value}
                            isActive={annotationStyle === value}
                            describedBy={`annotation-style-${value}-description`}
                            onChangeHandler={() => void saveGameplay('annotationStyle', value)}
                        />
                        <p id={`annotation-style-${value}-description`}>{description}</p>
                    </div>
                ))}
                {pending.annotationStyle && <p className={s.save_status} role="status">Saving…</p>}
                {errors.annotationStyle && <p className={s.save_error} role="alert">{errors.annotationStyle}</p>}
            </fieldset>

            <fieldset className={`${s.setting} ${s.premoves}`} disabled={Boolean(pending.premoveMode)}>
                <legend>
                    Premoves
                    <button type="button" className={s.hint_icon} aria-label="Premove help" aria-describedby="premove-hint" />
                </legend>
                <p id="premove-hint" role="tooltip" className={s.option_hint}>
                    Right-click the board to cancel all premoves. Each played premove costs 0.1 seconds.
                </p>
                {PREMOVE_OPTIONS.map(({ value, label, description }) => (
                    <div className={s.option} key={value}>
                        <RadioButton
                            radioName={label}
                            value={value}
                            group="premove-mode"
                            checked={premoveMode === value}
                            isActive={premoveMode === value}
                            describedBy={`premove-${value}-description`}
                            onChangeHandler={() => void saveGameplay('premoveMode', value)}
                        />
                        <p id={`premove-${value}-description`}>{description}</p>
                    </div>
                ))}
                {pending.premoveMode && <p className={s.save_status} role="status">Saving…</p>}
                {errors.premoveMode && <p className={s.save_error} role="alert">{errors.premoveMode}</p>}
            </fieldset>
        </>
    );
}
