import { Courier, Order, ActiveRoute, DelayEvent } from '../types/agent.types';

// Астана — реальные координаты центра и районов
export const MOCK_COURIERS: Courier[] = [
    {
        id: 'c1',
        name: 'Алексей Дронов',
        phone: '+7 701 111 2233',
        status: 'busy',           // текущий курьер с задержкой
        currentLocation: { lat: 51.1694, lng: 71.4491 },
        maxWeight: 20,
        currentLoad: 8,
        completedToday: 5,
        avgRating: 4.2,
    },
    {
        id: 'c2',
        name: 'Дмитрий Ким',
        phone: '+7 701 222 3344',
        status: 'available',
        currentLocation: { lat: 51.175, lng: 71.455 }, // ~1 км от заказа
        maxWeight: 25,
        currentLoad: 3,
        completedToday: 8,
        avgRating: 4.8,
    },
    {
        id: 'c3',
        name: 'Сергей Панов',
        phone: '+7 701 333 4455',
        status: 'available',
        currentLocation: { lat: 51.185, lng: 71.465 }, // ~3 км
        maxWeight: 15,
        currentLoad: 0,
        completedToday: 12,
        avgRating: 4.5,
    },
    {
        id: 'c4',
        name: 'Иван Козлов',
        phone: '+7 701 444 5566',
        status: 'on_break',       // на перерыве — недоступен
        currentLocation: { lat: 51.160, lng: 71.440 },
        maxWeight: 20,
        currentLoad: 0,
        completedToday: 3,
        avgRating: 3.9,
    },
    {
        id: 'c5',
        name: 'Марат Сейткали',
        phone: '+7 701 555 6677',
        status: 'available',
        currentLocation: { lat: 51.155, lng: 71.480 }, // ~5 км, далеко
        maxWeight: 10,
        currentLoad: 9,           // перегружен
        completedToday: 7,
        avgRating: 4.1,
    },
];

export const MOCK_DELAYED_ORDER: Order = {
    id: 'ORD-20260218-0042',
    address: 'пр. Кабанбай Батыра 15, Астана',
    location: { lat: 51.178, lng: 71.458 },
    priority: 'high',
    weight: 5,
    status: 'in_transit',
    eta: new Date(Date.now() - 20 * 60 * 1000), // уже 20 мин назад должны были доставить
    assignedCourierId: 'c1',
};

export const MOCK_DELAY_EVENT: DelayEvent = {
    orderId:         MOCK_DELAYED_ORDER.id,
    courierId:       'c1',
    plannedETA:      MOCK_DELAYED_ORDER.eta,
    currentTime:     new Date(),
    delayMinutes:    22,
    courierLocation: { lat: 51.169, lng: 71.449 },
    reason:          'traffic_jam',
};
