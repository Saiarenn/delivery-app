import { useState, useEffect, useCallback } from 'react';
import { ordersApi } from '../api/client';
import type { Order, Alert } from '../types/dashboard.types';

interface UseOrdersReturn {
    orders: Order[];
    loading: boolean;
    error: string | null;
    refetch: () => void;
    updateOrder: (updated: Partial<Order> & { id: string }) => void;
    alerts: Alert[];
    dismissAlert: (id: string) => void;
}

export function useOrders(): UseOrdersReturn {
    const [orders,  setOrders]  = useState<Order[]>([]);
    const [alerts,  setAlerts]  = useState<Alert[]>([]);
    const [loading, setLoading] = useState(true);
    const [error,   setError]   = useState<string | null>(null);

    // Запоминаем какие заказы уже алертили чтобы не дублировать
    const alertedIds = useState<Set<string>>(new Set())[0];

    const fetchOrders = useCallback(async () => {
        try {
            setLoading(true);
            const res = await ordersApi.getAll({ limit: '100' });

            // ← Универсальный парсинг: массив или { data: [] }
            const list: any[] = Array.isArray(res) ? res : (res as any)?.data ?? [];

            const now = Date.now();
            const enriched: Order[] = list.map((o: any) => {
                const eta          = o.eta ? new Date(o.eta) : new Date();
                const delayMs      = now - eta.getTime();
                const delayMinutes = Math.max(0, Math.floor(delayMs / 60_000));
                const isAtRisk     = delayMinutes > 5 && o.status === 'in_transit';

                return {
                    ...o,
                    eta,
                    delayMinutes,
                    isAtRisk,
                    // Маппинг координат из БД → location объект
                    location: o.location ?? { lat: o.lat ?? 51.1694, lng: o.lng ?? 71.4491 },
                };
            });

            setOrders(enriched);

            // ── Автогенерация алертов для задержанных заказов ──────────────────
            const newAlerts: Alert[] = [];
            enriched
                .filter(o => o.isAtRisk && !alertedIds.has(o.id))
                .forEach(o => {
                    alertedIds.add(o.id);
                    newAlerts.push({
                        id:           `delay-${o.id}`,
                        orderId:      o.id,
                        level:        (o.delayMinutes ?? 0) > 20 ? 'critical' : 'warning',
                        message:      `⚠️ Заказ ${o.id.slice(0, 8)}... — задержка ${o.delayMinutes} мин (${o.customerName}, ${o.address})`,
                        timestamp:    new Date(),
                        acknowledged: false,
                    });
                });

            if (newAlerts.length > 0) {
                setAlerts(prev => [...prev, ...newAlerts]);
            }

        } catch (e: any) {
            setError(e.message);
            console.error('[useOrders]', e);
        } finally {
            setLoading(false);
        }
    }, []);

    const updateOrder = useCallback((updated: Partial<Order> & { id: string }) => {
        setOrders(prev => prev.map(o => o.id === updated.id ? { ...o, ...updated } : o));
    }, []);

    const dismissAlert = useCallback((id: string) => {
        setAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged: true } : a));
    }, []);

    useEffect(() => {
        fetchOrders();
        const interval = setInterval(fetchOrders, 30_000);
        return () => clearInterval(interval);
    }, [fetchOrders]);

    return { orders, loading, error, refetch: fetchOrders, updateOrder, alerts, dismissAlert };
}
