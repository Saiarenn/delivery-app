import { haversineDistance, totalRouteDistance, Coordinates } from './geo.utils';

// ─── Типы ────────────────────────────────────────────────────────────────────

export interface OrderNode {
    orderId: string;
    location: Coordinates;
    weight: number;
    volume: number;
    priority: 'urgent' | 'high' | 'standard' | 'low';
    deliveryTimeWindowEnd?: Date; // дедлайн доставки
}

export interface CourierNode {
    courierId: string;
    currentLocation: Coordinates;
    maxWeight: number;
    maxVolume: number;
    name: string;
}

export interface RouteStop {
    orderId: string;
    location: Coordinates;
    sequenceNumber: number;
    distanceFromPrevKm: number;
    estimatedArrivalMinutes: number; // от старта маршрута
}

export interface PlannedRoute {
    courierId: string;
    courierName: string;
    stops: RouteStop[];
    totalDistanceKm: number;
    totalDurationMinutes: number;
    totalWeight: number;
    totalVolume: number;
    utilizationWeight: number; // % загрузки по весу
    utilizationVolume: number; // % загрузки по объему
}

export interface PlanningResult {
    routes: PlannedRoute[];
    unassignedOrders: string[]; // orderId заказов, которые не влезли
    stats: {
        totalOrders: number;
        assignedOrders: number;
        totalDistance: number;
        averageRouteDistance: number;
    };
}

// ─── Утилиты ─────────────────────────────────────────────────────────────────

/**
 * Приоритетный вес — срочные заказы NN выбирает в первую очередь
 * Добавляем штраф к расстоянию для низкоприоритетных заказов
 */
function priorityPenalty(priority: OrderNode['priority']): number {
    const penalties: Record<OrderNode['priority'], number> = {
        urgent: 0,      // без штрафа
        high: 0.5,      // +0.5 км виртуально
        standard: 1.0,
        low: 2.0,
    };
    return penalties[priority];
}

/**
 * Взвешенное расстояние: реальная дистанция + штраф за приоритет
 */
function weightedDistance(
    from: Coordinates,
    order: OrderNode
): number {
    const dist = haversineDistance(from, order.location);
    return dist + priorityPenalty(order.priority);
}

// ─── Основной алгоритм ───────────────────────────────────────────────────────

/**
 * Nearest Neighbor для одного курьера.
 * Жадно выбирает ближайший незапланированный заказ,
 * пока не кончится capacity или заказы. [web:39][web:46]
 */
function nearestNeighborSingle(
    courier: CourierNode,
    orders: OrderNode[],
    avgSpeedKmh = 30
): { stops: RouteStop[]; usedOrders: Set<string> } {
    const usedOrders = new Set<string>();
    const stops: RouteStop[] = [];

    let currentLocation: Coordinates = courier.currentLocation;
    let remainingWeight = courier.maxWeight;
    let remainingVolume = courier.maxVolume;
    let cumulativeMinutes = 0;
    let cumulativeDistance = 0;

    // Продолжаем пока есть заказы
    while (true) {
        // Фильтруем: только те, что ещё не назначены и влезают по capacity
        const available = orders.filter(
            (o) =>
                !usedOrders.has(o.orderId) &&
                o.weight <= remainingWeight &&
                o.volume <= remainingVolume
        );

        if (available.length === 0) break;

        // Находим ближайший с учётом приоритета
        const nearest = available.reduce<OrderNode>((best, candidate) => {
            const bestDist = weightedDistance(currentLocation, best);
            const candDist = weightedDistance(currentLocation, candidate);
            return candDist < bestDist ? candidate : best;
        }, available[0]);

        const distFromPrev = haversineDistance(currentLocation, nearest.location);
        const travelMinutes = Math.round((distFromPrev / avgSpeedKmh) * 60);
        const serviceMinutes = 5; // среднее время на вручение заказа

        cumulativeDistance += distFromPrev;
        cumulativeMinutes += travelMinutes + serviceMinutes;

        stops.push({
            orderId: nearest.orderId,
            location: nearest.location,
            sequenceNumber: stops.length + 1,
            distanceFromPrevKm: parseFloat(distFromPrev.toFixed(3)),
            estimatedArrivalMinutes: cumulativeMinutes,
        });

        usedOrders.add(nearest.orderId);
        remainingWeight -= nearest.weight;
        remainingVolume -= nearest.volume;
        currentLocation = nearest.location;
    }

    return { stops, usedOrders };
}

