import React from 'react';

import { fetchOTP } from 'Services/accounts-api';

export type TTradeConfig = {
    symbol: string;
    contract_type: string;
    stake: number;
    duration: number;
    duration_unit: 't' | 's' | 'm';
    barrier?: number | string;
    growth_rate?: number;
};

export type TTradeResult = {
    contract_id: string;
    won: boolean;
    profit: number;
    payout: number;
    entry_spot: number;
    entry_time: number;
    exit_time?: number;
};

const open_ws = (url: string, timeout_ms = 10000): Promise<WebSocket> => {
    return new Promise((resolve, reject) => {
        const ws = new WebSocket(url);
        const timer = setTimeout(() => {
            ws.close();
            reject(new Error('WS connection timeout'));
        }, timeout_ms);
        ws.onopen = () => {
            clearTimeout(timer);
            resolve(ws);
        };
        ws.onerror = () => {
            clearTimeout(timer);
            reject(new Error('WS connection failed'));
        };
    });
};

const ws_send = (ws: WebSocket, request: any): void => {
    ws.send(JSON.stringify(request));
};

export const useTradeExecutor = () => {
    const [is_placing, set_is_placing] = React.useState(false);
    const [last_result, set_last_result] = React.useState<TTradeResult | null>(null);
    const [error, set_error] = React.useState<string | null>(null);

    const place_trade = React.useCallback(async (config: TTradeConfig): Promise<TTradeResult | null> => {
        set_is_placing(true);
        set_error(null);

        let ws: WebSocket | null = null;
        let settlement_resolve: ((r: TTradeResult) => void) | null = null;
        let settlement_reject: ((e: Error) => void) | null = null;
        let proposal_resolve: ((p: any) => void) | null = null;
        let proposal_reject: ((e: Error) => void) | null = null;
        let buy_resolve: ((b: any) => void) | null = null;
        let buy_reject: ((e: Error) => void) | null = null;

        try {
            const loginid = localStorage.getItem('active_loginid');
            if (!loginid) throw new Error('No active account — please log in');

            // Fresh OTP + fresh WS for this trade
            const otp_url = await fetchOTP(loginid);
            ws = await open_ws(otp_url);

            // Unified message handler — dispatches to proposal/buy/settlement resolvers
            ws.onmessage = (event: MessageEvent) => {
                try {
                    const data = JSON.parse(event.data);
                    if (data.msg_type === 'proposal') {
                        if (proposal_reject && proposal_resolve) {
                            if (data.error) proposal_reject(new Error(data.error.message || 'Proposal failed'));
                            else if (data.proposal) proposal_resolve(data.proposal);
                            else proposal_reject(new Error('No proposal in response'));
                            proposal_resolve = null;
                            proposal_reject = null;
                        }
                    } else if (data.msg_type === 'buy') {
                        if (buy_reject && buy_resolve) {
                            if (data.error) buy_reject(new Error(data.error.message || 'Buy failed'));
                            else if (data.buy) buy_resolve(data.buy);
                            else buy_reject(new Error('No buy in response'));
                            buy_resolve = null;
                            buy_reject = null;
                        }
                    } else if (data.msg_type === 'proposal_open_contract' && data.proposal_open_contract) {
                        const c = data.proposal_open_contract;
                        if (String(c.is_sold) === 'true' || c.is_sold === 1 || c.is_sold === true) {
                            if (settlement_resolve) {
                                settlement_resolve({
                                    contract_id: String(c.contract_id),
                                    won: Number(c.profit) > 0,
                                    profit: Number(c.profit),
                                    payout: Number(c.payout),
                                    entry_spot: Number(c.entry_spot),
                                    entry_time: Number(c.date_start) * 1000,
                                    exit_time: c.date_expiry ? Number(c.date_expiry) * 1000 : undefined,
                                });
                                settlement_resolve = null;
                                settlement_reject = null;
                            }
                        }
                    }
                } catch {
                    /* ignore */
                }
            };

            // 1. Proposal
            const proposal: any = await new Promise((resolve, reject) => {
                proposal_resolve = resolve;
                proposal_reject = reject;
                const timer = setTimeout(() => reject(new Error('Proposal timeout')), 15000);
                // Store timer for cleanup — attach to promise via closure
                const _orig_resolve = resolve;
                proposal_resolve = (p: any) => {
                    clearTimeout(timer);
                    _orig_resolve(p);
                };
                const is_accumulator = config.contract_type === 'ACCU';
                const needs_barrier = !is_accumulator && config.barrier !== undefined;
                ws_send(ws, {
                    proposal: 1,
                    amount: config.stake,
                    basis: 'stake',
                    contract_type: config.contract_type,
                    currency: 'USD',
                    underlying_symbol: config.symbol,
                    ...(is_accumulator
                        ? { growth_rate: config.growth_rate ?? 0.03 }
                        : { duration: config.duration, duration_unit: config.duration_unit }),
                    ...(needs_barrier && { barrier: String(config.barrier) }),
                });
            });

            if (!proposal?.id) throw new Error('No proposal id');

            // 2. Buy with subscribe: 1 — enables proposal_open_contract stream
            const buy: any = await new Promise((resolve, reject) => {
                buy_resolve = resolve;
                buy_reject = reject;
                const timer = setTimeout(() => reject(new Error('Buy timeout')), 30000);
                const _orig_resolve = resolve;
                buy_resolve = (b: any) => {
                    clearTimeout(timer);
                    _orig_resolve(b);
                };
                ws_send(ws, {
                    buy: proposal.id,
                    price: proposal.ask_price,
                    subscribe: 1, // ← enables contract tracking stream
                });
            });

            const contract_id = buy?.contract_id;
            if (!contract_id) throw new Error('No contract_id');

            // 3a. For ACCU — sell after 10 seconds (no fixed duration)
            if (config.contract_type === 'ACCU') {
                await new Promise(resolve => setTimeout(resolve, 10000));
                ws_send(ws, {
                    sell: contract_id,
                    price: 0, // sell at market
                });
            }

            // 3b. Settlement — listen for proposal_open_contract with is_sold
            const result: TTradeResult = await new Promise((resolve, reject) => {
                settlement_resolve = resolve;
                settlement_reject = reject;
                const timer = setTimeout(() => reject(new Error('Settlement timeout (120s)')), 120000);
                const _orig_resolve = resolve;
                settlement_resolve = (r: TTradeResult) => {
                    clearTimeout(timer);
                    _orig_resolve(r);
                };
            });

            set_last_result(result);
            return result;
        } catch (err: any) {
            // eslint-disable-next-line no-console
            console.error('[TradeExecutor] Error:', err?.message || err);
            set_error(err?.message || 'Trade failed');
            return null;
        } finally {
            try {
                if (ws && ws.readyState === WebSocket.OPEN) ws.close();
            } catch {
                /* ignore */
            }
            set_is_placing(false);
        }
    }, []);

    return { place_trade, is_placing, last_result, error };
};
