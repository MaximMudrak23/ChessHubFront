import s from './styles.module.scss'
import SteamContentWrapper from '../../components/SteamContentWrapper'
import Button from '../../components/UI/Button'
import { useUserStore } from '@/store/userStore'
import { useNavigate } from 'react-router-dom';
import { useId, useState, useEffect } from 'react';
import { cancelSearch, getSearchStatus, getActiveGame } from '@/api/gameApi';
import { useMatchmakingStore } from '@/store/matchmakingStore';
import { getSocketSessionVersion } from '@/socket/socket';
import GameHistory from './components/GameHistory';
import { useGameHistory } from './hooks/useGameHistory';
import GameModeOptions from './components/GameModeOptions';
import { DEFAULT_GAME_MODE, INITIAL_GAME_RATING, type GameMode } from '@/types/gameMode.types';
import { SVG } from '@/constants/paths';
import { me } from '@/api/authApi';

export default function MainPage() {
    const navigate = useNavigate();
    const history = useGameHistory();
    const optionsId = useId();
    const [selectedMode, setSelectedMode] = useState<GameMode>(DEFAULT_GAME_MODE);
    const [showOptions, setShowOptions] = useState(false);
    const [isCancelling, setIsCancelling] = useState(false);
    const [activeGame, setActiveGame] = useState<{ id: string | null; session: number } | null>(null);
    const session = getSocketSessionVersion();
    const activeGameID = activeGame?.session === session ? activeGame.id : null;
    
    const user = useUserStore(s => s.user);
    const activeSessionVersion = useUserStore(s => s.isAuth ? s.sessionVersion : 0);

    const isSearching = useMatchmakingStore(s => s.isSearching);
    const searchMode = useMatchmakingStore(s => s.mode);
    const startSearch = useMatchmakingStore(s => s.startSearch);
    const clearMatchmaking = useMatchmakingStore(s => s.clearMatchmaking);

    const rating = user?.ratings?.[selectedMode] ?? INITIAL_GAME_RATING;
    const buttonText = activeGameID ? 'Return to Game' : isCancelling ? 'Cancelling Search'
        : isSearching ? 'Cancel Search' : `Find Game (${rating})`;
    const buttonColor = activeGameID ? 'blue' : isSearching || isCancelling ? 'red' : 'green';
    const optionsOpen = showOptions && !activeGameID;
    const canSelectMode = !isSearching && !isCancelling && !activeGameID;

    async function handleFindGame() {
        if (!user || !activeSessionVersion || isCancelling) return;

        if (activeGameID) {
            navigate(`/game/${activeGameID}`);
            return;
        }

        if (isSearching) {
            setIsCancelling(true);
            setSelectedMode(searchMode);
            clearMatchmaking();
            const revision = useMatchmakingStore.getState().revision;
            try {
                await cancelSearch();
            } catch (error) {
                console.log(error);
                // Restore server state only if no new search/account has replaced this cancellation.
                try {
                    const status = await getSearchStatus();
                    if (session === getSocketSessionVersion() && revision === useMatchmakingStore.getState().revision) {
                        useMatchmakingStore.getState().setSearchStatus(status);
                    }
                } catch (statusError) {
                    console.log(statusError);
                }
            } finally {
                setIsCancelling(false);
            }
            return;
        }

        startSearch(selectedMode);
    }

    useEffect(() => {
        if (!activeSessionVersion) return;
        let active = true;
        const currentSession = getSocketSessionVersion();

        getActiveGame()
            .then(data => {
                if (active && currentSession === getSocketSessionVersion()) {
                    setActiveGame({ id: data.game?._id ?? null, session: currentSession });
                }
            })
            .catch(console.log);
        return () => { active = false; };
    }, [activeSessionVersion, user?.id]);

    useEffect(() => {
        if (!activeSessionVersion) return;
        let active = true;
        const currentSession = getSocketSessionVersion();
        const previousRatings = useUserStore.getState().user?.ratings;

        me().then(({ user }) => {
            const store = useUserStore.getState();
            if (active && currentSession === getSocketSessionVersion() && store.user?.ratings === previousRatings && user.ratings) {
                store.setRatings(user.ratings);
            }
        }).catch(console.log);

        return () => { active = false; };
    }, [activeSessionVersion, user?.id]);

    return (
        <SteamContentWrapper>
            <section className={s.top_section} aria-labelledby='play-chess-title'>
                <div className={s.game_block}>
                    <div className={s.matchmaking_group}>
                        <h1 id='play-chess-title' className={s.title}>Play Chess</h1>
                        <div className={s.matchmaking_actions}>
                            <Button
                                text={buttonText}
                                variant={buttonColor}
                                animation='game'
                                className={s.button}
                                active={!isCancelling}
                                onClick={handleFindGame}
                            />
                            <Button
                                icon={SVG.matchmakingOptions}
                                variant='green'
                                animation='game'
                                className={s.mode_button}
                                aria-label='Game mode'
                                aria-expanded={optionsOpen}
                                aria-controls={optionsId}
                                active={!activeGameID}
                                onClick={() => setShowOptions(open => !open)}
                            />
                        </div>
                        <GameModeOptions
                            id={optionsId}
                            open={optionsOpen}
                            canSelectMode={canSelectMode}
                            selectedMode={isSearching ? searchMode : selectedMode}
                            onSelectMode={setSelectedMode}
                        />
                    </div>
                    <div className={s.lobby_group}>
                        <Button
                            text='Create Lobby'
                            variant='glass'
                            className={s.button}
                            active={false}
                            onClick={() => {}}
                        />
                        <Button
                            text='Join Lobby'
                            variant='glass'
                            className={s.button}
                            active={false}
                            onClick={() => {}}
                        />
                    </div>
                </div>
            </section>
            <GameHistory
                games={history.games}
                isLoading={history.isLoading}
                error={history.error}
                hasMore={history.hasMore}
                onLoadMore={history.loadMore}
                onRetry={history.retry}
            />
        </SteamContentWrapper>
    )
}
