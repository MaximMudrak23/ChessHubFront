import s from './styles.module.scss';
import RadioButton from '@/components/UI/RadioButton';
import { selectPieceDisplayMode, useUserStore } from '@/store/userStore';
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

export default function GameplayOption() {
    const pieceDisplayMode = useUserStore(selectPieceDisplayMode);
    const isSaving = useUserStore(s => s.pendingPieceDisplayMode !== null);
    const saveError = useUserStore(s => s.pieceDisplayError);

    return (
        <fieldset className={s.piece_display} disabled={isSaving}>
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
                        onChangeHandler={() => void saveGameplay(value)}
                    />
                    <p id={`${value}-description`}>{description}</p>
                </div>
            ))}
            {isSaving && <p className={s.save_status} role="status">Saving…</p>}
            {saveError && <p className={s.save_error} role="alert">{saveError}</p>}
        </fieldset>
    );
}
