import { useEffect, useState } from 'react';
import { getActiveSessions, logoutAll, type ActiveSession } from '@/api/authApi';
import { cancelSearch } from '@/api/gameApi';
import Button from '@/components/UI/Button';
import { useMatchmakingStore } from '@/store/matchmakingStore';
import { useUserStore } from '@/store/userStore';
import { socket } from '@/socket/socket';
import s from './styles.module.scss';

const sessionDate = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });

export default function SecurityOption() {
    const [sessions, setSessions] = useState<ActiveSession[]>();
    const [loadError, setLoadError] = useState(false);
    const [signOutError, setSignOutError] = useState(false);
    const [signingOut, setSigningOut] = useState(false);

    useEffect(() => {
        let request: AbortController | undefined;
        let timer: number | undefined;
        let active = true;
        let refreshQueued = false;
        let retryAt = 0;

        function queueRefresh() {
            if (!active) return;
            refreshQueued = true;
            if (request || timer !== undefined) return;
            timer = window.setTimeout(loadSessions, Math.max(500, retryAt - Date.now()));
        }

        async function loadSessions() {
            timer = undefined;
            refreshQueued = false;
            request = new AbortController();
            const { signal } = request;
            try {
                const result = await getActiveSessions(signal);
                if (signal.aborted) return;
                if ('retryAfterMs' in result) {
                    retryAt = Date.now() + result.retryAfterMs + Math.random() * 500;
                    refreshQueued = true;
                    return;
                }
                retryAt = 0;
                setSessions(result.sessions);
                setLoadError(false);
            } catch {
                if (!signal.aborted) setLoadError(true);
            } finally {
                request = undefined;
                if (refreshQueued) queueRefresh();
            }
        }

        function subscribe() {
            socket.timeout(1500).emit('sessions:watch', queueRefresh);
        }

        socket.on('sessions:changed', queueRefresh);
        socket.on('connect', subscribe);
        if (socket.connected) subscribe();
        else queueRefresh();

        window.addEventListener('focus', queueRefresh);
        return () => {
            active = false;
            window.clearTimeout(timer);
            request?.abort();
            socket.off('sessions:changed', queueRefresh);
            socket.off('connect', subscribe);
            if (socket.connected) socket.emit('sessions:unwatch');
            window.removeEventListener('focus', queueRefresh);
        };
    }, []);

    useEffect(() => {
        if (!sessions?.length) return;
        const nextExpiry = sessions.reduce((earliest, session) =>
            Math.min(earliest, Date.parse(session.expiresAt)), Infinity);
        const timer = window.setTimeout(() => {
            const now = Date.now();
            setSessions(current => current?.filter(session => Date.parse(session.expiresAt) > now));
        }, Math.max(0, nextExpiry - Date.now()));

        return () => window.clearTimeout(timer);
    }, [sessions]);

    async function signOutAll() {
        if (signingOut || !window.confirm('Sign out of all devices, including this one?')) return;

        const { sessionVersion } = useUserStore.getState();
        setSigningOut(true);
        setSignOutError(false);

        try {
            if (useMatchmakingStore.getState().isSearching) await cancelSearch().catch(() => {});
            if (sessionVersion !== useUserStore.getState().sessionVersion) return;
            await logoutAll();
            const current = useUserStore.getState();
            if (sessionVersion === current.sessionVersion) current.logout();
        } catch {
            setSignOutError(true);
        } finally {
            setSigningOut(false);
        }
    }

    return (
        <div className={s.security}>
            <div className={s.sign_out}>
                <Button
                    text={signingOut ? 'Signing out…' : 'Sign out of all devices'}
                    variant="red"
                    className={s.sign_out_button}
                    active={!signingOut}
                    onClick={signOutAll}
                />
                {signOutError && <p className={s.error} role="alert">Could not sign out. Please try again.</p>}
            </div>

            <section className={s.sessions} aria-labelledby="active-sessions-heading">
                <h3 id="active-sessions-heading">Active sessions</h3>
                {loadError ? (
                    <p className={s.error} role="alert">Could not load active sessions.</p>
                ) : !sessions ? (
                    <p role="status">Loading sessions…</p>
                ) : sessions.length === 0 ? (
                    <p>No active sessions.</p>
                ) : (
                    <ul>
                        {sessions.map(({ device, createdAt, expiresAt, isCurrent }, index) => (
                            <li key={index}>
                                <div className={s.device}>
                                    <strong>{device}</strong>
                                    {isCurrent && <span className={s.current}>This device</span>}
                                </div>
                                <dl className={s.dates}>
                                    <div>
                                        <dt>Created</dt>
                                        <dd><time dateTime={createdAt}>{sessionDate.format(new Date(createdAt))}</time></dd>
                                    </div>
                                    <div>
                                        <dt>Expires</dt>
                                        <dd><time dateTime={expiresAt}>{sessionDate.format(new Date(expiresAt))}</time></dd>
                                    </div>
                                </dl>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
}
