import { Coordinates, centroid, haversineDistance } from './geo.utils';
import { OrderNode, CourierNode, planRoutes, PlanningResult } from './nearest-neighbor';

/**
 * K-means-like кластеризация заказов по N зонам.
 * Каждый курьер получает свою зону, внутри — NN.
 */
export function planRoutesByZone(
    orders: OrderNode[],
    couriers: CourierNode[],
    options: { avgSpeedKmh?: number } = {}
): PlanningResult {
    if (couriers.length === 0 || orders.length === 0) {
        return planRoutes(orders, couriers, options);
    }

    // Если курьеров больше чем заказов — просто запускаем обычный NN
    if (couriers.length >= orders.length) {
        return planRoutes(orders, couriers, options);
    }

    const k = couriers.length;
    const locations = orders.map((o) => o.location);

    // ── Инициализация центроидов: равномерно берём k заказов как начальные центры
    const step = Math.floor(orders.length / k);
    let zoneCentroids: Coordinates[] = Array.from(
        { length: k },
        (_, i) => locations[i * step]
    );

    let assignments: number[] = new Array(orders.length).fill(0);

    // ── Итерации k-means (max 10 итераций)
    for (let iter = 0; iter < 10; iter++) {
        const newAssignments = orders.map((order) => {
            let minDist = Infinity;
            let zone = 0;
            zoneCentroids.forEach((center, z) => {
                const d = haversineDistance(order.location, center);
                if (d < minDist) {
                    minDist = d;
                    zone = z;
                }
            });
            return zone;
        });

        // Обновляем центроиды зон
        zoneCentroids = Array.from({ length: k }, (_, z) => {
            const zoneOrders = orders.filter((_, i) => newAssignments[i] === z);
            return zoneOrders.length > 0
                ? centroid(zoneOrders.map((o) => o.location))
                : zoneCentroids[z];
        });

        const changed = newAssignments.some((v, i) => v !== assignments[i]);
        assignments = newAssignments;
        if (!changed) break; // сошлось
    }

    // ── Привязываем курьера к зоне по близости к центроиду
    const usedCouriers = new Set<string>();
    const zoneOrderMap: Map<string, OrderNode[]> = new Map(); // courierId → orders

    for (let z = 0; z < k; z++) {
        const zoneOrders = orders.filter((_, i) => assignments[i] === z);
        if (zoneOrders.length === 0) continue;

        const zoneCenter = zoneCentroids[z];

        // Ближайший свободный курьер к центру зоны
        const bestCourier = couriers
            .filter((c) => !usedCouriers.has(c.courierId))
            .reduce<CourierNode | null>((best, c) => {
                if (!best) return c;
                return haversineDistance(c.currentLocation, zoneCenter) <
                haversineDistance(best.currentLocation, zoneCenter)
                    ? c
                    : best;
            }, null);

        if (!bestCourier) continue;

        usedCouriers.add(bestCourier.courierId);
        zoneOrderMap.set(bestCourier.courierId, zoneOrders);
    }

    // ── Для каждой зоны запускаем NN с назначенным курьером
    const allRoutes: PlanningResult['routes'] = [];
    const allAssigned = new Set<string>();

    for (const [courierId, zoneOrders] of zoneOrderMap.entries()) {
        const courier = couriers.find((c) => c.courierId === courierId)!;
        const result = planRoutes(zoneOrders, [courier], options);
        result.routes.forEach((r) => {
            allRoutes.push(r);
            r.stops.forEach((s) => allAssigned.add(s.orderId));
        });
    }

    const unassignedOrders = orders
        .filter((o) => !allAssigned.has(o.orderId))
        .map((o) => o.orderId);

    const totalDistance = allRoutes.reduce((s, r) => s + r.totalDistanceKm, 0);

    return {
        routes: allRoutes,
        unassignedOrders,
        stats: {
            totalOrders: orders.length,
            assignedOrders: allAssigned.size,
            totalDistance: parseFloat(totalDistance.toFixed(2)),
            averageRouteDistance:
                allRoutes.length > 0
                    ? parseFloat((totalDistance / allRoutes.length).toFixed(2))
                    : 0,
        },
    };
}
