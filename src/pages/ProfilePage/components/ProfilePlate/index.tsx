import s from './styles.module.scss'
import { useState } from 'react'
import { SVG } from '@/constants/paths'
import { DEFAULT_GAME_MODE, INITIAL_GAME_RATING, type GameMode, type GameRatings } from '@/types/gameMode.types'

type RatingProps = {
    elo: number;
    ratings?: GameRatings;
};

const ratingModes = {
    blitz: { label: 'Blitz', next: 'rapid' },
    rapid: { label: 'Rapid', next: 'bullet' },
    bullet: { label: 'Bullet', next: 'blitz' },
} as const satisfies Record<GameMode, { label: string; next: GameMode }>;

export default function ProfilePlate({ elo, ratings }: RatingProps) {
    const [mode, setMode] = useState<GameMode>('blitz');
    const rating = ratings?.[mode] ?? (mode === DEFAULT_GAME_MODE ? elo : INITIAL_GAME_RATING);

    return (
        <button
            type="button"
            className={`${s.profile_plate} ${s.elo_container}`}
            aria-label={`${ratingModes[mode].label} rating ${rating}. Change rating mode`}
            onClick={() => setMode(current => ratingModes[current].next)}
        >
            <img className={s.rating_icon} src={SVG[mode]} alt="" draggable={false} />
            <span>Elo: {rating}</span>
        </button>
    );
}
