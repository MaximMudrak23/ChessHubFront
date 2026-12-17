import s from './styles.module.scss'
import Input from '@/components/UI/Input';
import Button from '@/components/UI/Button';
import KeyCard from '../../Cards/KeyCard';
import { useEffect, useState } from 'react';
import { useUserStore } from '@/store/userStore';
import { createAdminKey, deleteAdminKey, getAdminKeys } from '@/api/adminApi';

type AdminKey = {
    _id: string;
    code: string;
    createdAt: string;
    updatedAt: string;
};

export default function KeysOption() {
    const activeSessionVersion = useUserStore(s => s.isAuth ? s.sessionVersion : 0);

    const [value, setValue] = useState('');
    const [keys, setKeys] = useState<AdminKey[]>([]);

    useEffect(() => {
        if (!activeSessionVersion) return;

        const loadKeys = async () => {
            const data = await getAdminKeys();
            setKeys(data.keys);
        }

        loadKeys();
    }, [activeSessionVersion]);

    const handleCreate = async () => {
        if (!activeSessionVersion) return;

        const data = await createAdminKey();
        setKeys(prev => [data.key, ...prev]);
    }

    const handleDelete = async (id: string) => {
        if (!activeSessionVersion) return;

        await deleteAdminKey(id);
        setKeys(prev => prev.filter(key => key._id !== id));
    }

    const filteredKeys = keys.filter(key =>
        key.code.toLowerCase().includes(value.toLowerCase())
    );

    return (
        <>
            <div className={s.find_container}>
                <Input
                    id='admin-key-search-input'
                    value={value}
                    onChangeHandler={setValue}
                    variant='grey'
                    placeholderText='Find key...'
                    styleProps={{
                        width: '85%',
                        height: '75px',
                        margin: '32px 0',
                        borderRadius: 10,
                    }}
                />
                <Button
                    text='Create Key'
                    variant='profile'
                    animation='white-hover'
                    onClick={handleCreate}
                    className={s.button}
                />
            </div>

            <div className={s.cards_container}>
                {filteredKeys.map(key => (
                    <KeyCard
                        key={key._id}
                        keyValue={key.code}
                        onDelete={() => handleDelete(key._id)}
                    />
                ))}
            </div>
        </>
    )
}