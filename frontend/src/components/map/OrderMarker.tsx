import React from 'react';
import { Marker, Popup } from 'react-leaflet';
import type { Order } from '../../types/dashboard.types';
import { orderIcon } from './mapIcons';

const STATUS_LABEL: Record<string, string> = {
    pending:    '⏳ Ожидает',
    assigned:   '✅ Назначен',
    picked_up:  '📬 Забран',
    in_transit: '🚚 В пути',
    delivered:  '✅ Доставлен',
    cancelled:  '❌ Отменён',
};

interface Props {
    order: Order;
    onSelect: (id: string) => void;
}

const OrderMarker: React.FC<Props> = ({ order, onSelect }) => (
    <Marker
        position={[order.location.lat, order.location.lng]}
        icon={orderIcon(order.priority, !!order.isAtRisk)}
        eventHandlers={{ click: () => onSelect(order.id) }}
    >
        <Popup>
            <div className="min-w-[180px]">
                <p className="font-bold text-sm">{order.id}</p>
                <p className="text-xs text-gray-600 mb-1">{order.customerName}</p>
                <p className="text-xs">📍 {order.address}</p>
                <p className="text-xs">{STATUS_LABEL[order.status]}</p>
                {order.isAtRisk && (
                    <p className="text-xs font-semibold text-red-600 mt-1">
                        ⚠️ Задержка {order.delayMinutes} мин!
                    </p>
                )}
                <p className="text-xs text-gray-400 mt-1">
                    ETA: {new Date(order.eta).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                </p>
            </div>
        </Popup>
    </Marker>
);

export default OrderMarker;
