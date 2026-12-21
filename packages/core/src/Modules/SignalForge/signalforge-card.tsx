import React from 'react';

import { useSignalForgeEngine } from './signalforge-engine';
import type { TCondition, TSignalForgeCard } from './signalforge-store';

type TProps = {
    card: TSignalForgeCard;
    onUpdate: (card: TSignalForgeCard) => void;
    onDelete: (id: string) => void;
};

const SignalForgeCard = ({ card, onUpdate, onDelete }: TProps) => {
    const engine = useSignalForgeEngine(card, patch => onUpdate({ ...card, ...patch }));

    const updateField = <K extends keyof TSignalForgeCard>(key: K, value: TSignalForgeCard[K]) => {
        onUpdate({ ...card, [key]: value });
    };

    const updateCondition = (cond_id: string, patch: Partial<TCondition>) => {
        const next_conditions = card.conditions.map(c => (c.id === cond_id ? { ...c, ...patch } : c));
        onUpdate({ ...card, conditions: next_conditions });
    };

    const toggle_running = () => {
        updateField('running', !card.running);
    };

    return (
        <div className='sf-card' style={{ borderTopColor: card.accent }}>
            <div className='sf-card__header'>
                <div className='sf-card__title-row'>
                    <span className='sf-card__icon' style={{ background: card.accent }}>
                        {card.icon}
                    </span>
                    <input
                        className='sf-card__title'
                        value={card.title}
                        onChange={e => updateField('title', e.target.value)}
                        disabled={card.running}
                    />
                </div>
                <div className='sf-card__actions'>
                    <button
                        className={`sf-card__pin ${card.pinned ? 'sf-card__pin--active' : ''}`}
                        onClick={() => updateField('pinned', !card.pinned)}
                        title='Pin'
                        type='button'
                    >
                        ★
                    </button>
                    <button
                        className='sf-card__delete'
                        onClick={() => onDelete(card.id)}
                        title='Delete'
                        type='button'
                        disabled={card.running}
                    >
                        ×
                    </button>
                </div>
            </div>

            <div className='sf-card__body'>
                <div className='sf-card__row'>
                    <label>Symbol</label>
                    <input
                        value={card.symbol}
                        onChange={e => updateField('symbol', e.target.value)}
                        disabled={card.running}
                    />
                </div>
                <div className='sf-card__row'>
                    <label>Ticks</label>
                    <input
                        type='number'
                        value={card.ticks}
                        onChange={e => updateField('ticks', Number(e.target.value))}
                        disabled={card.running}
                    />
                </div>
                <div className='sf-card__row'>
                    <label>Stake (USD)</label>
                    <input
                        type='number'
                        step='0.1'
                        value={card.stake}
                        onChange={e => updateField('stake', Number(e.target.value))}
                        disabled={card.running}
                    />
                </div>
                <div className='sf-card__row'>
                    <label>Barrier</label>
                    <input
                        type='number'
                        value={card.barrier}
                        onChange={e => updateField('barrier', Number(e.target.value))}
                        disabled={card.running}
                    />
                </div>
            </div>

            <div className='sf-card__conditions'>
                <div className='sf-card__conditions-title'>Conditions</div>
                {card.conditions.map(cond => (
                    <div key={cond.id} className='sf-card__condition'>
                        <span>Last</span>
                        <input
                            type='number'
                            value={cond.lookback}
                            onChange={e => updateCondition(cond.id, { lookback: Number(e.target.value) })}
                            disabled={card.running}
                        />
                        <span>ticks have</span>
                        <input
                            value={cond.pattern}
                            onChange={e => updateCondition(cond.id, { pattern: e.target.value })}
                            disabled={card.running}
                        />
                        <select
                            value={cond.operator}
                            onChange={e => updateCondition(cond.id, { operator: e.target.value })}
                            disabled={card.running}
                        >
                            <option value='≥'>≥</option>
                            <option value='≤'>≤</option>
                            <option value='>'>&gt;</option>
                            <option value='<'>&lt;</option>
                            <option value='='>=</option>
                        </select>
                        <input
                            type='number'
                            value={cond.percent}
                            onChange={e => updateCondition(cond.id, { percent: Number(e.target.value) })}
                            disabled={card.running}
                        />
                        <span>% → trade</span>
                        <select
                            value={cond.trade}
                            onChange={e => updateCondition(cond.id, { trade: e.target.value })}
                            disabled={card.running}
                        >
                            <option>Even</option>
                            <option>Odd</option>
                            <option>Over</option>
                            <option>Under</option>
                            <option>Rise</option>
                            <option>Fall</option>
                            <option>Match</option>
                            <option>Differ</option>
                        </select>
                    </div>
                ))}
            </div>

            <div className='sf-card__footer'>
                <button
                    className={`sf-card__run ${card.running ? 'sf-card__run--active' : ''}`}
                    onClick={toggle_running}
                    type='button'
                >
                    {card.running ? '■ STOP' : '▶ START'}
                </button>
                <span className='sf-card__status'>{card.running ? 'RUNNING' : 'IDLE'}</span>
            </div>

            {/* TRADE LOG — engine state */}
            {engine.trades_count > 0 && (
                <div className='sf-card__log'>
                    <div className='sf-card__log-row'>
                        <span className='sf-card__log-label'>Trades</span>
                        <span className='sf-card__log-value'>{engine.trades_count}</span>
                    </div>
                    <div className='sf-card__log-row'>
                        <span className='sf-card__log-label'>Total P&L</span>
                        <span
                            className={`sf-card__log-value ${
                                engine.total_pnl >= 0 ? 'sf-card__log-value--win' : 'sf-card__log-value--loss'
                            }`}
                        >
                            {engine.total_pnl >= 0 ? '+' : ''}${engine.total_pnl.toFixed(2)}
                        </span>
                    </div>
                    {engine.last_trade && (
                        <div className='sf-card__log-row'>
                            <span className='sf-card__log-label'>Last trade</span>
                            <span className={`sf-card__log-value sf-card__log-value--${engine.last_trade.result}`}>
                                {engine.last_trade.result.toUpperCase()} · {engine.last_trade.pnl >= 0 ? '+' : ''}$
                                {engine.last_trade.pnl.toFixed(2)}
                            </span>
                        </div>
                    )}
                </div>
            )}

            {engine.last_error && <div className='sf-card__error'>{engine.last_error}</div>}
        </div>
    );
};

export default SignalForgeCard;
