import React from 'react';

import { useTicks } from 'Modules/AIAnalysis/use-ticks';
import { useTradeExecutor } from 'Modules/AutoTrader/use-trade-executor';

import type { TCondition, TSignalForgeCard } from './signalforge-store';

export type TSignalForgeTrade = {
    time: string;
    result: 'win' | 'loss' | 'failed';
    stake: number;
    pnl: number;
    contract_type: string;
};

export type TSignalForgeEngineState = {
    running: boolean;
    last_trade: TSignalForgeTrade | null;
    total_pnl: number;
    trades_count: number;
    last_error: string | null;
};

const DIGIT_BARRIER_CONTRACTS = ['DIGITOVER', 'DIGITUNDER', 'DIGITMATCH', 'DIGITDIFF'];

const trade_to_contract = (trade: string): string => {
    const map: Record<string, string> = {
        Even: 'DIGITEVEN',
        Odd: 'DIGITODD',
        Over: 'DIGITOVER',
        Under: 'DIGITUNDER',
        Rise: 'CALL',
        Fall: 'PUT',
        Match: 'DIGITMATCH',
        Differ: 'DIGITDIFF',
    };
    return map[trade] ?? 'DIGITEVEN';
};

const last_digit = (price: number): number => {
    const str = price.toFixed(4);
    return Number(str[str.length - 1]);
};

const compare = (value: number, operator: string, target: number): boolean => {
    switch (operator) {
        case '≥':
            return value >= target;
        case '≤':
            return value <= target;
        case '>':
            return value > target;
        case '<':
            return value < target;
        case '=':
            return value === target;
        default:
            return false;
    }
};

const evaluate_condition = (
    prices: number[],
    cond: TCondition,
    card: TSignalForgeCard
): { met: boolean; contract_type: string } | null => {
    const lookback = Math.max(1, Math.floor(cond.lookback));
    if (prices.length < lookback + 1) return null;

    const recent = prices.slice(-lookback);
    const digits = recent.map(last_digit);
    const contract_type = trade_to_contract(cond.trade);

    // Even / Odd
    if (card.kind === 'even_odd_digits' || card.kind === 'even_odd_pct') {
        const even_count = digits.filter(d => d % 2 === 0).length;
        const pct = (even_count / lookback) * 100;
        const is_even = cond.pattern.toLowerCase() === 'even';
        const matched = is_even ? pct : 100 - pct;
        return {
            met: compare(matched, cond.operator, cond.percent),
            contract_type,
        };
    }

    // Over / Under
    if (card.kind === 'over_under_digits' || card.kind === 'over_under_pct') {
        const barrier = card.barrier;
        const over_count = digits.filter(d => d > barrier).length;
        const pct = (over_count / lookback) * 100;
        const is_over = cond.pattern.toLowerCase() === 'over';
        const matched = is_over ? pct : 100 - pct;
        return {
            met: compare(matched, cond.operator, cond.percent),
            contract_type,
        };
    }

    // Rise / Fall
    if (card.kind === 'rise_fall') {
        let up = 0;
        let down = 0;
        for (let i = 1; i < recent.length; i++) {
            if (recent[i] > recent[i - 1]) up++;
            else if (recent[i] < recent[i - 1]) down++;
        }
        const total = up + down || 1;
        const up_pct = (up / total) * 100;
        const is_rise = cond.pattern.toLowerCase() === 'rise';
        const matched = is_rise ? up_pct : 100 - up_pct;
        return {
            met: compare(matched, cond.operator, cond.percent),
            contract_type,
        };
    }

    // Matches / Differs
    if (card.kind === 'matches') {
        const barrier = card.barrier;
        const match_count = digits.filter(d => d === barrier).length;
        const pct = (match_count / lookback) * 100;
        const is_match = cond.pattern.toLowerCase() === 'match';
        const matched = is_match ? pct : 100 - pct;
        return {
            met: compare(matched, cond.operator, cond.percent),
            contract_type,
        };
    }

    return null;
};

export const useSignalForgeEngine = (
    card: TSignalForgeCard,
    on_update: (patch: Partial<TSignalForgeCard>) => void
): TSignalForgeEngineState => {
    const { prices } = useTicks(card.symbol);
    const { place_trade, is_placing } = useTradeExecutor();

    const [last_trade, set_last_trade] = React.useState<TSignalForgeTrade | null>(null);
    const [total_pnl, set_total_pnl] = React.useState<number>(0);
    const [trades_count, set_trades_count] = React.useState<number>(0);
    const [last_error, set_last_error] = React.useState<string | null>(null);

    const last_evaluated_length = React.useRef<number>(0);
    const last_trade_time = React.useRef<number>(0);
    const is_placing_ref = React.useRef<boolean>(false);

    React.useEffect(() => {
        is_placing_ref.current = is_placing;
    }, [is_placing]);

    React.useEffect(() => {
        if (!card.running) return;
        if (is_placing_ref.current) return;
        if (prices.length === 0) return;
        if (prices.length <= last_evaluated_length.current) return;

        last_evaluated_length.current = prices.length;

        // Debounce — wait 2s after last trade
        const now = Date.now();
        if (now - last_trade_time.current < 2000) return;

        const condition = card.conditions[0];
        if (!condition) return;

        const evaluation = evaluate_condition(prices, condition, card);
        if (!evaluation || !evaluation.met) return;

        // Place the trade
        last_trade_time.current = now;

        const stake = Math.max(0.35, card.stake);
        const contract_type = evaluation.contract_type;
        const needs_barrier = DIGIT_BARRIER_CONTRACTS.includes(contract_type);

        // eslint-disable-next-line no-console
        console.log('[SignalForge] Condition met — placing trade:', {
            symbol: card.symbol,
            contract_type,
            stake,
            barrier: needs_barrier ? (card.barrier ?? 5) : undefined,
        });

        place_trade({
            symbol: card.symbol,
            contract_type,
            stake,
            duration: card.ticks,
            duration_unit: 't',
            barrier: needs_barrier ? (card.barrier ?? 5) : undefined,
        })
            .then(result => {
                if (!result) {
                    set_last_error('Trade failed');
                    set_last_trade({
                        time: new Date().toLocaleTimeString('en-GB', { hour12: false }),
                        result: 'failed',
                        stake,
                        pnl: 0,
                        contract_type,
                    });
                    return;
                }

                const result_type: 'win' | 'loss' = result.won ? 'win' : 'loss';
                set_last_trade({
                    time: new Date().toLocaleTimeString('en-GB', { hour12: false }),
                    result: result_type,
                    stake,
                    pnl: result.profit,
                    contract_type,
                });
                set_total_pnl(prev => prev + result.profit);
                set_trades_count(prev => prev + 1);
                set_last_error(null);
            })
            .catch((err: any) => {
                // eslint-disable-next-line no-console
                console.error('[SignalForge] Trade error:', err?.message || err);
                set_last_error(err?.message || 'Trade failed');
            });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [prices.length, card.running, card.symbol, card.conditions[0]?.trade, card.stake, card.barrier, card.ticks]);

    return {
        running: card.running,
        last_trade,
        total_pnl,
        trades_count,
        last_error,
    };
};
