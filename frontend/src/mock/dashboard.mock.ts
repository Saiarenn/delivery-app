import type { Order, Courier, Alert } from '../types/dashboard.types.ts';

export const MOCK_COURIERS: Courier[] = [
    {
        id: 'c1', name: 'Алексей Дронов', phone: '+7 701 111 2233',
        status: 'busy',
        currentLocation: { lat: 51.169, lng: 71.449 },
        activeOrdersCount: 2, maxWeight: 20, currentLoad: 8, avgRating: 4.2,
    },
    {
        id: 'c2', name: 'Дмитрий Ким', phone: '+7 701 222 3344',
        status: 'available',
        currentLocation: { lat: 51.175, lng: 71.455 },
        activeOrdersCount: 1, maxWeight: 25, currentLoad: 3, avgRating: 4.8,
    },
    {
        id: 'c3', name: 'Сергей Панов', phone: '+7 701 333 4455',
        status: 'busy',
        currentLocation: { lat: 51.185, lng: 71.465 },
        activeOrdersCount: 3, maxWeight: 15, currentLoad: 12, avgRating: 4.5,
    },
    {
        id: 'c4', name: 'Марат Сейткали', phone: '+7 701 444 5566',
        status: 'on_break',
        currentLocation: { lat: 51.155, lng: 71.480 },
        activeOrdersCount: 0, maxWeight: 20, currentLoad: 0, avgRating: 3.9,
    },
];

const now = new Date();
const past  = (m: number) => new Date(now.getTime() - m * 60_000);
const future = (m: number) => new Date(now.getTime() + m * 60_000);

export const MOCK_ORDERS: Order[] = [
    {
        id: 'ORD-0042', customerName: 'Иван Петров',
        address: 'пр. Кабанбай Батыра 15', location: { lat: 51.178, lng: 71.458 },
        status: 'in_transit', priority: 'high',
        assignedCourierId: 'c1',
        eta: past(22),           // ETA 22 мин назад → задержан!
        createdAt: past(90), weight: 5,
        delayMinutes: 22, isAtRisk: true,
    },
    {
        id: 'ORD-0043', customerName: 'Анна Сидорова',
        address: 'ул. Сарайшык 5',  location: { lat: 51.163, lng: 71.452 },
        status: 'in_transit', priority: 'standard',
        assignedCourierId: 'c2',
        eta: future(8),
        createdAt: past(60), weight: 3,
        delayMinutes: 0, isAtRisk: false,
    },
    {
        id: 'ORD-0044', customerName: 'Олег Нурманов',
        address: 'пр. Республики 32', location: { lat: 51.182, lng: 71.443 },
        status: 'assigned', priority: 'urgent',
        assignedCourierId: 'c3',
        eta: future(35),
        createdAt: past(20), weight: 8,
        delayMinutes: 0, isAtRisk: false,
    },
    {
        id: 'ORD-0045', customerName: 'Мария Козлова',
        address: 'ул. Достык 14',   location: { lat: 51.171, lng: 71.471 },
        status: 'in_transit', priority: 'standard',
        assignedCourierId: 'c2',
        eta: past(5),             // небольшая задержка
        createdAt: past(80), weight: 2,
        delayMinutes: 5, isAtRisk: true,
    },
    {
        id: 'ORD-0046', customerName: 'Нурлан Ахметов',
        address: 'ул. Иманова 10',  location: { lat: 51.190, lng: 71.460 },
        status: 'pending', priority: 'low',
        eta: future(60),
        createdAt: past(10), weight: 1,
        delayMinutes: 0, isAtRisk: false,
    },
];

export const MOCK_ALERTS: Alert[] = [
    {
        id: 'a1', orderId: 'ORD-0042', courierId: 'c1',
        level: 'critical',
        message: 'Курьер Алексей Дронов опаздывает на 22 мин. AI рекомендует переназначить на Дмитрия Кима.',
        timestamp: new Date(), acknowledged: false,
    },
    {
        id: 'a2', orderId: 'ORD-0045', courierId: 'c2',
        level: 'warning',
        message: 'Заказ ORD-0045: небольшая задержка 5 мин. Мониторинг.',
        timestamp: new Date(), acknowledged: false,
    },
];
