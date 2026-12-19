import React from 'react';

import { getStoredToken } from 'Services/oauth';

import type { TAutoTraderConfig } from './auto-trader-settings';
import { useTradeExecutor } from './use-trade-executor';

export type TAutoTraderStatus = 'idle' | 'running' | 'stopped';
export type TTradeResult = 'win' | 'loss' | null;

export type TRecentTrade = {
    index: number;
    result: 'win' | 'loss';
    stake: number;
    pnl: number;
    time: string;
};

export type TAutoTraderState = {
    status: TAutoTraderStatus;
    config: TAutoTraderConfig;
    set_config: (patch: Partial<TAutoTraderConfig>) => void;
    trades_executed: number;
    consecutive_losses: number;
    session_pnl: number;
    daily_loss: number;
    last_trade_result: TTradeResult;
    stop_reason: string | null;
    recent_trades: TRecentTrade[];
};

const DEFAULT_CONFIG: TAutoTraderConfig = {
    stake: 10,
    max_trades: 10,
    stop_after_loss: 3,
    daily_loss_limit: 50,
    take_profit: 20,
    contract_type: 'CALL',
    duration: 5,
    symbol: '',
    barrier: 5,
};

export const useAutoTraderEngine = () => {
    const { place_trade, is_placing, error: trade_error } = useTradeExecutor();

    const [config, set_config_state] = React.useState<TAutoTraderConfig>(DEFAULT_CONFIG);
    const [status, set_status] = React.useState<TAutoTraderStatus>('idle');
    const [trades_executed, set_trades_executed] = React.useState(0);
    const [consecutive_losses, set_consecutive_losses] = React.useState(0);
    const [session_pnl, set_session_pnl] = React.useState(0);
    const [daily_loss, set_daily_loss] = React.useState(0);
    const [last_trade_result, set_last_trade_result] = React.useState<TTradeResult>(null);
    const [stop_reason, set_stop_reason] = React.useState<string | null>(null);
    const [recent_trades, set_recent_trades] = React.useState<TRecentTrade[]>([]);

    const running_ref = React.useRef(false);

    const set_config = (patch: Partial<TAutoTraderConfig>) => {
        set_config_state(prev => ({ ...prev, ...patch }));
    };

    const reset_counters = () => {
        set_trades_executed(0);
        set_consecutive_losses(0);
        set_session_pnl(0);
        set_daily_loss(0);
        set_last_trade_result(null);
        set_stop_reason(null);
        set_recent_trades([]);
    };

    const stop_with_reason = (reason: string) => {
        running_ref.current = false;
        set_status('stopped');
        set_stop_reason(reason);
    };

    const start = async () => {
        if (status === 'running') return;
        reset_counters();
        set_status('running');
        running_ref.current = true;

        let trades = 0;
        let losses = 0;
        let pnl = 0;
        let daily = 0;

        while (running_ref.current) {
            // Check if token is still valid before each trade
            if (!getStoredToken()) {
                stop_with_reason('Session expired — please log in again');
                return;
            }
            if (trades >= config.max_trades) {
                stop_with_reason(`Max trades reached (${config.max_trades})`);
                return;
            }
            if (losses >= config.stop_after_loss) {
                stop_with_reason(`Stop after ${config.stop_after_loss} consecutive losses`);
                return;
            }
            if (daily >= config.daily_loss_limit) {
                stop_with_reason(`Daily loss limit reached ($${config.daily_loss_limit})`);
                return;
            }
            if (config.take_profit > 0 && pnl >= config.take_profit) {
                stop_with_reason(`Take profit reached ($${pnl.toFixed(2)})`);
                return;
            }

            let trade_result = null;
            try {
                // eslint-disable-next-line no-await-in-loop
                trade_result = await place_trade({
                    symbol: config.symbol || (window as any).__deriv_current_symbol || 'R_100',
                    contract_type: config.contract_type,
                    stake: config.stake,
                    barrier: config.barrier,
                    duration: config.duration,
                    duration_unit: 't',
                });
            } catch (err: any) {
                // eslint-disable-next-line no-console
                console.error('[AutoTrader] Trade error:', err);
                trades += 1;
                set_trades_executed(trades);
                set_last_trade_result('loss');
                set_consecutive_losses(prev => {
                    const next = prev + 1;
                    if (next >= config.stop_after_loss) {
                        stop_with_reason(`Stop after ${config.stop_after_loss} consecutive losses`);
                    }
                    return next;
                });
                const now = new Date();
                const failed_index = trades;
                set_recent_trades(prev => {
                    const new_trade = {
                        index: failed_index,
                        result: 'loss' as const,
                        stake: config.stake,
                        pnl: -config.stake,
                        time: now.toLocaleTimeString('en-GB', { hour12: false }),
                    };
                    return [new_trade, ...prev].slice(0, 5);
                });
                // eslint-disable-next-line no-continue
                continue;
            }

            if (!running_ref.current) return;

            if (!trade_result) {
                trades += 1;
                set_trades_executed(trades);
                set_last_trade_result('loss');
                const failed_now = new Date();
                const failed_idx = trades;
                set_recent_trades(prev => {
                    const new_trade = {
                        index: failed_idx,
                        result: 'loss' as const,
                        stake: config.stake,
                        pnl: -config.stake,
                        time: failed_now.toLocaleTimeString('en-GB', { hour12: false }),
                    };
                    return [new_trade, ...prev].slice(0, 5);
                });
                set_consecutive_losses(prev => {
                    const next = prev + 1;
                    if (next >= config.stop_after_loss) {
                        stop_with_reason(`Stop after ${config.stop_after_loss} consecutive losses`);
                    }
                    return next;
                });
                // eslint-disable-next-line no-continue
                continue;
            }

            const result: 'win' | 'loss' = trade_result.won ? 'win' : 'loss';
            const trade_pnl = trade_result.profit;

            trades += 1;
            set_trades_executed(trades);
            set_last_trade_result(result);

            if (result === 'win') {
                pnl += trade_pnl;
                set_session_pnl(pnl);
                losses = 0;
                set_consecutive_losses(0);
            } else {
                pnl += trade_pnl;
                daily += config.stake;
                losses += 1;
                set_session_pnl(pnl);
                set_daily_loss(daily);
                set_consecutive_losses(losses);
            }
            const current_index = trades;

            const now = new Date();
            set_recent_trades(prev => {
                const new_trade = {
                    index: current_index,
                    result,
                    stake: config.stake,
                    pnl: trade_pnl,
                    time: now.toLocaleTimeString('en-GB', { hour12: false }),
                };
                return [new_trade, ...prev].slice(0, 5);
            });
        }
    };

    const stop = () => {
        stop_with_reason('Stopped by user');
    };

    const state: TAutoTraderState = {
        status,
        config,
        set_config,
        trades_executed,
        consecutive_losses,
        session_pnl,
        daily_loss,
        last_trade_result,
        stop_reason,
        recent_trades,
    };

    return { state, start, stop };
};
