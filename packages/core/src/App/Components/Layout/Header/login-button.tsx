import React from 'react';
import { observer } from 'mobx-react-lite';
import PropTypes from 'prop-types';

import { Button } from '@deriv/components';
import { useTranslations } from '@deriv-com/translations';

interface LoginButtonV2Props {
    className?: string;
}

const generateCodeVerifier = (): string => {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return btoa(String.fromCharCode(...array))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '');
};

const generateCodeChallenge = async (verifier: string): Promise<string> => {
    const encoder = new TextEncoder();
    const data = encoder.encode(verifier);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return btoa(String.fromCharCode(...new Uint8Array(digest)))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '');
};

const LoginButton = observer(({ className }: LoginButtonV2Props) => {
    const { localize } = useTranslations();

    const handleLoginClick = async () => {
        const verifier = generateCodeVerifier();
        const challenge = await generateCodeChallenge(verifier);
        sessionStorage.setItem('oauth_code_verifier', verifier);

        const params = new URLSearchParams({
            response_type: 'code',
            client_id: '34kgWRP3sX6rJ4OwcCStk',
            redirect_uri: 'https://localhost:8443/',
            scope: 'trade',
            state: 'test123',
            code_challenge: challenge,
            code_challenge_method: 'S256',
        });
        const url = `https://auth.deriv.com/oauth2/auth?${params.toString()}`;
        // eslint-disable-next-line no-console
        console.log('[LoginButton] Navigating:', url);
        window.location.href = url;
    };

    return (
        <Button
            id='dt_login_button_v2'
            className={className}
            has_effect
            text={localize('Log in')}
            onClick={handleLoginClick}
            primary
        />
    );
});

LoginButton.propTypes = {
    className: PropTypes.string,
};

export { LoginButton };
