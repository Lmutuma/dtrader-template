import React from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import { observer } from 'mobx-react-lite';

import { requestRestLogout } from 'Services/logout';
import { getStoredToken } from 'Services/oauth';

import './section-nav.scss';

type TSection = {
    id: string;
    label: string;
    path: string;
    icon: string;
};

const SECTIONS: TSection[] = [
    { id: 'home', label: 'Home', path: '/trade', icon: '⌂' },
    { id: 'smart', label: 'Smart Trading', path: '/auto-trader', icon: '◈' },
    { id: 'signalforge', label: 'SIGNALFORGE', path: '/signalforge', icon: '⚡' },
];

const SectionNav = observer(() => {
    const history = useHistory();
    const location = useLocation();
    const [is_logged_in, set_is_logged_in] = React.useState(() => !!getStoredToken());

    React.useEffect(() => {
        set_is_logged_in(!!getStoredToken());
    }, [location.pathname]);

    const handle_logout = async () => {
        try {
            await requestRestLogout();
        } catch (err) {
            // eslint-disable-next-line no-console
            console.error('[Logout] error:', err);
        }
        // Force redirect to landing page
        window.location.href = '/';
    };

    const isActive = (path: string) => {
        if (path === '/trade') {
            return location.pathname === '/trade' || location.pathname.startsWith('/trade/');
        }
        return location.pathname.startsWith(path);
    };

    // Hide nav on landing page (root path) - also toggle body class for CSS targeting
    const is_landing = location.pathname === '/' || location.pathname === '';
    React.useEffect(() => {
        if (is_landing) {
            document.body.classList.add('sf-landing');
        } else {
            document.body.classList.remove('sf-landing');
        }
    }, [is_landing]);

    if (is_landing) {
        return null;
    }

    return (
        <nav className='sf-section-nav'>
            <div className='sf-section-nav__inner'>
                {SECTIONS.map(section => (
                    <button
                        key={section.id}
                        className={`sf-section-nav__tab ${isActive(section.path) ? 'sf-section-nav__tab--active' : ''}`}
                        onClick={() => history.push(section.path)}
                        type='button'
                    >
                        <span className='sf-section-nav__icon'>{section.icon}</span>
                        <span className='sf-section-nav__label'>{section.label}</span>
                    </button>
                ))}
            </div>
            {is_logged_in && (
                <button className='sf-section-nav__logout' onClick={handle_logout} type='button' title='Log out'>
                    <span className='sf-section-nav__logout-icon'>⏻</span>
                    <span className='sf-section-nav__logout-label'>Log out</span>
                </button>
            )}
        </nav>
    );
});

export default SectionNav;
