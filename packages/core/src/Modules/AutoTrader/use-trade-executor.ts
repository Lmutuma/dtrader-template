import React from 'react';

import { fetchOTP } from 'Services/accounts-api';
import WS from 'Services/ws-methods';

export type TTradeConfig = {
    symbol: string;
    contract_type: string; // CALL, PUT, DIGITEVEN, DIGITODD, DIGITOVER, DIGITUNDER, ACCU, etc.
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

const wait_for_ws_open = (max_ms = 5000): Promise<void> => {
    return new Promise((resolve, reject) => {
        const start = Date.now();
        const check = () => {
            if (WS.isReady?.() || WS.connection?.readyState === 1) {
                resolve();
            } else if (Date.now() - start > max_ms) {
                reject(new Error('WebSocket reconnect timeout'));
            } else {
                setTimeout(check, 100);
            }
        };
        check();
    });
};

const ensure_ws_connected = async (): Promise<void> => {
    // Check if the WS is already open
    if (WS.isReady?.() || WS.connection?.readyState === 1) {
        return;
    }

    // WS is not ready — fetch a fresh OTP and reconnect
    const loginid = localStorage.getItem('active_loginid');
    if (!loginid) {
        throw new Error('No active account — please log in again');
    }

    // eslint-disable-next-line no-console
    console.log('[TradeExecutor] WS not ready, fetching fresh OTP...');

    const fresh_otp = await fetchOTP(loginid);
    WS.setWSUrl?.(fresh_otp);
    WS.closeAndOpenNewConnection?.();

    await wait_for_ws_open();
    // eslint-disable-next-line no-console
    console.log('[TradeExecutor] WS reconnected with fresh OTP');
};

export const useTradeExecutor = () => {
    const [is_placing, set_is_placing] = React.useState(false);
    const [last_result, set_last_result] = React.useState<TTradeResult | null>(null);
    const [error, set_error] = React.useState<string | null>(null);

    const place_trade = React.useCallback(async (config: TTradeConfig): Promise<TTradeResult | null> => {
        set_is_placing(true);
        set_error(null);

        try {
            // 0. Ensure WS is connected (reconnect with fresh OTP if needed)
            await ensure_ws_connected();

            // 1. Subscribe to proposal — get one response then unsubscribe
            const proposal = await new Promise<any>((resolve, reject) => {
                const req = {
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

                const timeout = setTimeout(() => {
                    reject(new Error('Proposal timeout (15s)'));
                }, 15000);

                let settled = false;
                WS.subscribeProposal(req, (response: any) => {
                    if (settled) return;
                    settled = true;
                    clearTimeout(timeout);
                    if (response.error) {
                        reject(new Error(response.error.message || 'Proposal failed'));
                    } else if (response.proposal) {
                        resolve(response.proposal);
                    } else {
                        reject(new Error('No proposal in response'));
                    }
                });
            });

            // 2. Buy — returns Promise
            const buy_response: any = await WS.buy({
                proposal_id: proposal.id,
                price: proposal.ask_price,
            });

            if (buy_response?.error) {
                throw new Error(buy_response.error.message || 'Buy failed');
            }

            const contract_id = buy_response?.buy?.contract_id;
            if (!contract_id) {
                throw new Error('No contract_id returned from buy');
            }

            // 3. Track contract until is_sold
            const result: TTradeResult = await new Promise((resolve, reject) => {
                const timeout = setTimeout(() => {
                    reject(new Error('Contract tracking timeout'));
                }, 60000); // 60s max wait

                WS.subscribeProposalOpenContract(contract_id, (response: any) => {
                    if (response.error) {
                        clearTimeout(timeout);
                        reject(new Error(response.error.message || 'Contract tracking failed'));
                        return;
                    }
                    const contract = response.proposal_open_contract;
                    if (!contract) return;
                    if (contract.is_sold) {
                        clearTimeout(timeout);
                        resolve({
                            contract_id,
                            won: Number(contract.profit) > 0,
                            profit: Number(contract.profit),
                            payout: Number(contract.payout),
                            entry_spot: Number(contract.entry_spot),
                            entry_time: contract.date_start * 1000,
                            exit_time: contract.date_expiry ? contract.date_expiry * 1000 : undefined,
                        });
                    }
                });
            });

            set_last_result(result);
            return result;
        } catch (err: any) {
            set_error(err?.message || 'Trade failed');
            return null;
        } finally {
            set_is_placing(false);
        }
    }, []);

    return { place_trade, is_placing, last_result, error };
};
