import s from './styles.module.scss'
import UserCard from '../User/UserCard'
import OptionsContainer from './components/OptionsContainer'
import Option from './components/Option'
import BurgerIcon from './components/BurgerIcon'
import Aside from './components/Aside'

import { useEffect, useState } from 'react'
import { useHeaderOptions } from './hooks/useHeaderOptions'
import { useUserStore } from '@/store/userStore'
import { useMatchmakingStore, type SearchStatus } from '@/store/matchmakingStore'
import { getSearchStatus } from '@/api/gameApi'
import { subscribeToSocketState } from '@/socket/subscribeToSocketState'

const initialEloRange = 200;
const secondMs = 1000;

function SearchElapsedTime({ searchStartedAt }: { searchStartedAt: number | null }) {
    // Keep the displayed start stable when the server confirms the search.
    const [startedAt] = useState(() => {
        const now = Date.now();
        return Math.min(searchStartedAt ?? now, now);
    });
    const [now, setNow] = useState(Date.now);

    useEffect(() => {
        let timer: number;
        const scheduleTick = () => {
            const elapsed = Date.now() - startedAt;
            timer = window.setTimeout(() => {
                setNow(Date.now());
                scheduleTick();
            }, secondMs - elapsed % secondMs);
        };
        scheduleTick();
        return () => window.clearTimeout(timer);
    }, [startedAt]);

    return <>{1 + Math.floor(Math.max(0, now - startedAt) / secondMs)}s</>;
}

export default function Header() {
    const user = useUserStore(s => s.user);
    const activeSessionVersion = useUserStore(s => s.isAuth ? s.sessionVersion : 0);
    
    const isSearching = useMatchmakingStore(s => s.isSearching);
    const eloRange = useMatchmakingStore(s => s.eloRange);
    const searchStartedAt = useMatchmakingStore(s => s.searchStartedAt);

    const setSearchStatus = useMatchmakingStore(s => s.setSearchStatus);

    const [isOpen,setIsOpen] = useState<boolean>(false);
    const [width,setWidth] = useState(window.innerWidth);
    
    const options = useHeaderOptions();
    
    useEffect(() => {
        const onResize = () => {
            setWidth(window.innerWidth);
        };

        window.addEventListener('resize', onResize);

        return () => window.removeEventListener('resize', onResize);
    }, []);

    useEffect(() => {
        if (width > 760) {
            setIsOpen(false);
        }
    }, [width]);

    useEffect(() => {
        if (!user?.id || !activeSessionVersion) return;

        return subscribeToSocketState<SearchStatus>({
            event: 'matchmaking:status:update',
            loadSnapshot: () => getSearchStatus(),
            getSnapshotVersion: () => useMatchmakingStore.getState().revision,
            canApplySnapshot: () => !useMatchmakingStore.getState().isStartingSearch,
            onUpdate: data => {
                // A connection snapshot may still say idle while POST /game/find starts.
                if (!data.searching && useMatchmakingStore.getState().isStartingSearch) return;
                setSearchStatus(data);
            },
        });
    }, [user?.id, activeSessionVersion, setSearchStatus]);
    return (
        <>
            <header className={s.header}>
                <UserCard
                    userName={user?.name ?? 'Guest'}
                    imgURL={user?.avatarURL}
                    frameURL={user?.avatarFrameURL}
                    userRole={user?.role ?? 'user'}
                    userIcons={user?.userIcons}
                    variation={'header'}
                />

                {isSearching && (
                    <p style={{
                        background: 'linear-gradient(to bottom, #9FD05E, #45753C)',
                        padding: 12,
                        borderRadius: 10,
                    }}>
                        Searching... <SearchElapsedTime searchStartedAt={searchStartedAt} /> ±{eloRange ?? initialEloRange} Elo
                    </p>
                )}
                
                <OptionsContainer className={s.header_options_container}>
                    {options.map(o => (
                        <Option
                            key={o.text}
                            img={o.img}
                            text={o.text}
                            variation='header'
                            onClick={o.onClick}
                        />
                    ))}
                    <BurgerIcon
                        isOpen={isOpen}
                        onClick={()=>setIsOpen(x => !x)}
                    />
                </OptionsContainer>
            </header>

            <Aside
                isOpen={isOpen}
                setIsOpen={setIsOpen}
            />
        </>
    )
}
