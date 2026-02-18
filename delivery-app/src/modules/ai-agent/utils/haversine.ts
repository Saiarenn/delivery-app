import { Location } from '../types/agent.types';

export function haversine(a: Location, b: Location): number {
    const R = 6371;
    const toRad = (d: number) => (d * Math.PI) / 180;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const s =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

export function estimateMinutes(distanceKm: number, avgSpeedKmh = 28): number {
    return Math.round((distanceKm / avgSpeedKmh) * 60);
}
