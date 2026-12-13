import s from './styles.module.scss'
import UserAvatar from '@/components/User/UserAvatar';
import Button from '@/components/UI/Button';
import clsx from 'clsx';

import { SVG } from '@/constants/paths';
import { useId, useState } from 'react';

type Props = {
    name: string;
    subtitle?: string;
    avatarURL?: string;
    frameURL?: string;
    fields: [string, string][];
    onDelete: () => void;
    deleteText?: string;
    onEdit?: () => void;
    
    secondaryActionText?: string;
    secondaryActionActive?: boolean;
    onSecondaryAction?: () => void;
}

export default function PlayerCard({
    name,
    subtitle,
    avatarURL,
    frameURL,
    fields,
    onDelete,
    deleteText = 'Delete account',
    onEdit,
    secondaryActionText,
    onSecondaryAction,
}: Props) {
    const [isOpen, setIsOpen] = useState(false);
    const detailsId = useId();

    return (
        <div className={s.player_card}>
            <div className={s.small_card}>
                <div className={s.avatar_container}>
                    <UserAvatar
                        userName={`${name} Avatar`}
                        size={100}
                        imgURL={avatarURL}
                        frameURL={frameURL}
                    />
                </div>

                <div className={s.short_info_container}>
                    <p className={`${s.short_info} ${s.name}`}>{name}</p>
                    <p className={`${s.short_info} ${s.email}`}>{subtitle}</p>
                </div>

                <button
                    type="button"
                    className={s.expand_button}
                    aria-label={`Details for ${name}`}
                    aria-expanded={isOpen}
                    aria-controls={detailsId}
                    onClick={() => setIsOpen(open => !open)}
                >
                    <img src={SVG.expandIcon} alt="" draggable={false} />
                </button>
            </div>

            <div id={detailsId} className={clsx(s.details, isOpen && s.open)} inert={!isOpen}>
                <div className={s.details_content}>
                    {fields.map(([title, value]) => (
                        <div className={s.details_field} key={title}>
                            <div className={s.title}>
                                <span>{title}</span>
                            </div>

                            <div className={s.value}>
                                <span>{value}</span>
                            </div>
                        </div>
                    ))}

                    <div className={s.buttons_container}>
                        {onEdit && (
                            <Button
                                text="Edit"
                                variant="profile"
                                animation="white-hover"
                                onClick={onEdit}
                                styleProps={{ flex: 1, height: 65 }}
                            />
                        )}
                        {onSecondaryAction && (
                            <Button
                                text={secondaryActionText ?? 'Action'}
                                variant="profile"
                                animation="white-hover"
                                onClick={onSecondaryAction}
                                styleProps={{ flex: 1, height: 65 }}
                            />
                        )}

                        <Button
                            text={deleteText}
                            variant="profile"
                            animation="white-hover"
                            onClick={onDelete}
                            styleProps={{ flex: 1, height: 65 }}
                        />
                    </div>
                </div>
            </div>
        </div>
    )
}
