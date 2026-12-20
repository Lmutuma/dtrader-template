import React from 'react';

import { fetchOTP } from 'Services/accounts-api';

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

const open_ws = (url: string, timeout_ms = 10000): Promise<WebSocket> => {
    return new Promise((resolve, reject) => {
        const ws = new WebSocket(url);
        const timer = setTimeout(() => {
            ws.close();
            reject(new Error('WebSocket connection timeout'));
        }, timeout_ms);

        ws.onopen = () => {
            clearTimeout(timer);
            resolve(ws);
        };

        ws.onerror = () => {
            clearTimeout(timer);
            reject(new Error('WebSocket connection failed'));
        };
    });
};

const ws_send_and_wait = (ws: WebSocket, request: any, expected_msg_type: string, timeout_ms = 15000): Promise<any> => {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            reject(new Error(`${expected_msg_type} timeout (${timeout_ms}ms)`));
        }, timeout_ms);

        const handler = (event: MessageEvent) => {
            try {
                const data = JSON.parse(event.data);
                if (data.msg_type === expected_msg_type) {
                    clearTimeout(timer);
                    ws.removeEventListener('message', handler);
                    if (data.error) {
                        reject(new Error(data.error.message || `${expected_msg_type} failed`));
                    } else {
                        resolve(data);
                    }
                }
            } catch {
                /* ignore */
            }
        };

        ws.addEventListener('message', handler);
        ws.send(JSON.stringify(request));
    });
};

const ws_wait_for_settlement = (ws: WebSocket, contract_id: string, timeout_ms = 120000): Promise<TTradeResult> => {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            reject(new Error('Contract settlement timeout'));
        }, timeout_ms);

        const handler = (event: MessageEvent) => {
            try {
                const data = JSON.parse(event.data);
                if (data.msg_type === 'proposal_open_contract' && data.proposal_open_contract) {
                    const c = data.proposal_open_contract;
                    if (String(c.contract_id) === String(contract_id) && c.is_sold) {
                        clearTimeout(timer);
                        ws.removeEventListener('message', handler);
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
                }
            } catch {
                /* ignore */
            }
        };

        ws.addEventListener('message', handler);
        ws.send(
            JSON.stringify({
                proposal_open_contract: 1,
                contract_id,
                subscribe: 1,
            })
        );
    });
};

export const useTradeExecutor = () => {
    const [is_placing, set_is_placing] = React.useState(false);
    const [last_result, set_last_result] = React.useState<TTradeResult | null>(null);
    const [error, set_error] = React.useState<string | null>(null);

    const place_trade = React.useCallback(async (config: TTradeConfig): Promise<TTradeResult | null> => {
        set_is_placing(true);
        set_error(null);

        let ws: WebSocket | null = null;

        try {
            const loginid = localStorage.getItem('active_loginid');
            if (!loginid) {
                throw new Error('No active account — please log in again');
            }

            // 1. Fetch a fresh OTP for this trade
            const otp_url = await fetchOTP(loginid);

            // 2. Open a fresh WS connection with the OTP
            ws = await open_ws(otp_url);

            // 3. Send proposal request
            const proposal_request = {
                proposal: 1,
                amount: config.stake,
                basis: 'stake',
                contract_type: config.contract_type,
                currency: 'USD',
                underlying_symbol: config.symbol,
                duration: config.duration,
                duration_unit: config.duration_unit,
                ...(config.barrier !== undefined && { barrier: String(config.barrier) }),
            };

            const proposal_res = await ws_send_and_wait(ws, proposal_request, 'proposal');
            const proposal = proposal_res.proposal;
            if (!proposal?.id) {
                throw new Error('No proposal id in response');
            }

            // 4. Buy
            const buy_request = {
                buy: proposal.id,
                price: proposal.ask_price,
            };

            const buy_res = await ws_send_and_wait(ws, buy_request, 'buy', 30000);
            const contract_id = buy_res.buy?.contract_id;
            if (!contract_id) {
                throw new Error('No contract_id in buy response');
            }

            // 5. Wait for settlement
            const result = await ws_wait_for_settlement(ws, String(contract_id));

            set_last_result(result);
            return result;
        } catch (err: any) {
            set_error(err?.message || 'Trade failed');
            return null;
        } finally {
            // Always close the WS after the trade
            try {
                if (ws && ws.readyState === WebSocket.OPEN) {
                    ws.close();
                }
            } catch {
                /* ignore */
            }
            set_is_placing(false);
        }
    }, []);

    return { place_trade, is_placing, last_result, error };
};
