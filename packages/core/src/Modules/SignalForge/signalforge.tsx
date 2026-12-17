import React from 'react';

import { Button } from '@deriv/components';
import { localize } from '@deriv-com/translations';

import SignalForgeCard from './signalforge-card';
import { loadCards, saveCards, newCard } from './signalforge-store';
import type { TSignalForgeCard } from './signalforge-store';

import './signalforge.scss';

const SignalForge = () => {
    const [cards, setCards] = React.useState<TSignalForgeCard[]>(() => loadCards());

    React.useEffect(() => {
        saveCards(cards);
    }, [cards]);

    const handleUpdate = (updated: TSignalForgeCard) => {
        setCards(prev => prev.map(c => (c.id === updated.id ? updated : c)));
    };

    const handleDelete = (id: string) => {
        setCards(prev => prev.filter(c => c.id !== id));
    };

    const handleAdd = () => {
        setCards(prev => [newCard(), ...prev]);
    };

    const sorted = [...cards].sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return 0;
    });

    return (
        <div className='sf-page'>
            <header className='sf-page__header'>
                <div>
                    <h1 className='sf-page__title'>SIGNALFORGE</h1>
                    <p className='sf-page__subtitle'>AI-powered strategy cards · auto-execution on Deriv</p>
                </div>
                <Button primary rounded onClick={handleAdd} text={localize('+ New Strategy')} />
            </header>

            <div className='sf-grid'>
                {sorted.map(card => (
                    <SignalForgeCard key={card.id} card={card} onUpdate={handleUpdate} onDelete={handleDelete} />
                ))}
            </div>
        </div>
    );
};

export default SignalForge;
