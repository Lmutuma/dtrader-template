import React from 'react';
import { observer } from 'mobx-react-lite';

import { Button } from '@deriv/components';
import { useTranslations } from '@deriv-com/translations';

import { generateOAuthURL } from 'Services/oauth';

interface LoginButtonV2Props {
    className?: string;
}

const LoginButton = observer(({ className }: LoginButtonV2Props) => {
    const { localize } = useTranslations();

    const handleLoginClick = async () => {
        try {
            const url = await generateOAuthURL();
            window.location.href = url;
        } catch (err) {
            // eslint-disable-next-line no-console
            console.error('[OAuth] Failed to generate URL:', err);
        }
    };

    return (
        <Button
            id='dt_login_button_v2'
            className={className}
            has_effect
            text={localize('Log In')}
            onClick={handleLoginClick}
            primary
        />
    );
});

export { LoginButton };
