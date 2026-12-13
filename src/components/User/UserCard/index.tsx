import s from './styles.module.scss'
import UserAvatar from '../UserAvatar'
import UserName from '../UserName'
import clsx from 'clsx';
import type { ReactNode } from 'react';
import type { IconType } from '@/types/user.types'

type Props = 
    | {
        variation: 'header';
        imgURL?: string;
        frameURL?: string;
        userName: string;
        userIcons?: IconType[];
        userRole: string;
    }
    | {
        variation: 'card';
        imgURL?: string;
        frameURL?: string;
        userName: string;
        userIcons?: IconType[];
        userElo: number;
        ratingDisplay?: ReactNode;
        isActive?: boolean;
        details?: ReactNode;
    }

export default function UserCard(props: Props) {
    const fixedRole = props.variation === 'header' ? props.userRole.charAt(0).toUpperCase() + props.userRole.slice(1) : null;

    return (
        <section className={clsx(s.userCard, props.variation === 'card' && props.isActive && s.active)}>
            <UserAvatar
                imgURL={props.imgURL}
                userName={props.userName}
                size={64}
                frameURL={props.frameURL}
                className={s.usercard_avatar}
            />
            <UserName
                userName={props.userName}
                variation='card'
                className={s.usercard_name}
                Icons={props.userIcons}
            />
            
            {props.variation === 'card' &&
                <>
                    {props.details && <div className={s.usercard_details}>{props.details}</div>}
                    <div className={s.elo_folder}>
                        {props.ratingDisplay ?? <span>{props.userElo} elo</span>}
                    </div>
                </>
            }
            {props.variation === 'header' &&
                <p className={s.usercard_role}>
                    <span>{fixedRole}</span>
                </p>
            }
        </section>
    )
}
