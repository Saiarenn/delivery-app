import { useState, useCallback } from 'react';
import { mlApi } from '../api/client';

interface ETAResult {
    eta_minutes: number;
    eta_minutes_low: number;
    eta_minutes_high: number;
    confidence_interval: number;
    estimated_arrival_time: string;
}

export function useETA() {
    const [loading, setLoading] = useState(false);
    const [result, setResult]   = useState<ETAResult | null>(null);

    const predict = useCallback(async (params: {
        distance_km: number;
        hour_of_day: number;
        district: string;
        order_type: string;
        weather: string;
        num_stops_before: number;
    }) => {
        setLoading(true);
        try {
            const res = await mlApi.predict(params);
            setResult(res);
            return res;
        } finally {
            setLoading(false);
        }
    }, []);

    return { predict, result, loading };
}
