import React from 'react';

import { Input } from '@deriv/components';
import { localize } from '@deriv-com/translations';

export type TAutoTraderConfig = {
    stake: number;
    max_trades: number;
    stop_after_loss: number;
    daily_loss_limit: number;
    take_profit: number;
    contract_type: string;
    duration: number;
    barrier: number;
    symbol: string;
    growth_rate: number;
};

const SYMBOL_OPTIONS = [
    { code: 'R_10', name: 'Volatility 10' },
    { code: 'R_25', name: 'Volatility 25' },
    { code: 'R_50', name: 'Volatility 50' },
    { code: 'R_75', name: 'Volatility 75' },
    { code: 'R_100', name: 'Volatility 100' },
    { code: '1HZ10V', name: 'Volatility 10 (1s)' },
    { code: '1HZ25V', name: 'Volatility 25 (1s)' },
    { code: '1HZ50V', name: 'Volatility 50 (1s)' },
    { code: '1HZ75V', name: 'Volatility 75 (1s)' },
    { code: '1HZ100V', name: 'Volatility 100 (1s)' },
];

type TProps = {
    config: TAutoTraderConfig;
    disabled: boolean;
    on_change: (patch: Partial<TAutoTraderConfig>) => void;
};

const AutoTraderSettings = ({ config, disabled, on_change }: TProps) => {
    const handle_numeric = (key: keyof TAutoTraderConfig) => (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = Number(e.target.value);
        if (!isNaN(value) && value >= 0) {
            on_change({ [key]: value } as Partial<TAutoTraderConfig>);
        }
    };

    return (
        <div className='etb-auto-settings'>
            <div className='etb-auto-settings__group'>
                <div className='etb-auto-settings__group-label'>POSITION</div>
                <div className='etb-auto-settings__field'>
                    <label className='etb-auto-settings__field-label'>{localize('Stake (USD)')}</label>
                    <Input
                        type='number'
                        value={String(config.stake)}
                        onChange={handle_numeric('stake')}
                        disabled={disabled}
                        min='0.35'
                        step='0.01'
                    />
                </div>
                <div className='etb-auto-settings__field'>
                    <label className='etb-auto-settings__field-label'>{localize('Duration (ticks)')}</label>
                    <Input
                        type='number'
                        value={String(config.duration)}
                        onChange={handle_numeric('duration')}
                        disabled={disabled}
                        min='1'
                        step='1'
                    />
                </div>
                <div className='etb-auto-settings__field'>
                    <label className='etb-auto-settings__field-label'>{localize('Contract Type')}</label>
                    <select
                        className='etb-auto-settings__select'
                        value={config.contract_type}
                        onChange={e => on_change({ contract_type: e.target.value })}
                        disabled={disabled}
                    >
                        <option value='CALL'>{localize('Rise')}</option>
                        <option value='PUT'>{localize('Fall')}</option>
                        <option value='DIGITOVER'>{localize('Over')}</option>
                        <option value='DIGITUNDER'>{localize('Under')}</option>
                        <option value='DIGITEVEN'>{localize('Even')}</option>
                        <option value='DIGITODD'>{localize('Odd')}</option>
                        <option value='DIGITMATCH'>{localize('Matches')}</option>
                        <option value='DIGITDIFF'>{localize('Differs')}</option>
                        <option value='ACCU'>{localize('Accumulators')}</option>
                    </select>
                </div>
                <div className='etb-auto-settings__field'>
                    <label className='etb-auto-settings__field-label'>{localize('Barrier (digit 0-9)')}</label>
                    <Input
                        type='number'
                        value={String(config.barrier ?? 5)}
                        onChange={handle_numeric('barrier')}
                        disabled={disabled}
                        min='0'
                        max='9'
                    />
                </div>
                <div className='etb-auto-settings__field'>
                    <label className='etb-auto-settings__field-label'>{localize('Market')}</label>
                    <select
                        className='etb-auto-settings__select'
                        value={config.symbol}
                        onChange={e => on_change({ symbol: e.target.value })}
                        disabled={disabled}
                    >
                        <option value=''>{localize('Use trade screen symbol')}</option>
                        {SYMBOL_OPTIONS.map(opt => (
                            <option key={opt.code} value={opt.code}>
                                {opt.name}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className='etb-auto-settings__group'>
                <div className='etb-auto-settings__group-label'>LIMITS</div>
                <div className='etb-auto-settings__field'>
                    <label className='etb-auto-settings__field-label'>{localize('Maximum Trades')}</label>
                    <Input
                        type='number'
                        value={String(config.max_trades)}
                        onChange={handle_numeric('max_trades')}
                        disabled={disabled}
                        min='1'
                        step='1'
                    />
                </div>
                <div className='etb-auto-settings__field'>
                    <label className='etb-auto-settings__field-label'>
                        {localize('Stop After Consecutive Losses')}
                    </label>
                    <Input
                        type='number'
                        value={String(config.stop_after_loss)}
                        onChange={handle_numeric('stop_after_loss')}
                        disabled={disabled}
                        min='1'
                        step='1'
                    />
                </div>
                <div className='etb-auto-settings__field'>
                    <label className='etb-auto-settings__field-label'>{localize('Daily Loss Limit (USD)')}</label>
                    <Input
                        type='number'
                        value={String(config.daily_loss_limit)}
                        onChange={handle_numeric('daily_loss_limit')}
                        disabled={disabled}
                        min='0'
                        step='1'
                    />
                </div>
                <div className='etb-auto-settings__field'>
                    <label className='etb-auto-settings__field-label'>{localize('Take Profit (USD)')}</label>
                    <Input
                        type='number'
                        value={String(config.take_profit)}
                        onChange={handle_numeric('take_profit')}
                        disabled={disabled}
                        min='0'
                        step='1'
                    />
                </div>
            </div>
        </div>
    );
};

export default AutoTraderSettings;
