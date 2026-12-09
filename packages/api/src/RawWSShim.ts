/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Raw WebSocket shim that mimics DerivAPIBasic's public interface.
 * Bypasses the template's buggy DerivAPIBasic wrapper for public market data.
 */
export const createRawWSShim = (url: string): any => {
    const ws = new WebSocket(url);

    const fakeAPI: any = {
        connection: ws,
        isConnectionClosed: () => ws.readyState !== WebSocket.OPEN,
        send: (payload: any) => {
            if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify(payload));
            }
            return { subscribe: () => ({ unsubscribe: () => {} }) };
        },
        subscribe: (payload: any) => {
            if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify(payload));
            }
            return { unsubscribe: () => {} };
        },
        onMessage: (cb: (data: any) => void) => {
            ws.onmessage = e => {
                try {
                    cb(JSON.parse(e.data));
                } catch {
                    /* ignore parse errors */
                }
            };
        },
        disconnect: () => ws.close(),
        reconnect: () => {
            throw new Error('Reconnect not supported on raw WS');
        },
    };

    // Keep-alive every 10s with valid Deriv API request
    setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ time: 1 }));
        }
    }, 10000);

    return fakeAPI;
};
