import React from 'react';

import { analyze } from './indicators';
import { useTicks } from './use-ticks';

const TOP_SYMBOLS = [
    { code: 'R_100', name: 'Volatility 100' },
    { code: 'R_75', name: 'Volatility 75' },
    { code: '1HZ100V', name: 'Vol 100 (1s)' },
    { code: 'frxEURUSD', name: 'EUR/USD' },
];

type TSymbolSignal = {
    code: string;
    name: string;
    signal: 'BUY' | 'SELL' | 'NEUTRAL';
    confidence: number;
    price: number;
};

export const useTopSymbols = (): TSymbolSignal[] => {
    // Note: this spawns 4 extra tick subscriptions
    // To keep it lightweight, we only compute the signal once per mount
    const [signals, setSignals] = React.useState<TSymbolSignal[]>([]);

    const symbol_tick_0 = useTicks(TOP_SYMBOLS[0].code);
    const symbol_tick_1 = useTicks(TOP_SYMBOLS[1].code);
    const symbol_tick_2 = useTicks(TOP_SYMBOLS[2].code);
    const symbol_tick_3 = useTicks(TOP_SYMBOLS[3].code);

    React.useEffect(() => {
        const ticks_map = [symbol_tick_0, symbol_tick_1, symbol_tick_2, symbol_tick_3];
        const results: TSymbolSignal[] = [];

        TOP_SYMBOLS.forEach((symbol, i) => {
            const tick_data = ticks_map[i];
            const analysis = analyze(tick_data.prices);
            if (analysis && tick_data.prices.length > 0) {
                results.push({
                    code: symbol.code,
                    name: symbol.name,
                    signal: analysis.signal,
                    confidence: analysis.confidence,
                    price: tick_data.prices[tick_data.prices.length - 1],
                });
            }
        });

        setSignals(results);
    }, [
        symbol_tick_0.prices.length,
        symbol_tick_1.prices.length,
        symbol_tick_2.prices.length,
        symbol_tick_3.prices.length,
    ]);

    return signals;
};
