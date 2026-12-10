import React from 'react';
import { observer } from 'mobx-react-lite';
import { Button } from '@deriv/components';
import { useStore } from '@deriv/stores';

const ThemeToggle = observer(() => {
    const { ui } = useStore();
    const is_dark = ui.is_dark_mode_on;
    return (
        <div
            style={{
                position: 'fixed',
                top: '12px',
                right: '12px',
                zIndex: 99999,
            }}
        >
            <Button
                has_effect
                secondary
                onClick={() => ui.setDarkMode(!is_dark)}
                aria-label={is_dark ? 'Switch to light mode' : 'Switch to dark mode'}
                text={is_dark ? '☀️ Light' : '🌙 Dark'}
            />
        </div>
    );
});

ThemeToggle.displayName = 'ThemeToggle';

export default ThemeToggle;