// ─── Публичная функция ───────────────────────────────────────────────────────

/**
 * Основная функция планирования маршрутов.
 *
 * Стратегия: итерируемся по курьерам в порядке их близости
 * к центру заказов, каждый запускает NN на оставшихся заказах.
 *
 * @param orders    - список заказов с координатами и весами
 * @param couriers  - список свободных курьеров
 * @param options   - настройки алгоритма
 */
export function planRoutes(
    orders: OrderNode[],
    couriers: CourierNode[],
    options: {
        avgSpeedKmh?: number;
        sortCouriersByProximity?: boolean;
    } = {}
): PlanningResult {
    const { avgSpeedKmh = 30, sortCouriersByProximity = true } = options;

    if (orders.length === 0 || couriers.length === 0) {
        return {
            routes: [],
            unassignedOrders: orders.map((o) => o.orderId),
            stats: {
                totalOrders: orders.length,
                assignedOrders: 0,
                totalDistance: 0,
                averageRouteDistance: 0,
            },
        };
    }

    // Сортируем заказы: сначала urgent/high, потом по дедлайну
    const sortedOrders = [...orders].sort((a, b) => {
        const priorityOrder = { urgent: 0, high: 1, standard: 2, low: 3 };
        const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
        if (priorityDiff !== 0) return priorityDiff;

        // При одинаковом приоритете — раньший дедлайн первым
        if (a.deliveryTimeWindowEnd && b.deliveryTimeWindowEnd) {
            return a.deliveryTimeWindowEnd.getTime() - b.deliveryTimeWindowEnd.getTime();
        }
        return 0;
    });

    // Сортируем курьеров по близости к первому заказу (самому срочному)
    const sortedCouriers = sortCouriersByProximity
        ? [...couriers].sort(
            (a, b) =>
                haversineDistance(a.currentLocation, sortedOrders[0].location) -
                haversineDistance(b.currentLocation, sortedOrders[0].location)
        )
        : [...couriers];

    const globalAssigned = new Set<string>();
    const routes: PlannedRoute[] = [];

    // Каждый курьер запускает NN на незапланированных заказах
    for (const courier of sortedCouriers) {
        const remainingOrders = sortedOrders.filter(
            (o) => !globalAssigned.has(o.orderId)
        );

        if (remainingOrders.length === 0) break;

        const { stops, usedOrders } = nearestNeighborSingle(
            courier,
            remainingOrders,
            avgSpeedKmh
        );

        // Добавляем все назначенные заказы в глобальный set
        usedOrders.forEach((id) => globalAssigned.add(id));

        if (stops.length === 0) continue;

        // Считаем итоговые метрики маршрута
        const assignedOrders = sortedOrders.filter((o) => usedOrders.has(o.orderId));
        const totalWeight = assignedOrders.reduce((s, o) => s + o.weight, 0);
        const totalVolume = assignedOrders.reduce((s, o) => s + o.volume, 0);
        const totalDistanceKm = parseFloat(
            stops.reduce((sum, s) => sum + s.distanceFromPrevKm, 0).toFixed(2)
        );
        const totalDurationMinutes = stops.length > 0
            ? stops[stops.length - 1].estimatedArrivalMinutes
            : 0;

        routes.push({
            courierId: courier.courierId,
            courierName: courier.name,
            stops,
            totalDistanceKm,
            totalDurationMinutes,
            totalWeight: parseFloat(totalWeight.toFixed(2)),
            totalVolume: parseFloat(totalVolume.toFixed(3)),
            utilizationWeight: parseFloat(
                ((totalWeight / courier.maxWeight) * 100).toFixed(1)
            ),
            utilizationVolume: parseFloat(
                ((totalVolume / courier.maxVolume) * 100).toFixed(1)
            ),
        });
    }

    const unassignedOrders = orders
        .filter((o) => !globalAssigned.has(o.orderId))
        .map((o) => o.orderId);

    const totalDistance = routes.reduce((s, r) => s + r.totalDistanceKm, 0);

    return {
        routes,
        unassignedOrders,
        stats: {
            totalOrders: orders.length,
            assignedOrders: globalAssigned.size,
            totalDistance: parseFloat(totalDistance.toFixed(2)),
            averageRouteDistance:
                routes.length > 0
                    ? parseFloat((totalDistance / routes.length).toFixed(2))
                    : 0,
        },
    };
}
