import { useState, useEffect, useCallback } from 'react';
import { couriersApi } from '../api/client';
import type { Courier } from '../types/dashboard.types';

export function useCouriers() {
    const [couriers, setCouriers] = useState<Courier[]>([]);

    const fetchCouriers = useCallback(async () => {
        try {
            const res = await couriersApi.getAll();
            setCouriers(res.map((c: any) => ({
                ...c,
                currentLocation: { lat: c.lat ?? 51.1694, lng: c.lng ?? 71.4491 },
                activeOrdersCount: 0,
            })));
        } catch (e) { console.error('[useCouriers]', e); }
    }, []);

    // Обновляем локацию из WS без запроса к API
    const updateCourierLocation = useCallback((courierId: string, loc: { lat: number; lng: number }) => {
        setCouriers(prev => prev.map(c =>
            c.id === courierId ? { ...c, currentLocation: loc } : c
        ));
    }, []);

    useEffect(() => {
        fetchCouriers();
        const interval = setInterval(fetchCouriers, 15_000);
        return () => clearInterval(interval);
    }, [fetchCouriers]);

    return { couriers, updateCourierLocation };
}
