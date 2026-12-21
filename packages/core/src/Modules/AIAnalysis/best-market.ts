export type TContractType =
    | 'CALL'
    | 'PUT'
    | 'DIGITEVEN'
    | 'DIGITODD'
    | 'DIGITOVER'
    | 'DIGITUNDER'
    | 'DIGITMATCH'
    | 'DIGITDIFF'
    | 'ACCU';

export type TMarketScore = {
    symbol: string;
    name: string;
    score: number;
    reason: string;
};

const VOLATILITY_SYMBOLS: { code: string; name: string }[] = [
    { code: 'R_10', name: 'Volatility 10' },
    { code: 'R_25', name: 'Volatility 25' },
    { code: 'R_50', name: 'Volatility 50' },
    { code: 'R_75', name: 'Volatility 75' },
    { code: 'R_100', name: 'Volatility 100' },
    { code: '1HZ10V', name: 'Volatility 10 (1s)' },
    { code: '1HZ25V', name: 'Volatility 25 (1s)' },
    { code: '1HZ50V', name: 'Volatility 50 (1s)' },
    { code: '1HZ75V', name: 'Volatility 75 (1s)' },
    { code: '1HZ100V', name: 'Volatility 100 (1s)' },
];

const WS_URL = 'wss://api.derivws.com/trading/v1/options/ws/public';
const TICKS_PER_SYMBOL = 100;
const SCAN_TIMEOUT_MS = 15000;

export const CONTRACT_TYPE_LABELS: Record<TContractType, string> = {
    CALL: 'Rise / Fall',
    PUT: 'Rise / Fall',
    DIGITEVEN: 'Even / Odd',
    DIGITODD: 'Even / Odd',
    DIGITOVER: 'Over / Under',
    DIGITUNDER: 'Over / Under',
    DIGITMATCH: 'Matches / Differs',
    DIGITDIFF: 'Matches / Differs',
    ACCU: 'Accumulators',
};

const fetch_ticks_for_symbol = (symbol: string): Promise<number[]> => {
    return new Promise((resolve, reject) => {
        const ws = new WebSocket(WS_URL);
        const timeout = setTimeout(() => {
            ws.close();
            reject(new Error('timeout'));
        }, SCAN_TIMEOUT_MS);

        ws.onopen = () => {
            ws.send(
                JSON.stringify({
                    ticks_history: symbol,
                    adjust_start_time: 1,
                    count: TICKS_PER_SYMBOL,
                    end: 'latest',
                    start: 1,
                    style: 'ticks',
                    req_id: 1,
                })
            );
        };

        ws.onmessage = e => {
            try {
                const data = JSON.parse(e.data);
                if (data.msg_type === 'history' && data.history?.prices) {
                    clearTimeout(timeout);
                    ws.close();
                    resolve(data.history.prices as number[]);
                }
            } catch {
                /* ignore */
            }
        };

        ws.onerror = () => {
            clearTimeout(timeout);
            reject(new Error('ws error'));
        };
    });
};

const last_digit = (price: number): number => {
    const str = price.toFixed(4);
    return Number(str[str.length - 1]);
};

const score_symbol = (prices: number[], contract_type: TContractType): { score: number; reason: string } => {
    if (prices.length < 20) return { score: 0, reason: 'insufficient data' };

    const digits = prices.map(last_digit);
    const recent = digits.slice(-50);

    if (contract_type === 'CALL' || contract_type === 'PUT') {
        // Trend strength: % of consecutive up/down moves in dominant direction
        let up = 0;
        let down = 0;
        for (let i = 1; i < prices.length; i++) {
            if (prices[i] > prices[i - 1]) up++;
            else if (prices[i] < prices[i - 1]) down++;
        }
        const total = up + down || 1;
        const dominant_pct = (Math.max(up, down) / total) * 100;
        return {
            score: dominant_pct,
            reason: `${Math.max(up, down)} of ${total} moves ${up > down ? 'up' : 'down'} (${dominant_pct.toFixed(1)}%)`,
        };
    }

    if (contract_type === 'DIGITEVEN' || contract_type === 'DIGITODD') {
        const even_count = recent.filter(d => d % 2 === 0).length;
        const odd_count = recent.length - even_count;
        const even_pct = (even_count / recent.length) * 100;
        const odd_pct = (odd_count / recent.length) * 100;
        const dominant = Math.max(even_pct, odd_pct);
        return {
            score: dominant,
            reason: `${dominant.toFixed(1)}% ${even_pct > odd_pct ? 'even' : 'odd'} in last ${recent.length} ticks`,
        };
    }

    if (contract_type === 'DIGITOVER') {
        const over = recent.filter(d => d > 4).length;
        const pct = (over / recent.length) * 100;
        return { score: pct, reason: `${pct.toFixed(1)}% digits over 4` };
    }

    if (contract_type === 'DIGITUNDER') {
        const under = recent.filter(d => d < 5).length;
        const pct = (under / recent.length) * 100;
        return { score: pct, reason: `${pct.toFixed(1)}% digits under 5` };
    }

    if (contract_type === 'DIGITMATCH' || contract_type === 'DIGITDIFF') {
        const counts: Record<number, number> = {};
        recent.forEach(d => {
            counts[d] = (counts[d] || 0) + 1;
        });
        const max_count = Math.max(...Object.values(counts));
        const pct = (max_count / recent.length) * 100;
        return { score: pct, reason: `most frequent digit ${pct.toFixed(1)}%` };
    }

    if (contract_type === 'ACCU') {
        // Accumulators: stability = low std dev of returns
        const returns: number[] = [];
        for (let i = 1; i < prices.length; i++) {
            returns.push((prices[i] - prices[i - 1]) / prices[i - 1]);
        }
        const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
        const variance = returns.reduce((a, b) => a + (b - mean) ** 2, 0) / returns.length;
        const std = Math.sqrt(variance);
        const score = 100 - std * 10000; // lower std = higher score
        return { score: Math.max(0, score), reason: `return std dev ${(std * 100).toFixed(3)}%` };
    }

    return { score: 0, reason: 'unsupported contract' };
};

export const findBestMarket = async (contract_type: TContractType): Promise<TMarketScore[]> => {
    const results = await Promise.all(
        VOLATILITY_SYMBOLS.map(async sym => {
            try {
                const prices = await fetch_ticks_for_symbol(sym.code);
                const { score, reason } = score_symbol(prices, contract_type);
                return { symbol: sym.code, name: sym.name, score, reason };
            } catch {
                return { symbol: sym.code, name: sym.name, score: 0, reason: 'fetch failed' };
            }
        })
    );
    return results.sort((a, b) => b.score - a.score);
};
