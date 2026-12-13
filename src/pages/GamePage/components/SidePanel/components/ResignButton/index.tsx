import { useEffect, useId, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import Button from '@/components/UI/Button';
import { SVG } from '@/constants/paths';
import s from './styles.module.scss';

type Props = {
    onResign: () => Promise<void>;
};

export default function ResignButton({ onResign }: Props) {
    const [isOpen, setIsOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const titleId = useId();
    const reduceMotion = useReducedMotion();

    function closeConfirmation() {
        setIsOpen(false);
        containerRef.current?.querySelector('button')?.focus();
    }

    useEffect(() => {
        if (!isOpen) return;

        containerRef.current?.querySelector<HTMLElement>('[role="dialog"] button')?.focus();

        function handlePointerDown(event: PointerEvent) {
            if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
                setIsOpen(false);
            }
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                event.preventDefault();
                closeConfirmation();
            }
        }

        document.addEventListener('pointerdown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('pointerdown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen]);

    async function confirmResignation() {
        if (isSubmitting) return;
        setIsSubmitting(true);
        try {
            await onResign();
            closeConfirmation();
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className={s.container} ref={containerRef}>
            <Button
                icon={SVG.resignIcon}
                variant="glass"
                animation="white-hover"
                active={!isSubmitting}
                onClick={() => isOpen ? closeConfirmation() : setIsOpen(true)}
                className={s.trigger}
            />
            <motion.div
                role="dialog"
                aria-labelledby={titleId}
                aria-hidden={!isOpen}
                inert={!isOpen}
                aria-busy={isSubmitting}
                className={s.confirmation}
                initial={false}
                animate={{ opacity: isOpen ? 1 : 0, y: isOpen || reduceMotion ? 0 : 14 }}
                transition={{ duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' }}
            >
                <p id={titleId} className={s.title}>Are you sure you want to resign?</p>
                <div className={s.actions}>
                    <Button
                        text="Cancel"
                        variant="glass"
                        animation="game"
                        active={!isSubmitting}
                        className={s.action}
                        onClick={closeConfirmation}
                    />
                    <Button
                        text="Resign"
                        variant="red"
                        animation="game"
                        active={!isSubmitting}
                        className={s.action}
                        onClick={confirmResignation}
                    />
                </div>
            </motion.div>
        </div>
    );
}
