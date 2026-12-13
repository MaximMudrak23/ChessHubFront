import s from './styles.module.scss'
import clsx from 'clsx';

type Props = {
    children?: React.ReactNode;
    className?: string;
    styleProps?: React.CSSProperties;

    srcIMG?: string;
    srcVideo?: string;
}

export default function SteamContentWrapper({children, className, styleProps, srcIMG, srcVideo}: Props) {
    return (
        <section className={clsx(s.steamContentWrapper, className)}>
            <div className={s.background}>
                {srcIMG && <img src={srcIMG} alt='Background Image' draggable={false} />}
                {srcVideo && <video src={srcVideo} autoPlay loop muted playsInline disablePictureInPicture />}
            </div>
            <div className={s.content} style={styleProps}>
                {children}
            </div>
        </section>
    )
}
