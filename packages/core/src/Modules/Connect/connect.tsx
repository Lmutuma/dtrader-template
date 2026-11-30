import React from 'react';
import { useHistory } from 'react-router-dom';
import { Button, Text } from '@deriv/components';
import { localize } from '@deriv-com/translations';
import { routes } from '@deriv/shared';
import WS from 'Services/ws-methods';

const Connect = () => {
    const history = useHistory();
    const [account_id, setAccountId] = React.useState('');
    const [token, setToken] = React.useState('');
    const [error, setError] = React.useState('');
    const [loading, setLoading] = React.useState(false);

    const handleConnect = async () => {
        if (!account_id || !token) {
            setError('Please enter both Account ID and API Token');
            return;
        }

        setLoading(true);
        setError('');

        try {
            // Save to session storage
            sessionStorage.setItem('pat_token', token);
            sessionStorage.setItem('pat_account_id', account_id);

            // Connect the websocket
            WS.setWSUrl(`wss://api.derivws.com/trading/v1/options/ws/${account_id}`);

            // We need to send the authorize message manually for PAT
            // (This requires modifying socket_base, but for now we reload)
            window.location.href = '/';
        } catch (err: any) {
            setError(err.message || 'Connection failed');
            setLoading(false);
        }
    };

    return (
        <div className='connect-page'>
            <div className='connect-page__card'>
                <Text as='h1' weight='bold' size='m' className='connect-page__title'>
                    {localize('Connect Your Account')}
                </Text>
                <Text as='p' size='s' className='connect-page__subtitle'>
                    {localize('Enter your Deriv Account ID and API Token to start trading.')}
                </Text>

                <div className='connect-page__field'>
                    <Text as='label' size='xs' className='connect-page__label'>
                        {localize('Account ID')}
                    </Text>
                    <input
                        className='connect-page__input'
                        placeholder='e.g. CR123456'
                        value={account_id}
                        onChange={e => setAccountId(e.target.value)}
                    />
                </div>

                <div className='connect-page__field'>
                    <Text as='label' size='xs' className='connect-page__label'>
                        {localize('API Token')}
                    </Text>
                    <input
                        className='connect-page__input'
                        type='password'
                        placeholder='Paste your token here'
                        value={token}
                        onChange={e => setToken(e.target.value)}
                    />
                </div>

                {error && (
                    <Text as='p' size='xs' className='connect-page__error'>
                        {error}
                    </Text>
                )}

                <Button
                    className='connect-page__button'
                    primary
                    large
                    onClick={handleConnect}
                    disabled={loading}
                    text={loading ? localize('Connecting...') : localize('Connect Account')}
                />
            </div>
        </div>
    );
};

export default Connect;
