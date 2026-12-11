import React from 'react';
import { useHistory } from 'react-router-dom';
import { observer } from 'mobx-react-lite';

import { Button } from '@deriv/components';
import { redirectToLogin, redirectToSignUp, routes } from '@deriv/shared';
import { useStore } from '@deriv/stores';
import { localize } from '@deriv-com/translations';

import './landing.scss';

const Landing = observer(() => {
    const { client } = useStore();
    const { is_logged_in } = client;
    const history = useHistory();

    const handleLogin = async () => {
        if (is_logged_in) {
            history.push(routes.trade);
        } else {
            await redirectToLogin();
        }
    };

    const handleSignUp = () => {
        redirectToSignUp();
    };

    const go_to_trade = handleLogin;

    const [live_price, set_live_price] = React.useState(1926.53);
    const [live_delta, set_live_delta] = React.useState(0.42);

    React.useEffect(() => {
        const interval = setInterval(() => {
            const delta = (Math.random() - 0.5) * 2;
            set_live_price(prev => +(prev + delta).toFixed(2));
            set_live_delta(+(delta * 0.5).toFixed(2));
        }, 2000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className='etb-landing etb-noise'>
            <div
                className='etb-glow etb-glow--blue'
                style={{ top: '-200px', right: '-100px', width: '600px', height: '600px' }}
            />
            <div
                className='etb-glow etb-glow--cyan'
                style={{ top: '40%', left: '-200px', width: '500px', height: '500px' }}
            />

            {/* NAV */}
            <header className='etb-landing__nav'>
                <div className='etb-landing__nav-inner'>
                    <div className='etb-landing__brand'>
                        <div className='etb-landing__brand-mark' />
                        <span>Phil Trading Hub</span>
                    </div>
                    <nav className='etb-landing__nav-links'>
                        <a href='#features'>Features</a>
                        <a href='#faq'>FAQ</a>
                    </nav>
                    <div className='etb-landing__nav-actions'>
                        <Button secondary rounded text={localize('Sign Up')} onClick={handleSignUp} />
                        <Button primary rounded text={localize('Log In')} onClick={handleLogin} />
                    </div>
                </div>
            </header>

            {/* TICKER BAR */}
            <div className='etb-ticker'>
                <div className='etb-ticker__track'>
                    {[
                        { name: 'Volatility 100 (1s)', price: '1926.53', change: '+0.42%', up: true },
                        { name: 'Volatility 75', price: '1042.10', change: '+1.20%', up: true },
                        { name: 'Boom 1000', price: '8932.44', change: '-0.15%', up: false },
                        { name: 'Crash 500', price: '4312.90', change: '-0.80%', up: false },
                        { name: 'EUR/USD', price: '1.0824', change: '+0.05%', up: true },
                        { name: 'Gold/USD', price: '2045.10', change: '+0.30%', up: true },
                        { name: 'Volatility 100 (1s)', price: '1926.53', change: '+0.42%', up: true },
                        { name: 'Volatility 75', price: '1042.10', change: '+1.20%', up: true },
                    ].map((item, i) => (
                        <div key={i} className='etb-ticker__item'>
                            <span className='etb-ticker__name'>{item.name}</span>
                            <span className='etb-ticker__price etb-number'>{item.price}</span>
                            <span className={`etb-ticker__change ${item.up ? 'up' : 'down'}`}>{item.change}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* HERO */}
            <section className='etb-landing__hero-wrapper'>
                <div className='etb-landing__hero-bg' />
                <div className='etb-landing__hero-inner'>
                    <div className='etb-landing__hero-left'>
                        <div className='etb-pill etb-pill--live'>
                            <span className='etb-dot' />
                            <span>{localize('Live Markets')}</span>
                        </div>
                        <h1 className='etb-display etb-landing__hero-title'>
                            {localize('Trade Smarter.')}
                            <br />
                            <span className='etb-landing__gradient-text'>{localize('Powered by AI.')}</span>
                        </h1>
                        <p className='etb-body etb-landing__hero-subtitle'>
                            {localize(
                                'A modern Deriv-powered trading platform with real-time AI signals, auto-trader, and risk controls built for serious traders.'
                            )}
                        </p>
                        <div className='etb-landing__hero-actions'>
                            <Button
                                className='etb-btn etb-btn--primary etb-btn--large'
                                text={localize('Start Trading')}
                                onClick={go_to_trade}
                            />
                            <a href='#features' className='etb-btn etb-btn--ghost'>
                                {localize('Learn more →')}
                            </a>
                        </div>
                        <div className='etb-landing__hero-stats'>
                            <div>
                                <div
                                    className='etb-number'
                                    style={{ fontSize: '1.5rem', fontWeight: 700, color: '#fff' }}
                                >
                                    24/7
                                </div>
                                <div className='etb-body' style={{ fontSize: '0.85rem' }}>
                                    {localize('Market access')}
                                </div>
                            </div>
                            <div>
                                <div
                                    className='etb-number'
                                    style={{ fontSize: '1.5rem', fontWeight: 700, color: '#fff' }}
                                >
                                    50+
                                </div>
                                <div className='etb-body' style={{ fontSize: '0.85rem' }}>
                                    {localize('Instruments')}
                                </div>
                            </div>
                            <div>
                                <div
                                    className='etb-number'
                                    style={{ fontSize: '1.5rem', fontWeight: 700, color: '#fff' }}
                                >
                                    0.9s
                                </div>
                                <div className='etb-body' style={{ fontSize: '0.85rem' }}>
                                    {localize('Avg. execution')}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className='etb-landing__hero-right'>
                        <div className='etb-glass etb-landing__live-card etb-animate-float'>
                            <div className='etb-landing__live-header'>
                                <div>
                                    <div className='etb-label'>{localize('Live Signal')}</div>
                                    <div className='etb-h3' style={{ marginTop: '4px' }}>
                                        Volatility 100 (1s)
                                    </div>
                                </div>
                                <div className='etb-pill etb-pill--live'>
                                    <span className='etb-dot' /> {localize('LIVE')}
                                </div>
                            </div>

                            <div className='etb-landing__live-price'>
                                <span className='etb-number etb-landing__live-price-value'>
                                    {live_price.toFixed(2)}
                                </span>
                                <span
                                    className={`etb-data-chip ${live_delta >= 0 ? 'etb-data-chip--up' : 'etb-data-chip--down'}`}
                                >
                                    {live_delta >= 0 ? '▲' : '▼'} {Math.abs(live_delta).toFixed(2)}%
                                </span>
                            </div>

                            <svg viewBox='0 0 400 80' className='etb-landing__sparkline' preserveAspectRatio='none'>
                                <defs>
                                    <linearGradient id='sparklineGradient' x1='0' y1='0' x2='0' y2='1'>
                                        <stop offset='0%' stopColor='#3b82f6' stopOpacity='0.4' />
                                        <stop offset='100%' stopColor='#3b82f6' stopOpacity='0' />
                                    </linearGradient>
                                </defs>
                                <path
                                    d='M 0 60 L 40 50 L 80 65 L 120 40 L 160 55 L 200 30 L 240 45 L 280 25 L 320 35 L 360 20 L 400 30 L 400 80 L 0 80 Z'
                                    fill='url(#sparklineGradient)'
                                />
                                <path
                                    d='M 0 60 L 40 50 L 80 65 L 120 40 L 160 55 L 200 30 L 240 45 L 280 25 L 320 35 L 360 20 L 400 30'
                                    stroke='#3b82f6'
                                    strokeWidth='2'
                                    fill='none'
                                />
                            </svg>

                            <div className='etb-landing__live-signal'>
                                <div>
                                    <div className='etb-label'>SIGNAL</div>
                                    <div className='etb-h3' style={{ color: '#10b981', marginTop: '4px' }}>
                                        BUY
                                    </div>
                                </div>
                                <div>
                                    <div className='etb-label'>CONFIDENCE</div>
                                    <div className='etb-h3' style={{ marginTop: '4px' }}>
                                        74%
                                    </div>
                                </div>
                                <div>
                                    <div className='etb-label'>RISK</div>
                                    <div className='etb-h3' style={{ color: '#f59e0b', marginTop: '4px' }}>
                                        MEDIUM
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* TRUST BAR */}
            <section className='etb-landing__trust'>
                <div className='etb-landing__trust-inner'>
                    <div className='etb-landing__trust-item'>
                        <div className='etb-landing__trust-icon'>🔒</div>
                        <div>
                            <div className='etb-h3'>Powered by Deriv</div>
                            <div className='etb-body' style={{ fontSize: '0.85rem' }}>
                                Regulated infrastructure
                            </div>
                        </div>
                    </div>
                    <div className='etb-landing__trust-item'>
                        <div className='etb-landing__trust-icon'>⚡</div>
                        <div>
                            <div className='etb-h3'>0.9s Execution</div>
                            <div className='etb-body' style={{ fontSize: '0.85rem' }}>
                                Fast order processing
                            </div>
                        </div>
                    </div>
                    <div className='etb-landing__trust-item'>
                        <div className='etb-landing__trust-icon'>🌍</div>
                        <div>
                            <div className='etb-h3'>24/7 Markets</div>
                            <div className='etb-body' style={{ fontSize: '0.85rem' }}>
                                Trade any time
                            </div>
                        </div>
                    </div>
                    <div className='etb-landing__trust-item'>
                        <div className='etb-landing__trust-icon'>🛡️</div>
                        <div>
                            <div className='etb-h3'>Risk Controls</div>
                            <div className='etb-body' style={{ fontSize: '0.85rem' }}>
                                Take profit, stop loss
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* BENTO FEATURES */}
            <section className='etb-landing__features' id='features'>
                <div className='etb-landing__section-header'>
                    <div className='etb-label'>{localize('Built for traders')}</div>
                    <h2 className='etb-h1'>{localize('Everything you need.')}</h2>
                </div>

                <div className='etb-bento'>
                    <div className='etb-bento__cell etb-bento__cell--hero'>
                        <div className='etb-label'>01 / PLATFORM</div>
                        <h3 className='etb-h2' style={{ marginTop: '12px' }}>
                            {localize('A full Deriv trading cockpit')}
                        </h3>
                        <p className='etb-body' style={{ marginTop: '8px' }}>
                            {localize('Real-time charts, order execution, and portfolio tracking — all in one place.')}
                        </p>
                    </div>

                    <div className='etb-bento__cell etb-bento__cell--ai'>
                        <div className='etb-label'>02 / AI SIGNALS</div>
                        <h3 className='etb-h2' style={{ marginTop: '12px' }}>
                            {localize('AI-powered market analysis')}
                        </h3>
                        <p className='etb-body' style={{ marginTop: '8px' }}>
                            {localize('Live technical signals computed from real Deriv market data.')}
                        </p>
                        <div style={{ marginTop: '24px', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                            <span className='etb-pill etb-pill--live'>
                                <span className='etb-dot' /> BUY 74%
                            </span>
                            <span className='etb-pill etb-pill--blue'>Trend: Bullish</span>
                        </div>
                    </div>

                    <div className='etb-bento__cell'>
                        <div className='etb-label'>03 / AUTOMATION</div>
                        <h3 className='etb-h3' style={{ marginTop: '8px' }}>
                            {localize('Auto-Trader')}
                        </h3>
                        <p className='etb-body' style={{ fontSize: '0.85rem', marginTop: '4px' }}>
                            {localize('Rules-based execution.')}
                        </p>
                    </div>

                    <div className='etb-bento__cell'>
                        <div className='etb-label'>04 / MARKETS</div>
                        <h3 className='etb-h3' style={{ marginTop: '8px' }}>
                            {localize('Live Data')}
                        </h3>
                        <p className='etb-body' style={{ fontSize: '0.85rem', marginTop: '4px' }}>
                            {localize('Synthetics. Forex. 24/7.')}
                        </p>
                    </div>

                    <div className='etb-bento__cell'>
                        <div className='etb-label'>05 / RISK</div>
                        <h3 className='etb-h3' style={{ marginTop: '8px' }}>
                            {localize('Risk Controls')}
                        </h3>
                        <p className='etb-body' style={{ fontSize: '0.85rem', marginTop: '4px' }}>
                            {localize('Take profit. Stop loss.')}
                        </p>
                    </div>

                    <div className='etb-bento__cell'>
                        <div className='etb-label'>06 / SECURITY</div>
                        <h3 className='etb-h3' style={{ marginTop: '8px' }}>
                            {localize('Powered by Deriv')}
                        </h3>
                        <p className='etb-body' style={{ fontSize: '0.85rem', marginTop: '4px' }}>
                            {localize('Regulated infrastructure.')}
                        </p>
                    </div>
                </div>
            </section>

            {/* FAQ */}
            <section className='etb-landing__faq' id='faq'>
                <div className='etb-landing__section-header'>
                    <div className='etb-label'>{localize('Questions')}</div>
                    <h2 className='etb-h1'>{localize('Frequently asked')}</h2>
                </div>
                <div className='etb-landing__faq-list'>
                    {[
                        {
                            q: localize('What is Phil Trading Hub?'),
                            a: localize(
                                'A modern trading platform powered by Deriv, with AI analysis, auto-trader, and advanced risk controls.'
                            ),
                        },
                        {
                            q: localize('Do I need a Deriv account?'),
                            a: localize(
                                'Yes. Phil Trading Hub connects to Deriv to access market data and execute trades.'
                            ),
                        },
                        {
                            q: localize('Is my money safe?'),
                            a: localize('All funds remain in your Deriv account. We never touch or hold your money.'),
                        },
                        {
                            q: localize('Can I try it for free?'),
                            a: localize(
                                'Yes. Use a Deriv demo account with virtual funds to explore the platform with zero risk.'
                            ),
                        },
                        {
                            q: localize('What is AI Analysis?'),
                            a: localize(
                                'Signals generated from technical indicators such as moving averages and volatility. They are not investment advice.'
                            ),
                        },
                    ].map(faq => (
                        <details key={faq.q} className='etb-landing__faq-item'>
                            <summary>{faq.q}</summary>
                            <p className='etb-body'>{faq.a}</p>
                        </details>
                    ))}
                </div>
            </section>

            {/* CTA */}
            <section className='etb-landing__cta'>
                <div
                    className='etb-glow etb-glow--deep'
                    style={{
                        bottom: '-200px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        width: '600px',
                        height: '400px',
                    }}
                />
                <div style={{ position: 'relative', zIndex: 1 }}>
                    <h2 className='etb-h1'>{localize('Ready to trade?')}</h2>
                    <p className='etb-body' style={{ marginTop: '12px', marginBottom: '32px' }}>
                        {localize('Start with a demo account. Zero risk. Real market data.')}
                    </p>
                    <Button
                        className='etb-btn etb-btn--primary etb-btn--large'
                        text={localize('Start Trading')}
                        onClick={go_to_trade}
                    />
                </div>
            </section>

            {/* FOOTER */}
            <footer className='etb-landing__footer'>
                <div className='etb-landing__footer-brand'>
                    <div className='etb-landing__brand-mark' />
                    <span>Phil Trading Hub</span>
                </div>
                <p className='etb-body' style={{ fontSize: '0.75rem', maxWidth: '700px', margin: '16px auto 0' }}>
                    {localize(
                        'Trading involves risk. Past performance does not guarantee future results. AI signals are technical indicators, not investment advice. Trade only what you can afford to lose.'
                    )}
                </p>
                <p
                    className='etb-body'
                    style={{ fontSize: '0.75rem', marginTop: '16px', color: 'var(--etb-text-muted)' }}
                >
                    © {new Date().getFullYear()} Phil Trading Hub
                </p>
            </footer>
        </div>
    );
});

export default Landing;
