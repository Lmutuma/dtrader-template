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
                    const data = JSON.parse(e.data);
                    // Swallow keep-alive responses - do not pass to consumer
                    if (data.msg_type === 'time' || data.echo_req?.time) {
                        return;
                    }
                    cb(data);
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

    // Keep-alive every 25s (below 30s timeout)
    setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ time: 1 }));
        }
    }, 25000);

    return fakeAPI;
};
