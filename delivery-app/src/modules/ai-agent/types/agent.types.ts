export interface Location {
    lat: number;
    lng: number;
}

export type OrderStatus =
    | 'pending' | 'assigned' | 'picked_up'
    | 'in_transit' | 'delivered' | 'cancelled';

export type CourierStatus = 'available' | 'busy' | 'offline' | 'on_break';

export interface Order {
    id: string;
    address: string;
    location: Location;
    priority: 'urgent' | 'high' | 'standard' | 'low';
    weight: number;
    status: OrderStatus;
    eta: Date;                   // плановое время прибытия
    assignedCourierId?: string;
}

export interface Courier {
    id: string;
    name: string;
    phone: string;
    status: CourierStatus;
    currentLocation: Location;
    maxWeight: number;
    currentLoad: number;         // текущий вес груза
    activeRouteId?: string;
    completedToday: number;      // выполнено заказов сегодня
    avgRating: number;           // рейтинг 1-5
    distanceToTarget?: number;   // заполняется агентом
}

export interface ActiveRoute {
    id: string;
    courierId: string;
    orders: Order[];
    remainingStops: number;
    estimatedCompletionTime: Date;
}

export interface DelayEvent {
    orderId: string;
    courierId: string;
    plannedETA: Date;
    currentTime: Date;
    delayMinutes: number;
    courierLocation: Location;
    reason?: string;
}

// ── Результат работы агента ──────────────────────────────────────────────────
export type ReassignmentAction = 'reassign' | 'wait' | 'escalate';

export interface ReassignmentCandidate {
    courier: Courier;
    distanceKm: number;
    estimatedPickupMinutes: number;
    estimatedDeliveryMinutes: number;
    score: number;               // итоговый score (чем выше — тем лучше)
    scoreBreakdown: {
        distanceScore: number;
        loadScore: number;
        ratingScore: number;
        completedScore: number;
    };
}

export interface AgentDecision {
    action: ReassignmentAction;
    orderId: string;
    delayMinutes: number;
    recommendation: ReassignmentCandidate | null;
    allCandidates: ReassignmentCandidate[];
    explanation: string;         // текст для диспетчера
    confidence: number;          // уверенность агента 0-1
    timestamp: Date;
    requiresHumanApproval: boolean;
}
