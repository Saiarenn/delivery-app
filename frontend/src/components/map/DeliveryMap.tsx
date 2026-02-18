import React from 'react';
import { MapContainer, TileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { Order, Courier } from '../../types/dashboard.types';
import CourierMarker from './CourierMarker';
import OrderMarker from './OrderMarker';

interface Props {
    orders: Order[];
    couriers: Courier[];
    onOrderSelect: (id: string) => void;
}

// Центр Астаны
const ASTANA_CENTER: [number, number] = [51.1694, 71.4491];

const DeliveryMap: React.FC<Props> = ({ orders, couriers, onOrderSelect }) => (
    <MapContainer
        center={ASTANA_CENTER}
        zoom={13}
        style={{ height: '100%', width: '100%' }}
        zoomControl={true}
    >
        <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='© <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>'
        />

        {/* Маркеры курьеров */}
        {couriers.map(courier => (
            <CourierMarker key={courier.id} courier={courier} />
        ))}

        {/* Маркеры заказов (только активные) */}
        {orders
            .filter(o => o.status !== 'delivered' && o.status !== 'cancelled')
            .map(order => (
                <OrderMarker key={order.id} order={order} onSelect={onOrderSelect} />
            ))
        }
    </MapContainer>
);

export default DeliveryMap;
