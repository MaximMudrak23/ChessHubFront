import s from './styles.module.scss'
import Lottie from 'lottie-react'
import { useState } from 'react'
import { SVG } from '@/constants/paths'
import { DEFAULT_GAME_MODE, INITIAL_GAME_RATING, type GameMode, type GameRatings } from '@/types/gameMode.types'
import songEffect from '../JSON/songEffect.json'

type RatingProps = {
    isElo: true;
    elo: number;
    ratings?: GameRatings;
};

type SongProps = {
    isElo?: false;
    text: string;
    imgURL?: string;
    isSong?: boolean;
    onClick?: () => void;
    songActionIcon?: string;
};

const ratingModes = {
    blitz: { label: 'Blitz', next: 'rapid' },
    rapid: { label: 'Rapid', next: 'bullet' },
    bullet: { label: 'Bullet', next: 'blitz' },
} as const satisfies Record<GameMode, { label: string; next: GameMode }>;

function RatingPlate({ elo, ratings }: RatingProps) {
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

export default function ProfilePlate(props: RatingProps | SongProps) {
    if (props.isElo) return <RatingPlate {...props} />;

    return (
        <div className={s.profile_plate} onClick={props.onClick}>
            {(props.isSong && props.text) &&
                <div className={s.song_container}>
                    <div className={s.song_icon_container}>
                        <Lottie
                            animationData={songEffect}
                            loop={true}
                            className={s.song_effect}
                        />

                        <img
                            src={props.imgURL}
                            alt="Song Icon"
                            draggable={false}
                            className={s.song_icon}
                        />
                        
                        {props.songActionIcon && (
                            <img
                                src={props.songActionIcon}
                                alt="Song Action"
                                draggable={false}
                                className={s.song_action_icon}
                            />
                        )}
                    </div>

                    <span className={s.text_label}>
                        {props.text}
                    </span>
                </div>
            }
        </div>
    )
}
