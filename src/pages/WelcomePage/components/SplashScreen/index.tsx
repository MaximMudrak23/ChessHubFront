import s from './styles.module.scss'
import { SPLASH_SCREEN } from '@/constants/paths'

export default function SplashScreen({ fading, onDone }: { fading: boolean; onDone: () => void }) {
    return (
        <div
            className={fading ? `${s.splash_screen} ${s.fading}` : s.splash_screen}
            style={{ backgroundImage: `url(${SPLASH_SCREEN.background})` }}
            onAnimationEnd={event => {
                if (fading && event.target === event.currentTarget && !event.nativeEvent.pseudoElement) onDone();
            }}
        >
            <div className={s.quote_container}>
                <p className={s.quote}>“Chess is a <span>war</span> over the board. <br /> The object is to <span>crush</span> the <span>opponent’s mind.</span>”</p>
                <p className={s.author}>© Bobby Fischer</p>
            </div>

            <div className={s.hands_container}>
                <img src={SPLASH_SCREEN.rightHand} alt="Right Hand" className={s.right_hand} draggable={false} />
                <img src={SPLASH_SCREEN.leftHand} alt="Left Hand" className={s.left_hand} draggable={false} />
            </div>
        </div>
    )
}