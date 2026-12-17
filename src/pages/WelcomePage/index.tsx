import s from './styles.module.scss'
import WelcomeForm from './components/WelcomeForm'
import SplashScreen from './components/SplashScreen'
import { useEffect, useState } from 'react'

export default function WelcomePage() {
    const [phase, setPhase] = useState<'splash' | 'reveal' | 'form'>('splash');

    useEffect(() => {
        let nextFrame = 0;
        const frame = requestAnimationFrame(() => {
            nextFrame = requestAnimationFrame(() => setPhase('reveal'));
        });
        return () => {
            cancelAnimationFrame(frame);
            cancelAnimationFrame(nextFrame);
        };
    }, []);

    return (
        <main className={s.main}>
            {phase !== 'form' && (
                <SplashScreen fading={phase === 'reveal'} onDone={() => setPhase('form')} />
            )}
            {phase !== 'splash' && <WelcomeForm inactive={phase !== 'form'} />}
        </main>
    )
}
