import { useEffect, useState } from 'react';
import Button from '@/components/UI/Button';
import { SVG } from '@/constants/paths';
import type { GameMode } from '@/types/gameMode.types';
import { socket } from '@/socket/socket';
import { subscribeToSocketState } from '@/socket/subscribeToSocketState';
import { useUserStore } from '@/store/userStore';
import s from './styles.module.scss';

const modes = [
    { mode: 'bullet', name: 'Bullet', times: ['1 min', '1 + 1', '2 + 1'] },
    { mode: 'blitz', name: 'Blitz', times: ['3 min', '3 + 2', '5 min'] },
    { mode: 'rapid', name: 'Rapid', times: ['10 min', '10 + 5', '15 + 10'] },
] as const;

type Props = {
    id: string;
    open: boolean;
    canSelectMode: boolean;
    selectedMode: GameMode;
    onSelectMode: (mode: GameMode) => void;
};

export default function GameModeOptions({ id, open, canSelectMode, selectedMode, onSelectMode }: Props) {
    const [counts, setCounts] = useState<Record<GameMode, number> | null>(null);
    const activeSessionVersion = useUserStore(state => state.isAuth ? state.sessionVersion : 0);
    const userId = useUserStore(state => state.user?.id);

    useEffect(() => {
        if (!open || !activeSessionVersion || !userId) return;
        return subscribeToSocketState<Record<GameMode, number>>({
            event: 'matchmaking:counts:update',
            join: () => { socket.emit('matchmaking:counts:watch'); },
            leave: () => { socket.emit('matchmaking:counts:unwatch'); },
            onUpdate: setCounts,
        });
    }, [open, activeSessionVersion, userId]);

    return (
        <div id={id} className={s.reveal} data-open={open} inert={!open}>
            <div className={s.clip}>
                <div className={s.options}>
                    {modes.map(({ mode, name, times }) => (
                        <section key={mode} aria-labelledby={`${id}-${mode}`} className={s.group}>
                            <h2 id={`${id}-${mode}`}>
                                <img src={SVG[mode]} alt="" draggable={false} />
                                {name}
                            </h2>
                            <div className={s.times}>
                                {times.map((time, index) => (
                                    <div key={time} className={s.preset}>
                                        <Button
                                            text={time}
                                            variant="glass"
                                            active={index === 0 && canSelectMode}
                                            className={s.time}
                                            aria-label={`${name} ${time}`}
                                            aria-pressed={index === 0 ? selectedMode === mode : undefined}
                                            onClick={() => onSelectMode(mode)}
                                        />
                                        {index === 0 && counts && (
                                            <span className={s.count} role="img" aria-label={`${counts[mode]} searching for ${name}`}>
                                                {counts[mode]}
                                            </span>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </section>
                    ))}
                </div>
            </div>
        </div>
    );
}
