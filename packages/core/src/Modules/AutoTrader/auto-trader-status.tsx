// React import removed (new JSX transform)

import { localize } from '@deriv-com/translations';

import type { TAutoTraderState } from './auto-trader-engine';

type TProps = {
    state: TAutoTraderState;
};

const AutoTraderStatus = ({ state }: TProps) => {
    const format_money = (n: number) => `$${n.toFixed(2)}`;

    const trades_pct = state.config.max_trades > 0 ? (state.trades_executed / state.config.max_trades) * 100 : 0;
    const losses_pct =
        state.config.stop_after_loss > 0 ? (state.consecutive_losses / state.config.stop_after_loss) * 100 : 0;
    const daily_pct = state.config.daily_loss_limit > 0 ? (state.daily_loss / state.config.daily_loss_limit) * 100 : 0;

    return (
        <div className='etb-auto-status'>
            <div className='etb-auto-status__stat'>
                <div className='etb-auto-status__stat-label'>{localize('Session P&L')}</div>
                <div
                    className={`etb-auto-status__stat-value etb-number ${
                        state.session_pnl >= 0
                            ? 'etb-auto-status__stat-value--profit'
                            : 'etb-auto-status__stat-value--loss'
                    }`}
                >
                    {format_money(state.session_pnl)}
                </div>
            </div>

            <div className='etb-auto-status__progress'>
                <div className='etb-auto-status__progress-header'>
                    <span>{localize('Trades')}</span>
                    <span className='etb-number'>
                        {state.trades_executed} / {state.config.max_trades}
                    </span>
                </div>
                <div className='etb-auto-status__progress-bar'>
                    <div className='etb-auto-status__progress-fill' style={{ width: `${trades_pct}%` }} />
                </div>
            </div>

            <div className='etb-auto-status__progress'>
                <div className='etb-auto-status__progress-header'>
                    <span>{localize('Consecutive losses')}</span>
                    <span className='etb-number'>
                        {state.consecutive_losses} / {state.config.stop_after_loss}
                    </span>
                </div>
                <div className='etb-auto-status__progress-bar'>
                    <div
                        className='etb-auto-status__progress-fill etb-auto-status__progress-fill--warning'
                        style={{ width: `${losses_pct}%` }}
                    />
                </div>
            </div>

            <div className='etb-auto-status__progress'>
                <div className='etb-auto-status__progress-header'>
                    <span>{localize('Daily loss')}</span>
                    <span className='etb-number'>
                        {format_money(state.daily_loss)} / {format_money(state.config.daily_loss_limit)}
                    </span>
                </div>
                <div className='etb-auto-status__progress-bar'>
                    <div
                        className='etb-auto-status__progress-fill etb-auto-status__progress-fill--danger'
                        style={{ width: `${daily_pct}%` }}
                    />
                </div>
            </div>

            {state.last_trade_result && (
                <div className='etb-auto-status__last'>
                    <span className='etb-auto-status__last-label'>{localize('Last trade')}</span>
                    <span
                        className={`etb-auto-status__last-result ${
                            state.last_trade_result === 'win'
                                ? 'etb-auto-status__last-result--win'
                                : 'etb-auto-status__last-result--loss'
                        }`}
                    >
                        {state.last_trade_result.toUpperCase()}
                    </span>
                </div>
            )}
        </div>
    );
};

export default AutoTraderStatus;
