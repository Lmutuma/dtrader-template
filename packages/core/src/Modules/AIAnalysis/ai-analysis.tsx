import React from 'react';
import { useHistory } from 'react-router-dom';
import { observer } from 'mobx-react-lite';

import { Button } from '@deriv/components';
import { StandaloneChevronLeftRegularIcon } from '@deriv/quill-icons';
import { routes } from '@deriv/shared';
import { localize } from '@deriv-com/translations';

import { findBestMarket, TContractType, TMarketScore } from './best-market';

import './ai-analysis.scss';

const SCAN_INTERVAL_MS = 30000;

const CONTRACT_OPTIONS: { value: TContractType; label: string }[] = [
    { value: 'CALL', label: 'Rise / Fall' },
    { value: 'DIGITEVEN', label: 'Even / Odd' },
    { value: 'DIGITOVER', label: 'Over / Under' },
    { value: 'DIGITMATCH', label: 'Matches / Differs' },
    { value: 'ACCU', label: 'Accumulators' },
];

const AIAnalysis = observer(() => {
    const history = useHistory();
    const [contract_type, set_contract_type] = React.useState<TContractType>('CALL');
    const [scanning, set_scanning] = React.useState(false);
    const [results, set_results] = React.useState<TMarketScore[]>([]);
    const [last_scan, set_last_scan] = React.useState<number>(0);
    const [error, set_error] = React.useState<string | null>(null);

    const scan = React.useCallback(async () => {
        set_scanning(true);
        set_error(null);
        try {
            const found = await findBestMarket(contract_type);
            set_results(found);
            set_last_scan(Date.now());
        } catch {
            set_error('Scan failed. Try again.');
        } finally {
            set_scanning(false);
        }
    }, [contract_type]);

    React.useEffect(() => {
        scan();
        const interval = setInterval(scan, SCAN_INTERVAL_MS);
        return () => clearInterval(interval);
    }, [scan]);

    const apply_to_auto_trader = (symbol: string) => {
        localStorage.setItem('autotrader_ai_symbol', symbol);
        localStorage.setItem('autotrader_ai_contract_type', contract_type);
        window.location.href = '/auto-trader';
    };

    const time_str = last_scan ? new Date(last_scan).toLocaleTimeString('en-GB', { hour12: false }) : '—';

    return (
        <div className='etb-ai'>
            <div className='etb-ai__hero-bar'>
                <div className='etb-ai__hero-left'>
                    <Button
                        icon={<StandaloneChevronLeftRegularIcon />}
                        onClick={() => history.push(routes.trade)}
                        secondary
                        small
                        text={localize('Back to Trade')}
                    />
                </div>
                <div className='etb-ai__hero-center'>
                    <div className='etb-ai__hero-symbol'>AI Market Scanner</div>
                </div>
                <div className='etb-ai__hero-right'>
                    <div className='etb-ai__live-pill'>
                        <span className='etb-dot' />
                        {scanning ? 'SCANNING' : 'LIVE'}
                    </div>
                    <div className='etb-ai__timestamp etb-number'>{time_str}</div>
                </div>
            </div>

            <div className='etb-ai__scanner'>
                <div className='etb-ai__scanner-controls'>
                    <label className='etb-ai__scanner-label'>Contract Type</label>
                    <select
                        className='etb-ai__scanner-select'
                        value={contract_type}
                        onChange={e => set_contract_type(e.target.value as TContractType)}
                    >
                        {CONTRACT_OPTIONS.map(opt => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                    <Button primary text={localize('Scan Now')} onClick={scan} disabled={scanning} />
                </div>
                <div className='etb-ai__scanner-status'>
                    {scanning ? 'Scanning 10 volatility indices...' : `Last scan: ${time_str} · Re-scans every 30s`}
                </div>
            </div>

            {error && <div className='etb-ai__error'>{error}</div>}

            {results.length > 0 && (
                <div className='etb-ai__markets'>
                    {results.slice(0, 3).map((r, idx) => (
                        <div key={r.symbol} className='etb-ai__market-card'>
                            <div className='etb-ai__market-rank'>#{idx + 1}</div>
                            <div className='etb-ai__market-info'>
                                <div className='etb-ai__market-name'>{r.name}</div>
                                <div className='etb-ai__market-symbol'>{r.symbol}</div>
                                <div className='etb-ai__market-reason'>{r.reason}</div>
                            </div>
                            <div className='etb-ai__market-score'>
                                <div className='etb-ai__market-score-value'>{r.score.toFixed(1)}%</div>
                                <div className='etb-ai__market-score-bar'>
                                    <div
                                        className='etb-ai__market-score-fill'
                                        style={{ width: `${Math.min(r.score, 100)}%` }}
                                    />
                                </div>
                            </div>
                            <Button primary text={localize('Apply')} onClick={() => apply_to_auto_trader(r.symbol)} />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
});

export default AIAnalysis;
