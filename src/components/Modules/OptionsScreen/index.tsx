import s from './styles.module.scss'
import OptionsContainer from '../OptionsContainer';
import { useState } from 'react';
import clsx from 'clsx';

type OptionsType = {
    optionName: string;
    optionIconURL?: string;
    optionIconPosition?: 'before' | 'after';
    title?: string;
    description?: string[];
    Component?: React.ElementType;
}

type Props = {
    options: OptionsType[];
    className?: string;
}

export default function OptionsScreen({options, className}: Props) {
    const [selectedIndex, setSelectedIndex] = useState(0);

    const config = options[selectedIndex];

    return (
        <div className={clsx(s.content, className)}>
            <OptionsContainer
                options={options}
                activeIndex={selectedIndex}
                onSelect={setSelectedIndex}
            />

            <section className={s.event_screen}>
                {(config.title || config.description?.length) && <div className={s.title}>
                    <h2>{config.title}</h2>
                    <div className={s.description}>
                        {config.description?.map(text => (
                            <p key={text}>{text}</p>
                        ))}
                    </div>
                </div>}

                {config.Component ? <config.Component /> : <p className={s.error}>This option is in development ⚙️</p>}
            </section>
        </div>
    )
}
