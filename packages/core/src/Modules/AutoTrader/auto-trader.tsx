// React import removed (new JSX transform)
import React from 'react';
import { useHistory, useLocation } from 'react-router-dom';

import { Button } from '@deriv/components';
import { StandaloneChartLineUpDownRegularIcon, StandaloneChevronLeftRegularIcon } from '@deriv/quill-icons';
import { routes } from '@deriv/shared';
import { localize } from '@deriv-com/translations';

import AIAnalysis from 'Modules/AIAnalysis/ai-analysis';

import { useAutoTraderEngine } from './auto-trader-engine';
import AutoTraderSettings from './auto-trader-settings';
import AutoTraderStatus from './auto-trader-status';

import './auto-trader.scss';

const AutoTrader = () => {
    const history = useHistory();
    const location = useLocation();
    const { state, start, stop } = useAutoTraderEngine();

    // Apply AI recommendation from the AI Analysis tab (localStorage bridge)
    React.useEffect(() => {
        const ai_symbol = localStorage.getItem('autotrader_ai_symbol');
        const ai_contract = localStorage.getItem('autotrader_ai_contract_type');
        if (ai_symbol) {
            state.set_config({ symbol: ai_symbol });
            localStorage.removeItem('autotrader_ai_symbol');
        }
        if (ai_contract) {
            state.set_config({ contract_type: ai_contract });
            localStorage.removeItem('autotrader_ai_contract_type');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const [active_tab, set_active_tab] = React.useState<'auto' | 'ai'>(() => {
        const params = new URLSearchParams(location.search);
        return params.get('tab') === 'ai' ? 'ai' : 'auto';
    });

    const is_running = state.status === 'running';
    const is_stopped = state.status === 'stopped';

    if (active_tab === 'ai') {
        return (
            <div className='etb-auto'>
                <div className='etb-auto__sub-tabs'>
                    <button
                        className='etb-auto__sub-tab'
                        onClick={() => {
                            set_active_tab('auto');
                            history.replace('/auto-trader');
                        }}
                    >
                        Auto-Trader
                    </button>
                    <button className='etb-auto__sub-tab etb-auto__sub-tab--active'>AI Analysis</button>
                    <button className='etb-auto__sub-tab' onClick={() => history.push(routes.trade)}>
                        ← Back to Trade
                    </button>
                </div>
                <AIAnalysis />
            </div>
        );
    }

    return (
        <div className='etb-auto'>
            <div className='etb-auto__sub-tabs'>
                <button className='etb-auto__sub-tab etb-auto__sub-tab--active'>Auto-Trader</button>
                <button
                    className='etb-auto__sub-tab'
                    onClick={() => {
                        set_active_tab('ai');
                        history.replace('/auto-trader?tab=ai');
                    }}
                >
                    AI Analysis
                </button>
            </div>
            {/* HERO BAR */}
            <div className='etb-auto__hero-bar'>
                <div className='etb-auto__hero-left'>
                    <Button
                        icon={<StandaloneChevronLeftRegularIcon />}
                        onClick={() => history.push(routes.trade)}
                        secondary
                        text={localize('Back to Trade')}
                    />
                    {/* AI Analysis is now a tab — no separate button */}
                </div>
                <div className='etb-auto__hero-center'>
                    <div className='etb-auto__hero-label'>AUTO-TRADER</div>
                    <div className={`etb-auto__status-pill etb-auto__status-pill--${state.status}`}>
                        <span className='etb-auto__status-dot' />
                        {state.status.toUpperCase()}
                    </div>
                </div>
                <div className='etb-auto__hero-right'>
                    <div className='etb-auto__live-pill'>
                        <span className='etb-dot' /> SYSTEM
                    </div>
                </div>
            </div>

            {/* MAIN GRID */}
            <div className='etb-auto__grid'>
                <div className='etb-auto__card'>
                    <div className='etb-auto__card-header'>
                        <div className='etb-auto__card-label'>CONFIGURATION</div>
                        <div className='etb-auto__card-badge'>{is_running ? 'LOCKED' : 'EDITABLE'}</div>
                    </div>
                    <AutoTraderSettings disabled={is_running} on_change={state.set_config} config={state.config} />
                </div>

                <div className='etb-auto__card'>
                    <div className='etb-auto__card-header'>
                        <div className='etb-auto__card-label'>STATUS</div>
                        <div className={`etb-auto__card-badge etb-auto__card-badge--${state.status}`}>
                            {state.status.toUpperCase()}
                        </div>
                    </div>
                    <AutoTraderStatus state={state} />
                </div>
            </div>

            {/* ACTION BUTTONS */}
            <div className='etb-auto__actions'>
                {is_running ? (
                    <Button
                        className='etb-auto__action-btn etb-auto__action-btn--stop'
                        onClick={stop}
                        large
                        text={localize('STOP AUTO-TRADING')}
                    />
                ) : (
                    <Button
                        className='etb-auto__action-btn etb-auto__action-btn--start'
                        onClick={start}
                        large
                        text={localize('START AUTO-TRADING')}
                    />
                )}
                {is_stopped && state.stop_reason && (
                    <div className='etb-auto__stop-reason'>
                        <span className='etb-auto__stop-reason-label'>STOPPED:</span>
                        {state.stop_reason}
                    </div>
                )}
            </div>

            {/* TRADE LOG */}
            <div className='etb-auto__log'>
                <div className='etb-auto__log-header'>
                    <div className='etb-auto__log-label'>TRADE LOG</div>
                    <div className='etb-auto__log-count'>{state.recent_trades.length} / 5 recent</div>
                </div>
                {state.recent_trades.length === 0 ? (
                    <div className='etb-auto__log-empty'>No trades yet — click START AUTO-TRADING to begin</div>
                ) : (
                    <div className='etb-auto__log-list'>
                        {state.recent_trades.map(trade => (
                            <div key={trade.index} className='etb-auto__log-row'>
                                <div className='etb-auto__log-index etb-number'>#{trade.index}</div>
                                <div className='etb-auto__log-time etb-number'>{trade.time}</div>
                                <div className='etb-auto__log-stake etb-number'>${trade.stake.toFixed(2)}</div>
                                <div
                                    className={`etb-auto__log-result ${
                                        trade.result === 'win'
                                            ? 'etb-auto__log-result--win'
                                            : 'etb-auto__log-result--loss'
                                    }`}
                                >
                                    {trade.result.toUpperCase()}
                                </div>
                                <div
                                    className={`etb-auto__log-pnl etb-number ${
                                        trade.pnl >= 0 ? 'etb-auto__log-pnl--win' : 'etb-auto__log-pnl--loss'
                                    }`}
                                >
                                    {trade.pnl >= 0 ? '+' : ''}${trade.pnl.toFixed(2)}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* HOW IT WORKS */}
            <div className='etb-auto__how'>
                <div className='etb-auto__how-header'>
                    <div className='etb-auto__how-label'>HOW AUTO-TRADER WORKS</div>
                    <div className='etb-auto__how-subtitle'>Simulation mode</div>
                </div>
                <div className='etb-auto__how-grid'>
                    <div className='etb-auto__how-step'>
                        <div className='etb-auto__how-num'>01</div>
                        <div className='etb-auto__how-title'>Configure</div>
                        <div className='etb-auto__how-desc'>
                            Set your stake, limits, and contract type. All limits are enforced automatically.
                        </div>
                    </div>
                    <div className='etb-auto__how-step'>
                        <div className='etb-auto__how-num'>02</div>
                        <div className='etb-auto__how-title'>Execute</div>
                        <div className='etb-auto__how-desc'>
                            Trades are placed automatically. Each result is logged with win/loss and P&L.
                        </div>
                    </div>
                    <div className='etb-auto__how-step'>
                        <div className='etb-auto__how-num'>03</div>
                        <div className='etb-auto__how-title'>Stop Safely</div>
                        <div className='etb-auto__how-desc'>
                            Trading stops when any limit is hit — max trades, consecutive losses, or daily loss.
                        </div>
                    </div>
                </div>
            </div>

            {/* DISCLAIMER */}
            <div className='etb-auto__disclaimer'>
                Automated trading involves risk. This is a simulation mode — no real trades are placed until you log in
                to a Deriv account. Always test strategies on a demo account first.
            </div>

            {/* AI ANALYSIS — best market scanner */}
            <div className='etb-auto__ai-section'>
                <AIAnalysis />
            </div>
        </div>
    );
};

export default AutoTrader;
