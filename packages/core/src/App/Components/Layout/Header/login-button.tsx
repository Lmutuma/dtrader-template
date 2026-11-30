import React from 'react';
import { observer } from 'mobx-react-lite';
import PropTypes from 'prop-types';
import { useHistory } from 'react-router-dom';

import { Button } from '@deriv/components';
import { useTranslations } from '@deriv-com/translations';
import { routes } from '@deriv/shared';

interface LoginButtonV2Props {
    className?: string;
}

const LoginButton = observer(({ className }: LoginButtonV2Props) => {
    const { localize } = useTranslations();
    const history = useHistory();

    const handleLoginClick = () => {
        history.push(routes.connect);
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
