import s from './styles.module.scss'
import { AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUserStore } from '@/store/userStore'
import type { SelectedTab } from '../../index'
import { login, register } from '@/api/authApi'

import SignInForm from './components/SignInForm'
import SignUpForm from './components/SignUpForm'

type Props = {
    selectedTab: SelectedTab;
}
type SignIn = { login: string; password: string }
type SignUp = { login: string; password: string; key: string }

export default function InputsFolder({selectedTab}: Props) {
    const [signIn,setSignIn] = useState<SignIn>({login: '', password: ''})
    const [signUp,setSignUp] = useState<SignUp>({login: '', password: '', key: ''})
    
    const setAuth = useUserStore(s => s.setAuth);
    const navigate = useNavigate();

    async function handleSignIn() {
        try {
            const data = await login(signIn.login, signIn.password);

            setAuth(data.user);

            navigate('/main');
        } catch (error) {
            alert(error instanceof Error ? error.message : 'Login failed');
        }
    }

    async function handleSignUp() {
        try {
            const data = await register(signUp.login, signUp.password, signUp.key);
            setAuth(data.user);
            navigate('/main');
        } catch (error) {
            alert(error instanceof Error ? error.message : 'Register failed');
        }
    }

    return (
        <div className={s.inputs_folder}>
            <AnimatePresence mode='wait'>
                {selectedTab === 'signin' && (
                    <SignInForm
                        signIn={signIn}
                        setSignIn={setSignIn}
                        onSubmit={handleSignIn}
                    />
                )}

                {selectedTab === 'signup' && (
                    <SignUpForm
                        signUp={signUp}
                        setSignUp={setSignUp}
                        onSubmit={handleSignUp}
                    />
                )}

            </AnimatePresence>
        </div>
    )
}
