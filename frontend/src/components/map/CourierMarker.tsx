import React from 'react';
import { Marker, Popup } from 'react-leaflet';
import { courierIcon } from './mapIcons';
import type {Courier} from "../../types/dashboard.types.ts";

const STATUS_LABEL: Record<string, string> = {
    available: '🟢 Свободен',
    busy:      '🔵 В работе',
    on_break:  '🟡 Перерыв',
    offline:   '⚫ Офлайн',
};

interface Props { courier: Courier; }

const CourierMarker: React.FC<Props> = ({ courier }) => (
    <Marker
        position={[courier.currentLocation.lat, courier.currentLocation.lng]}
        icon={courierIcon(courier.status)}
    >
        <Popup>
            <div className="min-w-[160px]">
                <p className="font-bold text-sm mb-1">🚴 {courier.name}</p>
                <p className="text-xs text-gray-500">{STATUS_LABEL[courier.status]}</p>
                <p className="text-xs mt-1">📦 Груз: {courier.currentLoad}/{courier.maxWeight} кг</p>
                <p className="text-xs">⭐ Рейтинг: {courier.avgRating}</p>
                <p className="text-xs">📞 {courier.phone}</p>
            </div>
        </Popup>
    </Marker>
);

export default CourierMarker;
