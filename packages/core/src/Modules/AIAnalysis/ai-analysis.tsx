import React from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import { observer } from 'mobx-react-lite';

import { Button } from '@deriv/components';
import { StandaloneChevronLeftRegularIcon, StandaloneChevronRightRegularIcon } from '@deriv/quill-icons';
import { routes } from '@deriv/shared';
import { localize } from '@deriv-com/translations';

import { analyze, TAnalysis } from './indicators';
import { useTicks } from './use-ticks';
import { computePerformance, TTrackedSignal } from './helpers/signal-performance';

import './ai-analysis.scss';

const STORAGE_KEY = 'ai_analysis_last_symbol';
const DEFAULT_SYMBOL = 'R_100';

const useCurrentSymbol = (): string => {
    const location = useLocation();
    return React.useMemo(() => {
        const params = new URLSearchParams(location.search);
        const from_url = params.get('symbol');
        if (from_url) return from_url;
        try {
            return localStorage.getItem(STORAGE_KEY) ?? DEFAULT_SYMBOL;
        } catch {
            return DEFAULT_SYMBOL;
        }
    }, [location.search]);
};

type TSignal = 'BUY' | 'SELL' | 'NEUTRAL';
type TSignalHistoryItem = { signal: TSignal; entry_price: number; entry_time: number };

