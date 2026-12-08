type TSignal = 'BUY' | 'SELL' | 'NEUTRAL';

type TTrackedSignal = {
    signal: TSignal;
    entry_price: number;
    entry_time: number;
    price_at_5_ticks: number | null;
    outcome: 'win' | 'loss' | 'neutral' | 'pending';
};

/**
 * Compute performance by tracking each signal's entry price,
 * then checking what the price was 5 ticks AFTER the signal.
 *
 * BUY wins if price went UP by >0.01% within 5 ticks.
 * SELL wins if price went DOWN by >0.01% within 5 ticks.
 * NEUTRAL wins if price stayed within ±0.01% within 5 ticks.
 */
export const computePerformance = (
    tracked_signals: TTrackedSignal[]
): {
    win_rate: number;
    wins: number;
    total: number;
    best_streak: number;
    current_streak: number;
    current_streak_signal: TSignal;
} => {
    const completed = tracked_signals.filter(s => s.outcome !== 'pending' && s.outcome !== 'neutral');

    if (completed.length === 0) {
        return {
            win_rate: 0,
            wins: 0,
            total: 0,
            best_streak: 0,
            current_streak: 0,
            current_streak_signal: 'NEUTRAL',
        };
    }

    let wins = 0;
    let best_streak = 0;
    let temp_streak = 0;
    let current_streak = 0;
    let current_streak_signal: TSignal = 'NEUTRAL';

    completed.forEach(sig => {
        if (sig.outcome === 'win') {
            wins += 1;
            if (sig.signal === current_streak_signal || current_streak_signal === 'NEUTRAL') {
                current_streak += 1;
                current_streak_signal = sig.signal;
            } else {
                current_streak = 1;
                current_streak_signal = sig.signal;
            }
            temp_streak = current_streak;
            if (temp_streak > best_streak) best_streak = temp_streak;
        } else {
            current_streak = 0;
            temp_streak = 0;
        }
    });

    return {
        win_rate: Math.round((wins / completed.length) * 100),
        wins,
        total: completed.length,
        best_streak,
        current_streak,
        current_streak_signal,
    };
};

export type { TTrackedSignal };
