import s from './styles.module.scss'
import SteamContentWrapper from '../../components/SteamContentWrapper'
import UserAvatar from '../../components/User/UserAvatar'
import UserName from '../../components/User/UserName'
import Button from '../../components/UI/Button'
import ProfilePlate from './components/ProfilePlate'
import ProfileSongPlate from './components/ProfileSongPlate'
import { useNavigate, useParams } from 'react-router-dom'
import { useUserStore } from '@/store/userStore'
import { getFileURL } from '@/utils/getFileURL'
import { useEffect, useState } from 'react'
import { getPlayerById, getPlayerActiveGame, getPlayerPresence, type PlayerPresence } from '@/api/playerApi'
import type { User } from '@/types/user.types'
import Spectate from './components/JSON/spectate.json'
import Lottie from 'lottie-react'
import { socket } from '@/socket/socket'
import { isObjectId, subscribeToSocketState } from '@/socket/subscribeToSocketState'
import GameHistory from '../MainPage/components/GameHistory'
import { useGameHistory } from '../MainPage/hooks/useGameHistory'
import developerIcon from './developer.png'

const developerId = '6a04be4c8f7a49b53a1ff8b1';

function PlayerStatus({ online, playing }: { online?: boolean; playing: boolean }) {
    if (!playing && online === undefined) return null;
    const status = playing ? 'Playing' : online ? 'Online' : 'Offline';
    return <span role="status" className={s.status} data-status={status}>Currently {status}</span>;
}

export default function ProfilePage() {
    const id = useParams().id?.toLowerCase();
    const myUser = useUserStore(s => s.user);
    const session = useUserStore(s => s.sessionVersion);
    if (!myUser || !id || !isObjectId(id)) return null;

    return <Profile key={`${session}:${id}`} id={id} myUser={myUser} />;
}

function Profile({ id, myUser }: { id: string; myUser: User }) {
    const navigate = useNavigate();
    const isMyProfile = id === myUser.id;
    const [player, setPlayer] = useState<User | null>(null);
    const [online, setOnline] = useState<boolean>();
    const [activeGameId, setActiveGameId] = useState<string | null>(null);
    const { refresh, ...history } = useGameHistory(id);
    const profileUser = isMyProfile ? myUser : player;

    useEffect(() => {
        if (isMyProfile) return;
        let active = true;
        getPlayerById(id).then(({ user }) => {
            if (active) setPlayer(user);
        }).catch(console.error);
        return () => { active = false; };
    }, [id, isMyProfile]);

    useEffect(() => subscribeToSocketState<PlayerPresence>({
        event: 'player:presence:update',
        join: () => socket.emit('player:presence:watch', id),
        leave: () => socket.emit('player:presence:unwatch', id),
        loadSnapshot: () => getPlayerPresence(id),
        accepts: data => data?.playerId === id && typeof data.online === 'boolean',
        onUpdate: data => setOnline(data.online),
    }), [id]);

    useEffect(() => {
        let wasPlaying = false;
        return subscribeToSocketState<string | null>({
            event: 'player:active-game:update',
            join: () => socket.emit('player:watch', id),
            leave: () => socket.emit('player:unwatch', id),
            loadSnapshot: async () => (await getPlayerActiveGame(id)).game?._id ?? null,
            accepts: gameId => gameId === null || (typeof gameId === 'string' && isObjectId(gameId)),
            onUpdate: gameId => {
                if (wasPlaying && !gameId) refresh();
                wasPlaying = Boolean(gameId);
                setActiveGameId(gameId);
            },
        });
    }, [id, refresh]);

    if (!profileUser) return null;
    const { profileBackground, profileSong } = profileUser;

    return (
        <SteamContentWrapper
            srcIMG={
                profileBackground?.type === 'image' && profileBackground.url
                    ? getFileURL(profileBackground.url)
                    : undefined
            }
            srcVideo={
                profileBackground?.type === 'video' && profileBackground.url
                    ? getFileURL(profileBackground.url)
                    : undefined
            }
            className={s.profile}
            styleProps={{ backgroundColor: 'transparent' }}
        >
            <header className={s.profile_header}>
                <UserAvatar
                    className={s.avatar}
                    userName={profileUser.name}
                    size={200}
                    imgURL={profileUser.avatarURL}
                    frameURL={profileUser.avatarFrameURL}
                />

                <div className={s.user_info}>
                    <UserName
                        userName={profileUser.name}
                        Icons={profileUser.userIcons}
                        variation='profile'
                    />
                    <div className={s.description_wrapper}>
                        <p>{profileUser.description}</p>
                    </div>
                </div>

                <div className={s.user_buttons}>
                    <ProfilePlate
                        isElo
                        elo={profileUser.elo}
                        ratings={profileUser.ratings}
                    />
                    {profileSong && <ProfileSongPlate song={profileSong} />}
                    {isMyProfile &&
                        <Button
                            text={'Edit Profile'}
                            active={true}
                            variant='profile'
                            animation='white-hover'
                            onClick={() => navigate(`/profile/${id}/edit`)}
                        />
                    }
                    {!isMyProfile && activeGameId && (
                        <Button
                            text={'Spectate Game'}
                            variant='profile'
                            animation={['rec-text', 'white-hover']}
                            onClick={() => navigate(`/game/${activeGameId}`)}
                            effect={
                                <Lottie
                                    animationData={Spectate}
                                    loop
                                    style={{
                                        width: '100%',
                                        height: '100%',
                                    }}
                                />
                            }
                        />
                    )}
                    {id === developerId && (
                        <div className={s.achievements}>
                            <button type="button" className={s.badge} aria-label="ChessHub Developer">
                                <img src={developerIcon} alt="" draggable={false} />
                                <span role="tooltip">ChessHub Developer</span>
                            </button>
                        </div>
                    )}
                </div>
            </header>
            <GameHistory
                status={<PlayerStatus online={online} playing={Boolean(activeGameId)} />}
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
