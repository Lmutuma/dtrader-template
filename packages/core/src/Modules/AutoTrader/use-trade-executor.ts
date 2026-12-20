import React from 'react';

import WS from 'Services/ws-methods';

export type TTradeConfig = {
    symbol: string;
    contract_type: string;
    stake: number;
    duration: number;
    duration_unit: 't' | 's' | 'm';
    barrier?: number | string;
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

export const useTradeExecutor = () => {
    const [is_placing, set_is_placing] = React.useState(false);
    const [last_result, set_last_result] = React.useState<TTradeResult | null>(null);
    const [error, set_error] = React.useState<string | null>(null);

    const place_trade = React.useCallback(async (config: TTradeConfig): Promise<TTradeResult | null> => {
        set_is_placing(true);
        set_error(null);

        try {
            // 1. Proposal via existing authenticated WS
            const proposal_request = {
                proposal: 1,
                subscribe: 0,
                amount: config.stake,
                basis: 'stake',
                contract_type: config.contract_type,
                currency: 'USD',
                underlying_symbol: config.symbol,
                duration: config.duration,
                duration_unit: config.duration_unit,
                ...(config.barrier !== undefined && { barrier: String(config.barrier) }),
            };

            const proposal: any = await new Promise((resolve, reject) => {
                const timeout = setTimeout(() => reject(new Error('Proposal timeout (15s)')), 15000);
                let settled = false;
                const subscription = WS.subscribeProposal(proposal_request, (response: any) => {
                    if (settled) return;
                    settled = true;
                    clearTimeout(timeout);
                    try {
                        subscription?.unsubscribe?.();
                    } catch {
                        /* ignore */
                    }
                    if (response.error) {
                        reject(new Error(response.error.message || 'Proposal failed'));
                    } else if (response.proposal) {
                        resolve(response.proposal);
                    } else {
                        reject(new Error('No proposal in response'));
                    }
                });
            });

            // 2. Buy
            const buy_res: any = await WS.buy({
                proposal_id: proposal.id,
                price: proposal.ask_price,
            });

            if (buy_res?.error) {
                throw new Error(buy_res.error.message || 'Buy failed');
            }

            const contract_id = buy_res?.buy?.contract_id;
            if (!contract_id) {
                throw new Error('No contract_id from buy');
            }

            // 3. Settlement tracking via existing WS
            const result: TTradeResult = await new Promise((resolve, reject) => {
                const timeout = setTimeout(() => reject(new Error('Settlement timeout (120s)')), 120000);
                let tracking_sub: any = null;

                tracking_sub = WS.subscribeProposalOpenContract(contract_id, (response: any) => {
                    if (response.error) {
                        clearTimeout(timeout);
                        try {
                            tracking_sub?.unsubscribe?.();
                        } catch {
                            /* ignore */
                        }
                        reject(new Error(response.error.message || 'Tracking failed'));
                        return;
                    }
                    const c = response.proposal_open_contract;
                    if (!c) return;
                    if (c.is_sold) {
                        clearTimeout(timeout);
                        try {
                            tracking_sub?.unsubscribe?.();
                        } catch {
                            /* ignore */
                        }
                        resolve({
                            contract_id: String(c.contract_id),
                            won: Number(c.profit) > 0,
                            profit: Number(c.profit),
                            payout: Number(c.payout),
                            entry_spot: Number(c.entry_spot),
                            entry_time: Number(c.date_start) * 1000,
                            exit_time: c.date_expiry ? Number(c.date_expiry) * 1000 : undefined,
                        });
                    }
                });
            });

            set_last_result(result);
            return result;
        } catch (err: any) {
            // eslint-disable-next-line no-console
            console.error('[TradeExecutor] Error:', err?.message || err);
            set_error(err?.message || 'Trade failed');
            return null;
        } finally {
            set_is_placing(false);
        }
    }, []);

    return { place_trade, is_placing, last_result, error };
};
