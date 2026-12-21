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
                            // Cancel any sell fallback timer
                            if ((window as any).__accu_fallback_timer) {
                                clearTimeout((window as any).__accu_fallback_timer);
                                (window as any).__accu_fallback_timer = null;
                            }
                            if (settlement_resolve) {
                                const raw_profit = Number(c.profit);
                                const safe_profit = isNaN(raw_profit) ? -config.stake : raw_profit;
                                settlement_resolve({
                                    contract_id: String(c.contract_id),
                                    won: safe_profit > 0,
                                    profit: safe_profit,
                                    payout: Number(c.payout) || 0,
                                    entry_spot: Number(c.entry_spot) || 0,
                                    entry_time: Number(c.date_start) * 1000 || 0,
                                    exit_time: c.date_expiry ? Number(c.date_expiry) * 1000 : undefined,
                                });
                                settlement_resolve = null;
                                settlement_reject = null;
                            }
                        }
                    } else if (data.msg_type === 'sell') {
                        // ACCU sell response — success OR error
                        if (data.error) {
                            // Sell failed — contract already settled (barrier hit)
                            // The proposal_open_contract is_sold message should have the real result
                            // Wait a short moment, then resolve as loss if nothing came
                            if (settlement_resolve) {
                                // Don't resolve immediately — the is_sold message may arrive
                                // Set a fallback timer
                                const fallback_timer = setTimeout(() => {
                                    if (settlement_resolve) {
                                        settlement_resolve({
                                            contract_id: String(contract_id),
                                            won: false,
                                            profit: -config.stake,
                                            payout: 0,
                                            entry_spot: 0,
                                            entry_time: 0,
                                            exit_time: Date.now(),
                                        });
                                        settlement_resolve = null;
                                        settlement_reject = null;
                                    }
                                }, 3000);
                                // Store the timer to cancel if is_sold arrives first
                                (window as any).__accu_fallback_timer = fallback_timer;
                            }
                        } else if (data.sell) {
                            const s = data.sell;
                            if (settlement_resolve) {
                                const raw_profit = Number(s.profit);
                                const safe_profit = isNaN(raw_profit) ? -config.stake : raw_profit;
                                settlement_resolve({
                                    contract_id: String(s.contract_id),
                                    won: safe_profit > 0,
                                    profit: safe_profit,
                                    payout: Number(s.sold_for) || 0,
                                    entry_spot: 0,
                                    entry_time: 0,
                                    exit_time: Date.now(),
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

            // 3a. Create settlement promise FIRST — so settlement_resolve is set
            //     before any proposal_open_contract is_sold message can arrive
            const settlement_promise = new Promise<TTradeResult>((resolve, reject) => {
                settlement_resolve = resolve;
                settlement_reject = reject;
                const timer = setTimeout(() => reject(new Error('Settlement timeout (120s)')), 120000);
                const _orig_resolve = resolve;
                settlement_resolve = (r: TTradeResult) => {
                    clearTimeout(timer);
                    _orig_resolve(r);
                };
            });

            // 3b. For ACCU — profit-target sell loop (runs while settlement is pending)
            if (config.contract_type === 'ACCU') {
                const accu_target = Math.max(config.stake * 0.2, 0.5); // 20% profit target
                const accu_max_wait = 30000;
                const start_time = Date.now();
                let accu_settled = false;

                const accu_auto_handler = (event: MessageEvent) => {
                    try {
                        const data = JSON.parse(event.data);
                        if (data.msg_type === 'proposal_open_contract' && data.proposal_open_contract) {
                            const c = data.proposal_open_contract;
                            if (String(c.contract_id) === String(contract_id) && (c.is_sold || c.is_sold === true)) {
                                accu_settled = true;
                                ws.removeEventListener('message', accu_auto_handler);
                            }
                        }
                    } catch {
                        /* ignore */
                    }
                };
                ws.addEventListener('message', accu_auto_handler);

                while (!accu_settled && Date.now() - start_time < accu_max_wait) {
                    // eslint-disable-next-line no-await-in-loop
                    await new Promise(resolve => setTimeout(resolve, 1000));
                    if (accu_settled) break;
                    ws_send(ws, { sell: contract_id, price: accu_target });
                }
            }

            // 3c. Await the settlement (resolved by is_sold or sell response)
            const result: TTradeResult = await settlement_promise;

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
