import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_GAME_MODE, type GameMode } from '@/types/gameMode.types';

export type SearchStatus = {
    searching: boolean;
    eloRange: number | null;
    searchStartedAt?: string | null;
    mode?: GameMode;
};

type MatchmakingStore = {
    isSearching: boolean;
    eloRange: number | null;
    searchStartedAt: number | null;
    isStartingSearch: boolean;
    mode: GameMode;
    revision: number;
    statusRevision: number;

    startSearch: (mode?: GameMode) => void;
    finishStartingSearch: () => void;
    setSearchStatus: (status: SearchStatus) => void;
    setIsSearching: (value: boolean) => void;
    setEloRange: (value: number | null) => void;
    setSearchStartedAt: (value: number | null) => void;
    clearMatchmaking: () => void;
};

export const useMatchmakingStore = create<MatchmakingStore>()(
    persist(
        set => ({
            isSearching: false,
            eloRange: null,
            searchStartedAt: null,
            isStartingSearch: false,
            mode: DEFAULT_GAME_MODE,
            revision: 0,
            statusRevision: 0,

            startSearch: (mode = DEFAULT_GAME_MODE) => set(state => ({
                isSearching: true,
                isStartingSearch: true,
                mode,
                searchStartedAt: Date.now(),
                revision: state.revision + 1,
            })),
            finishStartingSearch: () => set(state => ({
                isStartingSearch: false,
                revision: state.revision + 1,
            })),
            setSearchStatus: status => set(state => ({
                statusRevision: state.statusRevision + 1,
                isSearching: status.searching,
                mode: status.searching ? status.mode ?? state.mode : DEFAULT_GAME_MODE,
                eloRange: status.searching ? status.eloRange : null,
                searchStartedAt: status.searching
                    ? status.searchStartedAt
                        ? new Date(status.searchStartedAt).getTime()
                        : state.searchStartedAt
                    : null,
                revision: state.revision + 1,
            })),
            
            setIsSearching: (value) => set(state => ({ isSearching: value, revision: state.revision + 1 })),
            setEloRange: (value) => set(state => ({ eloRange: value, revision: state.revision + 1 })),
            setSearchStartedAt: (value) => set(state => ({ searchStartedAt: value, revision: state.revision + 1 })),
            clearMatchmaking: () => set(state => ({
                isSearching: false,
                eloRange: null,
                searchStartedAt: null,
                isStartingSearch: false,
                mode: DEFAULT_GAME_MODE,
                revision: state.revision + 1,
            }))
        }),
        {
            name: 'matchmakingTicket',
            partialize: state => ({
                isSearching: state.isSearching,
                eloRange: state.eloRange,
                searchStartedAt: state.searchStartedAt,
                mode: state.mode,
            }),
        }
    )
);
