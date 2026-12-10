const CLIENT_ID = '35coHTlc93UhIn52kTIqP';
const AUTH_ENDPOINT = 'https://auth.deriv.com/oauth2/auth';
const TOKEN_ENDPOINT = 'https://auth.deriv.com/oauth2/token';
const AUTH_INFO_KEY = 'auth_info';
const PKCE_VERIFIER_KEY = 'oauth_code_verifier';
const CSRF_KEY = 'oauth_csrf_token';

const getRedirectUri = (): string => {
    return 'https://philtradinghub.com/';
};

// Generate a cryptographically random PKCE verifier
const generateVerifier = (): string => {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
};

// SHA-256 hash of the verifier, base64url-encoded
const sha256Base64Url = async (input: string): Promise<string> => {
    const encoder = new TextEncoder();
    const data = encoder.encode(input);
    const hash = await crypto.subtle.digest('SHA-256', data);
    const bytes = new Uint8Array(hash);
    let binary = '';
    bytes.forEach(b => (binary += String.fromCharCode(b)));
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

export const generateOAuthURL = async (): Promise<string> => {
    const verifier = generateVerifier();
    localStorage.setItem(PKCE_VERIFIER_KEY, verifier);
    const challenge = await sha256Base64Url(verifier);

    const state = crypto.randomUUID();
    localStorage.setItem(CSRF_KEY, state);

    const params = new URLSearchParams({
        response_type: 'code',
        client_id: CLIENT_ID,
        redirect_uri: getRedirectUri(),
        scope: 'trade account_manage',
        state,
        code_challenge: challenge,
        code_challenge_method: 'S256',
    });
    return `${AUTH_ENDPOINT}?${params.toString()}`;
};

export const exchangeCodeForToken = async (code: string): Promise<{ access_token: string; expires_in: number }> => {
    const verifier = localStorage.getItem(PKCE_VERIFIER_KEY);
    if (!verifier) {
        throw new Error('PKCE verifier not found — restart login flow');
    }

    const response = await fetch(TOKEN_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            grant_type: 'authorization_code',
            code,
            redirect_uri: getRedirectUri(),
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

    localStorage.setItem(
        AUTH_INFO_KEY,
        JSON.stringify({
            access_token: data.access_token,
            expires_at: data.expires_in ? Date.now() + data.expires_in * 1000 : null,
        })
    );
    localStorage.removeItem(PKCE_VERIFIER_KEY);
    localStorage.removeItem(CSRF_KEY);

    return data;
};

export const getStoredToken = (): string | null => {
    try {
        const info = JSON.parse(localStorage.getItem(AUTH_INFO_KEY) ?? 'null');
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
    localStorage.removeItem(AUTH_INFO_KEY);
    localStorage.removeItem(PKCE_VERIFIER_KEY);
    localStorage.removeItem(CSRF_KEY);
};

export const refreshAccessToken = async () => {
    throw new Error('Refresh token not supported in this build — log in again');
};

export const storePKCEVerifier = () => {};
export const getPKCEVerifier = () => null;
export const clearPKCEVerifier = () => {};
