import React from 'react';

export type TTickData = {
    quote: number;
    epoch: number;
    symbol: string;
};

type TState = {
    prices: number[];
    tick_count: number;
    error: string | null;
    loading: boolean;
};

const MAX_TICKS = 200;
const WS_URL = 'wss://api.derivws.com/trading/v1/options/ws/public';

export const useTicks = (symbol: string) => {
    const [state, setState] = React.useState<TState>({
        prices: [],
        tick_count: 0,
        error: null,
        loading: true,
    });

    React.useEffect(() => {
        let cancelled = false;
        setState({ prices: [], tick_count: 0, error: null, loading: true });

        const ws = new WebSocket(WS_URL);

        ws.onopen = () => {
            if (cancelled) return;
            // Subscribe to history
            ws.send(
                JSON.stringify({
                    ticks_history: symbol,
                    adjust_start_time: 1,
                    count: MAX_TICKS,
                    end: 'latest',
                    start: 1,
                    style: 'ticks',
                    req_id: 1,
                })
            );
            // Subscribe to live ticks
            ws.send(
                JSON.stringify({
                    ticks: symbol,
                    subscribe: 1,
                    req_id: 2,
                })
            );
        };

        ws.onmessage = e => {
            if (cancelled) return;
            try {
                const data = JSON.parse(e.data);
                if (data.msg_type === 'history' && data.history?.prices) {
                    setState({
                        prices: data.history.prices.slice(-MAX_TICKS),
                        tick_count: data.history.prices.length,
                        error: null,
                        loading: false,
                    });
                } else if (data.msg_type === 'tick' && data.tick) {
                    setState(prev => {
                        const next = [...prev.prices, data.tick.quote];
                        if (next.length > MAX_TICKS) next.splice(0, next.length - MAX_TICKS);
                        return {
                            prices: next,
                            tick_count: prev.tick_count + 1,
                            error: null,
                            loading: false,
                        };
                    });
                }
            } catch {
                /* ignore */
            }
        };

        ws.onerror = () => {
            if (cancelled) return;
            setState(prev => ({ ...prev, error: 'Connection error', loading: false }));
        };

        // Keep-alive every 25s
        const ping = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ time: 1 }));
            }
        }, 25000);

        return () => {
            cancelled = true;
            clearInterval(ping);
            if (ws.readyState === WebSocket.OPEN) ws.close();
        };
    }, [symbol]);

    return state;
};