const AIAnalysis = observer(() => {
    const history = useHistory();
    const current_symbol = useCurrentSymbol();
    const { prices, tick_count, error, loading } = useTicks(current_symbol);
    const analysis: TAnalysis | null = analyze(prices);

    const [signal_history, set_signal_history] = React.useState<TSignalHistoryItem[]>([]);
    const [trackedSignals, setTrackedSignals] = React.useState<TTrackedSignal[]>([]);
    const [last_signal, set_last_signal] = React.useState<string | null>(null);
    const [price_flash, set_price_flash] = React.useState<'up' | 'down' | null>(null);
    const [price_flash_key, set_price_flash_key] = React.useState(0);
    const [signal_changed, set_signal_changed] = React.useState(false);
    const prev_price_ref = React.useRef<number>(0);

    const [trade_stake, set_trade_stake] = React.useState(10);
    const [trade_duration, set_trade_duration] = React.useState(5);

    const current_price = prices.length > 0 ? prices[prices.length - 1] : 0;

    // Track signal changes with entry price
    React.useEffect(() => {
        if (!analysis || !current_price) return;
        if (analysis.signal !== last_signal) {
            set_last_signal(analysis.signal);
            const time = Date.now();
            set_signal_history(prev => [
                ...prev.slice(-19),
                { signal: analysis.signal, entry_price: current_price, entry_time: time },
            ]);
            setTrackedSignals(prev => [
                ...prev,
                {
                    signal: analysis.signal,
                    entry_price: current_price,
                    entry_time: time,
                    price_at_5_ticks: null,
                    outcome: 'pending',
                },
            ]);
            set_signal_changed(true);
            setTimeout(() => set_signal_changed(false), 800);
        }
    }, [analysis?.signal, last_signal, current_price]);

    // Resolve outcomes for pending signals
    React.useEffect(() => {
        if (prices.length === 0) return;
        setTrackedSignals(prev => {
            const updated = prev.map(sig => {
                if (sig.outcome !== 'pending') return sig;
                // Wait until at least 5 ticks have passed since entry
                const ticks_since_entry = signal_history.filter(s => s.entry_time <= sig.entry_time).length;
                // Simplified: use current price after a threshold time
                const time_elapsed = Date.now() - sig.entry_time;
                if (time_elapsed < 6000) return sig; // wait at least 6 seconds

                const diff_pct = ((current_price - sig.entry_price) / sig.entry_price) * 100;
                let outcome: TTrackedSignal['outcome'] = 'neutral';
                if (sig.signal === 'BUY' && diff_pct > 0.005) outcome = 'win';
                else if (sig.signal === 'BUY' && diff_pct < -0.005) outcome = 'loss';
                else if (sig.signal === 'SELL' && diff_pct < -0.005) outcome = 'win';
                else if (sig.signal === 'SELL' && diff_pct > 0.005) outcome = 'loss';
                else if (sig.signal === 'NEUTRAL' && Math.abs(diff_pct) < 0.01) outcome = 'win';

                return { ...sig, outcome, price_at_5_ticks: current_price };
            });
            return updated;
        });
    }, [prices.length, current_price, signal_history.length]);

    // Price flash on each tick
    React.useEffect(() => {
        if (current_price === 0 || current_price === prev_price_ref.current) return;
        const direction = current_price > prev_price_ref.current ? 'up' : 'down';
        set_price_flash(direction);
        set_price_flash_key(prev => prev + 1);
        prev_price_ref.current = current_price;
        const timer = setTimeout(() => set_price_flash(null), 600);
        return () => clearTimeout(timer);
    }, [current_price]);

    const now = new Date();
    const time_str = now.toLocaleTimeString('en-GB', { hour12: false });

    const last_sma_fast = prices.length >= 5 ? prices.slice(-5).reduce((a, b) => a + b, 0) / 5 : 0;
    const last_sma_slow = prices.length >= 20 ? prices.slice(-20).reduce((a, b) => a + b, 0) / 20 : 0;
    const spread = last_sma_slow > 0 ? ((last_sma_fast - last_sma_slow) / last_sma_slow) * 100 : 0;

    const performance = computePerformance(trackedSignals);

    const expected_payout = (trade_stake * 1.9).toFixed(2);
    const potential_profit = (trade_stake * 0.9).toFixed(2);

    if (loading && tick_count === 0) {
        return (
            <div className='etb-ai'>
                <div className='etb-ai__hero-bar'>
                    <Button
                        icon={<StandaloneChevronLeftRegularIcon />}
                        onClick={() => history.push(routes.trade)}
                        secondary
                        small
                        text={localize('Back to Trade')}
                    />
                </div>
                <div className='etb-ai__loading'>
                    <div className='etb-ai__loading-spinner' />
                    <div className='etb-body'>Loading market data for {current_symbol}...</div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className='etb-ai'>
                <div className='etb-ai__hero-bar'>
                    <Button
                        icon={<StandaloneChevronLeftRegularIcon />}
                        onClick={() => history.push(routes.trade)}
                        secondary
                        small
                        text={localize('Back to Trade')}
                    />
                </div>
                <div className='etb-ai__error'>{error}</div>
            </div>
        );
    }

    if (!analysis) {
        return (
            <div className='etb-ai'>
                <div className='etb-ai__hero-bar'>
                    <Button
                        icon={<StandaloneChevronLeftRegularIcon />}
                        onClick={() => history.push(routes.trade)}
                        secondary
                        small
                        text={localize('Back to Trade')}
                    />
                </div>
                <div className='etb-ai__loading'>
                    <div className='etb-body'>Collecting data... {tick_count} / 20 ticks</div>
                </div>
            </div>
        );
    }

    const signal_color = analysis.signal === 'BUY' ? '#10b981' : analysis.signal === 'SELL' ? '#ef4444' : '#f59e0b';
    const risk_color = analysis.risk === 'LOW' ? '#10b981' : analysis.risk === 'MEDIUM' ? '#f59e0b' : '#ef4444';

    return (
        <div className='etb-ai'>
            {/* HERO BAR */}
            <div className='etb-ai__hero-bar'>
                <div className='etb-ai__hero-left'>
                    <Button
                        className='etb-ai__back-btn'
                        icon={<StandaloneChevronLeftRegularIcon />}
                        onClick={() => history.push(routes.trade)}
                        secondary
                        text={localize('Back to Trade')}
                    />
                    <Button
                        className='etb-ai__auto-trader-btn'
                        icon={<StandaloneChevronRightRegularIcon />}
                        onClick={() => history.push(routes.auto_trader)}
                        primary
                        text={localize('Auto-Trader')}
                    />
                </div>
                <div className='etb-ai__hero-center'>
                    <div className='etb-ai__hero-symbol'>{current_symbol}</div>
                    <div
                        key={price_flash_key}
                        className={`etb-ai__hero-price etb-number ${
                            price_flash ? `etb-ai__hero-price--flash-${price_flash}` : ''
                        }`}
                    >
                        {current_price.toFixed(2)}
                    </div>
                </div>
                <div className='etb-ai__hero-right'>
                    <div className='etb-ai__live-pill'>
                        <span className='etb-dot' /> LIVE
                    </div>
                    <div className='etb-ai__timestamp etb-number'>{time_str}</div>
                </div>
            </div>

            {/* MAIN GRID */}
            <div className='etb-ai__grid'>
                <div className={`etb-ai__signal-card ${signal_changed ? 'etb-ai__signal-card--changing' : ''}`}>
                    <div className='etb-ai__signal-label'>SIGNAL</div>
                    <div
                        className='etb-ai__signal-value'
                        style={{ color: signal_color, textShadow: `0 0 40px ${signal_color}40` }}
                    >
                        {analysis.signal}
                    </div>

                    <div className='etb-ai__confidence-block'>
                        <div className='etb-ai__confidence-header'>
                            <span className='etb-ai__confidence-label'>CONFIDENCE</span>
                            <span className='etb-ai__confidence-value etb-number'>{analysis.confidence}%</span>
                        </div>
                        <div className='etb-ai__confidence-bar'>
                            <div
                                className='etb-ai__confidence-fill'
                                style={{
                                    width: `${analysis.confidence}%`,
                                    background: `linear-gradient(90deg, #3b82f6 0%, ${signal_color} 100%)`,
                                }}
                            />
                        </div>
                    </div>

                    <div className='etb-ai__risk-block'>
                        <span className='etb-ai__risk-label'>RISK</span>
                        <span className='etb-ai__risk-value' style={{ color: risk_color, borderColor: risk_color }}>
                            {analysis.risk}
                        </span>
                    </div>

                    <div className='etb-ai__live-tick-counter'>
                        <div className='etb-ai__live-tick-dot' />
                        <span className='etb-number'>{tick_count}</span> ticks received
                    </div>
                </div>

                <div className='etb-ai__indicators'>
                    <div className='etb-ai__indicators-header'>
                        <span className='etb-ai__indicators-title'>INDICATORS</span>
                        <span className='etb-ai__indicators-updated etb-number'>updated {time_str}</span>
                    </div>
                    <div className='etb-ai__indicator-row'>
                        <span className='etb-ai__indicator-label'>Trend</span>
                        <span
                            className='etb-ai__indicator-value'
                            style={{
                                color:
                                    analysis.trend === 'Bullish'
                                        ? '#10b981'
                                        : analysis.trend === 'Bearish'
                                          ? '#ef4444'
                                          : '#94a3b8',
                            }}
                        >
                            {analysis.trend}
                        </span>
                    </div>
                    <div className='etb-ai__indicator-row'>
                        <span className='etb-ai__indicator-label'>Momentum</span>
                        <span className='etb-ai__indicator-value'>{analysis.momentum}</span>
                    </div>
                    <div className='etb-ai__indicator-row'>
                        <span className='etb-ai__indicator-label'>Volatility</span>
                        <span className='etb-ai__indicator-value'>{analysis.volatility}</span>
                    </div>
                    <div className='etb-ai__indicator-row'>
                        <span className='etb-ai__indicator-label'>Fast SMA (5t)</span>
                        <span className='etb-ai__indicator-value etb-number'>{last_sma_fast.toFixed(3)}</span>
                    </div>
                    <div className='etb-ai__indicator-row'>
                        <span className='etb-ai__indicator-label'>Slow SMA (20t)</span>
                        <span className='etb-ai__indicator-value etb-number'>{last_sma_slow.toFixed(3)}</span>
                    </div>
                    <div className='etb-ai__indicator-row'>
                        <span className='etb-ai__indicator-label'>Spread</span>
                        <span
                            className='etb-ai__indicator-value etb-number'
                            style={{ color: spread >= 0 ? '#10b981' : '#ef4444' }}
                        >
                            {spread >= 0 ? '+' : ''}
                            {spread.toFixed(3)}%
                        </span>
                    </div>
                </div>
            </div>

            {/* SIGNAL HISTORY */}
            <div className='etb-ai__history'>
                <div className='etb-ai__history-header'>
                    <span className='etb-ai__history-label'>SIGNAL HISTORY</span>
                    <div className='etb-ai__history-legend'>
                        <span className='etb-ai__legend-item'>
                            <span className='etb-ai__legend-dot etb-ai__legend-dot--buy' /> Buy
                        </span>
                        <span className='etb-ai__legend-item'>
                            <span className='etb-ai__legend-dot etb-ai__legend-dot--neutral' /> Neutral
                        </span>
                        <span className='etb-ai__legend-item'>
                            <span className='etb-ai__legend-dot etb-ai__legend-dot--sell' /> Sell
                        </span>
                    </div>
                </div>
                <div className='etb-ai__history-strip'>
                    {signal_history.length === 0 ? (
                        <span className='etb-ai__history-empty'>Waiting for first signal change...</span>
                    ) : (
                        signal_history.map((item, i) => (
                            <div
                                key={i}
                                className={`etb-ai__history-pill etb-ai__history-pill--${item.signal.toLowerCase()}`}
                                title={`${item.signal} at ${new Date(item.entry_time).toLocaleTimeString('en-GB')}`}
                            />
                        ))
                    )}
                </div>
            </div>

            {/* TOOL CARDS ROW */}
            <div className='etb-ai__tools'>
                {/* PERFORMANCE CARD */}
                <div className='etb-ai__tool-card'>
                    <div className='etb-ai__tool-header'>
                        <span className='etb-ai__tool-label'>SIGNAL PERFORMANCE</span>
                        <span className='etb-ai__tool-badge'>
                            {performance.total === 0 ? 'Collecting' : `${performance.total} tracked`}
                        </span>
                    </div>
                    <div className='etb-ai__performance-grid'>
                        <div className='etb-ai__performance-stat'>
                            <div
                                className='etb-ai__performance-value etb-number'
                                style={{
                                    color:
                                        performance.win_rate >= 60
                                            ? '#10b981'
                                            : performance.win_rate >= 40
                                              ? '#f59e0b'
                                              : performance.total === 0
                                                ? '#94a3b8'
                                                : '#ef4444',
                                }}
                            >
                                {performance.total === 0 ? '—' : `${performance.win_rate}%`}
                            </div>
                            <div className='etb-ai__performance-caption'>
                                {performance.total === 0
                                    ? 'no data yet'
                                    : `${performance.wins}/${performance.total} correct`}
                            </div>
                        </div>
                        <div className='etb-ai__performance-stat'>
                            <div className='etb-ai__performance-value etb-number'>{performance.best_streak || '—'}</div>
                            <div className='etb-ai__performance-caption'>best streak</div>
                        </div>
                    </div>
                    <div className='etb-ai__performance-current'>
                        <span className='etb-ai__performance-caption'>Current streak:</span>
                        <span
                            className='etb-ai__performance-current-value'
                            style={{
                                color:
                                    performance.current_streak_signal === 'BUY'
                                        ? '#10b981'
                                        : performance.current_streak_signal === 'SELL'
                                          ? '#ef4444'
                                          : '#f59e0b',
                            }}
                        >
                            {performance.current_streak} {performance.current_streak_signal}
                        </span>
                    </div>
                </div>

                {/* QUICK TRADE CARD */}
                <div className='etb-ai__tool-card'>
                    <div className='etb-ai__tool-header'>
                        <span className='etb-ai__tool-label'>TRADE THIS SIGNAL</span>
                    </div>
                    <div className='etb-ai__quick-trade'>
                        <div className='etb-ai__trade-field'>
                            <span className='etb-ai__trade-label'>Stake</span>
                            <div className='etb-ai__trade-input-wrapper'>
                                <span className='etb-ai__trade-currency'>$</span>
                                <input
                                    type='number'
                                    className='etb-ai__trade-input etb-number'
                                    value={trade_stake}
                                    min='0.35'
                                    onChange={e => set_trade_stake(Number(e.target.value) || 0)}
                                />
                            </div>
                        </div>
                        <div className='etb-ai__trade-field'>
                            <span className='etb-ai__trade-label'>Duration</span>
                            <div className='etb-ai__trade-input-wrapper'>
                                <input
                                    type='number'
                                    className='etb-ai__trade-input etb-number'
                                    value={trade_duration}
                                    min='1'
                                    onChange={e => set_trade_duration(Number(e.target.value) || 0)}
                                />
                                <span className='etb-ai__trade-unit'>ticks</span>
                            </div>
                        </div>
                    </div>
                    <div className='etb-ai__trade-preview'>
                        <div className='etb-ai__trade-preview-row'>
                            <span>Contract</span>
                            <span
                                className='etb-ai__trade-preview-value'
                                style={{ color: signal_color, fontWeight: 700 }}
                            >
                                {analysis.signal === 'BUY' ? 'Rise' : analysis.signal === 'SELL' ? 'Fall' : 'Skip'}
                            </span>
                        </div>
                        <div className='etb-ai__trade-preview-row'>
                            <span>Expected payout</span>
                            <span className='etb-ai__trade-preview-value etb-number'>${expected_payout}</span>
                        </div>
                        <div className='etb-ai__trade-preview-row'>
                            <span>Potential profit</span>
                            <span className='etb-ai__trade-preview-value etb-number' style={{ color: '#10b981' }}>
                                +${potential_profit}
                            </span>
                        </div>
                    </div>
                    <Button
                        className='etb-ai__trade-btn'
                        primary
                        large
                        text={analysis.signal === 'NEUTRAL' ? 'No clear signal' : `Trade ${analysis.signal}`}
                        disabled={analysis.signal === 'NEUTRAL'}
                        onClick={() => history.push(`${routes.trade}?signal=${analysis.signal}`)}
                    />
                </div>
            </div>

            {/* MARKET ACTIVITY */}
            <div className='etb-ai__market'>
                <div className='etb-ai__section-header'>
                    <div className='etb-ai__section-label'>MARKET ACTIVITY</div>
                    <div className='etb-ai__section-subtitle'>Last 60 seconds</div>
                </div>
                <div className='etb-ai__market-grid'>
                    <div className='etb-ai__market-stat'>
                        <div className='etb-ai__market-stat-value etb-number'>{tick_count}</div>
                        <div className='etb-ai__market-stat-label'>Ticks received</div>
                    </div>
                    <div className='etb-ai__market-stat'>
                        <div className='etb-ai__market-stat-value etb-number'>
                            {prices.length > 1
                                ? `${Math.max(
                                      ...prices.map((p, i) =>
                                          i === 0 ? 0 : Math.abs(((p - prices[i - 1]) / prices[i - 1]) * 100)
                                      )
                                  ).toFixed(3)}%`
                                : '—'}
                        </div>
                        <div className='etb-ai__market-stat-label'>Largest move</div>
                    </div>
                    <div className='etb-ai__market-stat'>
                        <div
                            className='etb-ai__market-stat-value'
                            style={{
                                color:
                                    analysis.volatility === 'High'
                                        ? '#ef4444'
                                        : analysis.volatility === 'Moderate'
                                          ? '#f59e0b'
                                          : '#10b981',
                            }}
                        >
                            {analysis.volatility}
                        </div>
                        <div className='etb-ai__market-stat-label'>Volatility</div>
                    </div>
                    <div className='etb-ai__market-stat'>
                        <div
                            className='etb-ai__market-stat-value etb-number'
                            style={{ color: spread >= 0 ? '#10b981' : '#ef4444' }}
                        >
                            {spread >= 0 ? '+' : ''}
                            {spread.toFixed(3)}%
                        </div>
                        <div className='etb-ai__market-stat-label'>SMA spread</div>
                    </div>
                </div>

                <div className='etb-ai__moves-list'>
                    <div className='etb-ai__moves-header'>RECENT MOVES</div>
                    {signal_history.length === 0 ? (
                        <div className='etb-ai__moves-empty'>No significant moves detected yet</div>
                    ) : (
                        signal_history
                            .slice(-5)
                            .reverse()
                            .map((item, i) => (
                                <div key={i} className='etb-ai__moves-row'>
                                    <div className='etb-ai__moves-time etb-number'>
                                        {new Date(item.entry_time).toLocaleTimeString('en-GB', { hour12: false })}
                                    </div>
                                    <div className='etb-ai__moves-price etb-number'>${item.entry_price.toFixed(2)}</div>
                                    <div
                                        className={`etb-ai__moves-signal etb-ai__moves-signal--${item.signal.toLowerCase()}`}
                                    >
                                        {item.signal}
                                    </div>
                                </div>
                            ))
                    )}
                </div>
            </div>

            {/* HOW IT WORKS */}
            <div className='etb-ai__how'>
                <div className='etb-ai__section-header'>
                    <div className='etb-ai__section-label'>HOW AI ANALYSIS WORKS</div>
                    <div className='etb-ai__section-subtitle'>3 simple steps</div>
                </div>
                <div className='etb-ai__how-grid'>
                    <div className='etb-ai__how-step'>
                        <div className='etb-ai__how-num'>01</div>
                        <div className='etb-ai__how-title'>Live Ticks</div>
                        <div className='etb-ai__how-desc'>
                            We subscribe to Deriv&apos;s real-time tick stream for your chosen symbol.
                        </div>
                    </div>
                    <div className='etb-ai__how-step'>
                        <div className='etb-ai__how-num'>02</div>
                        <div className='etb-ai__how-title'>Indicators</div>
                        <div className='etb-ai__how-desc'>
                            Two moving averages (5-tick &amp; 20-tick) and volatility are computed on every update.
                        </div>
                    </div>
                    <div className='etb-ai__how-step'>
                        <div className='etb-ai__how-num'>03</div>
                        <div className='etb-ai__how-title'>Signal</div>
                        <div className='etb-ai__how-desc'>
                            A BUY, SELL, or NEUTRAL signal is derived from the SMA crossover, with confidence &amp;
                            risk.
                        </div>
                    </div>
                </div>
            </div>

            {/* DISCLAIMER */}
            <div className='etb-ai__disclaimer'>
                ⓘ Signals are generated from simple technical indicators (moving averages and volatility). They are for
                informational purposes only and do not constitute investment advice.
            </div>
        </div>
    );
});

export default AIAnalysis;
