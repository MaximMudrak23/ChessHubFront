import { useEffect, useRef, useState } from 'react';
import type { GameClock, Side } from '../../../../utils/types/game.types';
import s from './styles.module.scss';

const openingRatingDisplayMs = 1500;
const tappedRatingDisplayMs = 3000;

type Props = {
    clock: GameClock;
    side: Side;
    rating: number;
    isSpectator: boolean;
    matchFoundAt?: number;
};

function formatTime(ms: number) {
    const remainingMs = Math.max(0, ms);
    if (remainingMs < 10_000) {
        const tenths = Math.min(99, Math.ceil(remainingMs / 100));
        return `0:0${Math.floor(tenths / 10)}.${tenths % 10}`;
    }

    const seconds = Math.floor(remainingMs / 1000);
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export default function PlayerClock({ clock, side, rating, isSpectator, matchFoundAt }: Props) {
    const [now, setNow] = useState(clock.receivedAt);
    const [showOpeningRating, setShowOpeningRating] = useState(
        () => isSpectator || (matchFoundAt !== undefined && Date.now() < matchFoundAt + openingRatingDisplayMs),
    );
    const [hovered, setHovered] = useState(false);
    const [showTappedRating, setShowTappedRating] = useState(false);
    const tapTimer = useRef<number | undefined>(undefined);
    const running = clock.runningSide === side;

    useEffect(() => {
        if (!running) return;
        const timer = window.setInterval(() => setNow(Date.now()), 50);
        return () => window.clearInterval(timer);
    }, [running]);

    useEffect(() => {
        if (!isSpectator && matchFoundAt === undefined) return;
        const delay = isSpectator ? openingRatingDisplayMs : (matchFoundAt ?? 0) + openingRatingDisplayMs - Date.now();
        const timer = window.setTimeout(() => setShowOpeningRating(false), Math.max(0, delay));
        return () => window.clearTimeout(timer);
    }, [isSpectator, matchFoundAt]);

    useEffect(() => () => window.clearTimeout(tapTimer.current), []);

    const showRating = showOpeningRating || hovered || showTappedRating;
    const time = formatTime(running ? clock.deadline - Math.max(now, clock.receivedAt) : clock.remainingMs[side]);

    return (
        <button
            type="button"
            className={s.clock}
            data-rating-visible={showRating}
            aria-label={showRating ? `Rating ${rating}` : `${time} remaining. Show rating`}
            onPointerEnter={event => {
                if (event.pointerType === 'mouse') setHovered(true);
            }}
            onPointerLeave={() => setHovered(false)}
            onClick={() => {
                if (hovered) return;
                window.clearTimeout(tapTimer.current);
                setShowTappedRating(true);
                tapTimer.current = window.setTimeout(() => setShowTappedRating(false), tappedRatingDisplayMs);
            }}
        >
            <span className={s.rating} aria-hidden="true">{rating} elo</span>
            <span className={s.time} aria-hidden="true">{time}</span>
        </button>
    );
}
