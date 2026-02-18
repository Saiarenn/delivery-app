export interface Coordinates {
    lat: number;
    lng: number;
}

/**
 * Формула Haversine — расстояние между двумя точками на сфере (Земля)
 * Возвращает расстояние в КИЛОМЕТРАХ [web:39]
 */
export function haversineDistance(a: Coordinates, b: Coordinates): number {
    const R = 6371; // Радиус Земли в км
    const toRad = (deg: number) => (deg * Math.PI) / 180;

    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);

    const sinDLat = Math.sin(dLat / 2);
    const sinDLng = Math.sin(dLng / 2);

    const a_ =
        sinDLat * sinDLat +
        Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinDLng * sinDLng;

    const c = 2 * Math.atan2(Math.sqrt(a_), Math.sqrt(1 - a_));

    return R * c; // км
}

/**
 * Вычисляет суммарное расстояние маршрута (цепочки точек)
 */
export function totalRouteDistance(stops: Coordinates[]): number {
    if (stops.length < 2) return 0;

    return stops.reduce((total, stop, i) => {
        if (i === 0) return total;
        return total + haversineDistance(stops[i - 1], stop);
    }, 0);
}

/**
 * Средняя точка (centroid) списка координат — используется для зонирования
 */
export function centroid(points: Coordinates[]): Coordinates {
    if (points.length === 0) return { lat: 0, lng: 0 };

    const sum = points.reduce(
        (acc, p) => ({ lat: acc.lat + p.lat, lng: acc.lng + p.lng }),
        { lat: 0, lng: 0 }
    );

    return {
        lat: sum.lat / points.length,
        lng: sum.lng / points.length,
    };
}

/**
 * Примерное время в пути: distance / avgSpeedKmh * 60 = минуты
 */
export function estimateTravelMinutes(
    distanceKm: number,
    avgSpeedKmh = 30
): number {
    return Math.round((distanceKm / avgSpeedKmh) * 60);
}
