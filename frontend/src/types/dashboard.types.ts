export type OrderStatus =
    | 'pending' | 'assigned' | 'picked_up'
    | 'in_transit' | 'delivered' | 'cancelled';

export type CourierStatus = 'available' | 'busy' | 'offline' | 'on_break';
export type AlertLevel    = 'info' | 'warning' | 'critical';

export interface LatLng { lat: number; lng: number; }

export interface Order {
    id: string;
    customerName: string;
    address: string;
    location: LatLng;
    status: OrderStatus;
    priority: 'urgent' | 'high' | 'standard' | 'low';
    assignedCourierId?: string;
    eta: Date;
    createdAt: Date;
    weight: number;
    // Вычисляется в runtime
    delayMinutes?: number;
    isAtRisk?: boolean;        // ← красная подсветка
}

export interface Courier {
    id: string;
    name: string;
    status: CourierStatus;
    currentLocation: LatLng;
    activeOrdersCount: number;
    maxWeight: number;
    currentLoad: number;
    phone: string;
    avgRating: number;
}

export interface Alert {
    id: string;
    orderId: string;
    courierId?: string;
    level: AlertLevel;
    message: string;
    timestamp: Date;
    acknowledged: boolean;
}

export interface DashboardStats {
    totalActive: number;
    delayed: number;
    completedToday: number;
    activeCouriers: number;
    onTimeRate: number;
}
