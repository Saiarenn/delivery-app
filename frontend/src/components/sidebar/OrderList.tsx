import React, { useState } from 'react';
import type { Order } from '../../types/dashboard.types';
import OrderCard from './OrderCard';

interface Props {
    orders: Order[];
    selectedOrderId: string | null;
    onSelect: (id: string) => void;
    onRequestAiHelp?: (orderId: string, delayMinutes: number) => void;
}

type FilterTab = 'all' | 'at_risk' | 'in_transit' | 'pending';

const OrderList: React.FC<Props> = ({ orders, selectedOrderId, onSelect, onRequestAiHelp }) => {
    const [filter, setFilter] = useState<FilterTab>('all');
    const [search, setSearch] = useState('');

    const atRiskCount = orders.filter(o => o.isAtRisk).length;

    const filtered = orders.filter(order => {
        const matchesFilter =
            filter === 'all'       ? true :
                filter === 'at_risk'   ? !!order.isAtRisk :
                    filter === 'in_transit'? order.status === 'in_transit' :
                        filter === 'pending'   ? order.status === 'pending' :
                            true;

        const matchesSearch =
            !search ||
            order.customerName.toLowerCase().includes(search.toLowerCase()) ||
            order.id.toLowerCase().includes(search.toLowerCase()) ||
            order.address.toLowerCase().includes(search.toLowerCase());

        return matchesFilter && matchesSearch;
    });

    const tabs: { id: FilterTab; label: string; badge?: number }[] = [
        { id: 'all',        label: 'Все',       badge: orders.length },
        { id: 'at_risk',    label: '⚠️ Риск',   badge: atRiskCount },
        { id: 'in_transit', label: 'В пути' },
        { id: 'pending',    label: 'Ожидают' },
    ];

    return (
        <div className="flex flex-col h-full">
            {/* Поиск */}
            <div className="px-3 pt-3 pb-2">
                <input
                    type="text"
                    placeholder="🔍 Поиск заказа..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2
                     focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
            </div>

            {/* Фильтр-табы */}
            <div className="flex gap-1 px-3 pb-2 overflow-x-auto">
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setFilter(tab.id)}
                        className={`flex-shrink-0 text-xs px-3 py-1.5 rounded-full font-medium transition-colors
              ${filter === tab.id
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }
              ${tab.id === 'at_risk' && atRiskCount > 0 ? 'ring-2 ring-red-400' : ''}
            `}
                    >
                        {tab.label}
                        {tab.badge !== undefined && (
                            <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px]
                ${filter === tab.id ? 'bg-blue-500' : 'bg-gray-200 text-gray-600'}`}>
                {tab.badge}
              </span>
                        )}
                    </button>
                ))}
            </div>

            {/* Список карточек */}
            <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-2">
                {filtered.length === 0 ? (
                    <div className="text-center text-gray-400 text-sm mt-8">
                        Заказов не найдено
                    </div>
                ) : (
                    // Сортировка: at_risk сначала
                    [...filtered]
                        .sort((a, b) => (b.isAtRisk ? 1 : 0) - (a.isAtRisk ? 1 : 0))
                        .map(order => (
                            <OrderCard
                                key={order.id}
                                order={order}
                                isSelected={selectedOrderId === order.id}
                                onSelect={onSelect}
                                onRequestAiHelp={onRequestAiHelp}
                            />
                        ))
                )}
            </div>
        </div>
    );
};

export default OrderList;
