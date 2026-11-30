export const generateOAuthURL = (): string => {
    const params = new URLSearchParams({
        response_type: 'code',
        client_id: '34kgWRP3sX6rJ4OwcCStk',
        redirect_uri: 'https://localhost:8443/',
        scope: 'trade',
        state: 'test123',
        code_challenge: 'testchallenge123',
        code_challenge_method: 'S256',
    });
    return `https://auth.deriv.com/oauth2/auth?${params.toString()}`;
};

const TOKEN_ENDPOINT = 'https://auth.deriv.com/oauth2/token';
const CLIENT_ID = '34kgWRP3sX6rJ4OwcCStk';
const REDIRECT_URI = 'https://localhost:8443/';
const AUTH_INFO_KEY = 'auth_info';

export const exchangeCodeForToken = async (code: string): Promise<{ access_token: string; expires_in: number }> => {
    const verifier = sessionStorage.getItem('oauth_code_verifier');
    if (!verifier) {
        throw new Error('PKCE verifier not found — restart login flow');
    }

    const response = await fetch(TOKEN_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            grant_type: 'authorization_code',
            code,
            redirect_uri: REDIRECT_URI,
            client_id: CLIENT_ID,
            code_verifier: verifier,
        }),
    });

    if (!response.ok) {
        const error_text = await response.text();
        throw new Error(`Token exchange failed: ${response.status} — ${error_text}`);
    }

    const data = await response.json();
    if (!data.access_token) {
        throw new Error('Token exchange succeeded but no access_token in response');
    }

    // Store the token so getStoredToken() and fetchAccounts/fetchOTP can use it
    sessionStorage.setItem(
        AUTH_INFO_KEY,
        JSON.stringify({
            access_token: data.access_token,
            expires_at: data.expires_in ? Date.now() + data.expires_in * 1000 : null,
        })
    );
    sessionStorage.removeItem('oauth_code_verifier');

    return data;
};

export const getStoredToken = (): string | null => {
    try {
        const info = JSON.parse(sessionStorage.getItem(AUTH_INFO_KEY) ?? 'null');
        if (!info) return null;
        if (info.expires_at && Date.now() >= info.expires_at) {
            clearTokens();
            return null;
        }
        return info.access_token ?? null;
    } catch {
        return null;
    }
};

export const clearTokens = (): void => {
    sessionStorage.removeItem(AUTH_INFO_KEY);
};

export const refreshAccessToken = async () => {
    throw new Error('Refresh token not supported in this build — log in again');
};

export const storePKCEVerifier = () => {};
export const getPKCEVerifier = () => null;
export const clearPKCEVerifier = () => {};
