import { getSignupUrl } from '../brand';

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

export const redirectToLogin = async (_language?: string): Promise<void> => {
    const verifier = generateCodeVerifier();
    const challenge = await generateCodeChallenge(verifier);
    localStorage.setItem('oauth_code_verifier', verifier);

    const state = crypto.randomUUID();
    localStorage.setItem('oauth_csrf_token', state);

    const params = new URLSearchParams({
        response_type: 'code',
        client_id: '35coHTlc93UhIn52kTIqP',
        redirect_uri: 'https://philtradinghub.com/',
        scope: 'trade account_manage',
        state,
        code_challenge: challenge,
        code_challenge_method: 'S256',
    });
    const url = `https://auth.deriv.com/oauth2/auth?${params.toString()}`;
    // eslint-disable-next-line no-console
    console.log('[redirectToLogin] Navigating:', url);
    window.location.href = url;
};

export const redirectToSignUp = (_language?: string): void => {
    const signup_url = getSignupUrl();
    if (signup_url) window.open(signup_url, '_blank', 'noopener,noreferrer');
};
