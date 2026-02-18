import { useEffect, useRef, useCallback, useState } from 'react';
import { io, Socket } from 'socket.io-client';

export type WsEventType =
    | 'courier:location_update'
    | 'order:status_changed'
    | 'alert:delay_detected'
    | 'recommendation:new'
    | 'connected';

interface WsMessage { type: WsEventType; payload: any; }

export function useWebSocket(onMessage: (msg: WsMessage) => void) {
    const socketRef  = useRef<Socket | null>(null);
    const onMsgRef   = useRef(onMessage);
    const [connected, setConnected] = useState(false);

    // Обновляем ref без пересоздания сокета
    useEffect(() => { onMsgRef.current = onMessage; }, [onMessage]);

    useEffect(() => {
        const URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

        const socket = io(URL, {
            transports:        ['polling', 'websocket'], // polling сначала — надёжнее
            reconnection:      true,
            reconnectionDelay: 3000,
            timeout:           5000,
        });

        socketRef.current = socket;

        socket.on('connect',    () => { setConnected(true);  console.log('[WS] ✅ Connected:', socket.id); });
        socket.on('disconnect', () => { setConnected(false); console.log('[WS] ❌ Disconnected'); });
        socket.on('connect_error', (err) => { console.warn('[WS] Error:', err.message); });

        const events: WsEventType[] = [
            'courier:location_update',
            'order:status_changed',
            'alert:delay_detected',
            'recommendation:new',
            'connected',
        ];

        events.forEach(type => {
            socket.on(type, (payload: any) => onMsgRef.current({ type, payload }));
        });

        return () => { socket.disconnect(); };
    }, []); // только один раз при mount

    const emit = useCallback((event: string, data: any) => {
        socketRef.current?.emit(event, data);
    }, []);

    return { connected, emit };
}
