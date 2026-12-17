import s from './styles.module.scss'
import a from './animations.module.scss'
import { useState } from 'react';
import { SVG } from '@/constants/paths';
import clsx from 'clsx';

type Variant = 'grey' | 'profile';
type Animation = 'fluid-gradient';

type Props = {
    value: string;
    onChangeHandler: (value: string) => void;
    
    id: string;
    name?: string;

    variant: Variant;
    animation?: Animation;
    placeholderText?: string;
    isPassword?: boolean;
    autoComplete?: string;

    className?: string;
    styleProps?: React.CSSProperties;
}

export default function Input(propsOBJ: Props) {
    const [isPasswordVisible, setIsPasswordVisible] = useState(false);
    return (
        <div
            className={clsx(
                propsOBJ.className,
                s.inputContainer,
                propsOBJ.animation && a[`animation--${propsOBJ.animation}`]
            )}
            style={propsOBJ.styleProps}
        >
            <input
                id={propsOBJ.id}
                name={propsOBJ.name}
                autoComplete={propsOBJ.autoComplete ?? 'off'}
                className={clsx(
                    s.input,
                    s[`input--${propsOBJ.variant}`],
                )}
                placeholder={propsOBJ.placeholderText}
                type={propsOBJ.isPassword && !isPasswordVisible ? 'password' : 'text'}
                value={propsOBJ.value}
                onChange={(e)=>propsOBJ.onChangeHandler(e.target.value)}
            />

            {propsOBJ.isPassword && <button
                type="button"
                aria-label={isPasswordVisible ? "Hide password" : "Show password"}
                className={`${s.eyeIconBlock} ${isPasswordVisible && s.show}`}
                onClick={() => setIsPasswordVisible(x => !x)}
            >
                <img src={SVG.eye} alt="" />
            </button>}
        </div>
    )
}