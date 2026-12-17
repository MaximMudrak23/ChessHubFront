import { useEffect, useState } from 'react';
import { AuthError, me } from '@/api/authApi';
import { useUserStore } from '@/store/userStore';

export default function AuthLoader() {
    const [attempt, setAttempt] = useState(0);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let active = true;
        const { sessionVersion, setAuth, finishLoading } = useUserStore.getState();
        const isCurrent = () => active && useUserStore.getState().sessionVersion === sessionVersion;

        try { localStorage.removeItem('token'); } catch { /* Storage can be disabled. */ }

        me().then(({ user }) => {
            if (isCurrent()) {
                setAuth(user);
                finishLoading();
            }
        }).catch(error => {
            if (!isCurrent()) return;
            if (error instanceof AuthError && error.status === 401) finishLoading();
            else setFailed(true);
        });

        return () => { active = false; };
    }, [attempt]);

    if (!failed) return null;
    return (
        <div role="alert">
            Could not check your session.{' '}
            <button type="button" onClick={() => {
                setFailed(false);
                setAttempt(value => value + 1);
            }}>Try again</button>
        </div>
    );
}
