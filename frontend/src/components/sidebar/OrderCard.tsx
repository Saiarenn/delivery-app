import React from 'react';
import type { Order } from '../../types/dashboard.types';

interface Props {
    order: Order;
    isSelected: boolean;
    onSelect: (id: string) => void;
    onRequestAiHelp?: (orderId: string, delayMinutes: number) => void;
}

const PRIORITY_BADGE: Record<string, string> = {
    urgent:   'bg-red-100 text-red-700',
    high:     'bg-orange-100 text-orange-700',
    standard: 'bg-blue-100 text-blue-700',
    low:      'bg-gray-100 text-gray-600',
};

const STATUS_DOT: Record<string, string> = {
    pending:    'bg-gray-400',
    assigned:   'bg-yellow-400',
    picked_up:  'bg-blue-400',
    in_transit: 'bg-blue-600',
    delivered:  'bg-green-500',
    cancelled:  'bg-gray-300',
};

const OrderCard: React.FC<Props> = ({ order, isSelected, onSelect, onRequestAiHelp }) => {
    // Карточка с риском — красная рамка + анимация [web:69]
    const riskStyle = order.isAtRisk
        ? 'border-red-400 bg-red-50 shadow-red-100 shadow-md animate-pulse-border'
        : 'border-gray-200 bg-white hover:border-blue-300';

    const selectedStyle = isSelected ? 'ring-2 ring-blue-500' : '';

    const etaStr = new Date(order.eta).toLocaleTimeString('ru-RU', {
        hour: '2-digit', minute: '2-digit'
    });

    return (
        <div
            className={`rounded-xl border-2 p-3 cursor-pointer transition-all duration-200 ${riskStyle} ${selectedStyle}`}
            onClick={() => onSelect(order.id)}
        >
            {/* Шапка */}
            <div className="flex items-center justify-between mb-1">
                <span className="font-mono text-xs font-bold text-gray-700">{order.id}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${PRIORITY_BADGE[order.priority]}`}>
          {order.priority.toUpperCase()}
        </span>
            </div>

            {/* Клиент */}
            <p className="text-sm font-semibold text-gray-800 truncate">{order.customerName}</p>
            <p className="text-xs text-gray-500 truncate mt-0.5">📍 {order.address}</p>

            {/* Статус + ETA */}
            <div className="flex items-center justify-between mt-2">
                <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${STATUS_DOT[order.status]}`} />
                    <span className="text-xs text-gray-600 capitalize">{order.status.replace('_', ' ')}</span>
                </div>
                <span className="text-xs text-gray-500">ETA {etaStr}</span>
            </div>

            {/* Алерт задержки */}
            {order.isAtRisk && (
                <div className="mt-2 flex items-center gap-1.5 bg-red-100 rounded-lg px-2 py-1">
                    <span className="text-base">⚠️</span>
                    <span className="text-xs font-semibold text-red-700">
            Риск задержки: +{order.delayMinutes} мин
          </span>
                </div>
            )}
            {order.isAtRisk && (
                <div className="mt-2 space-y-1.5">
                    <div className="flex items-center gap-1.5 bg-red-100 rounded-lg px-2 py-1">
                        <span className="text-base">⚠️</span>
                        <span className="text-xs font-semibold text-red-700">
              Риск задержки: +{order.delayMinutes} мин
            </span>
                    </div>

                    {/* Кнопка AI — останавливаем всплытие клика чтобы не выделять карточку */}
                    {onRequestAiHelp && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onRequestAiHelp(order.id, order.delayMinutes ?? 0);
                            }}
                            className="w-full text-xs bg-blue-600 hover:bg-blue-700 text-white
                         rounded-lg px-2 py-1.5 font-medium transition-colors
                         flex items-center justify-center gap-1"
                        >
                            🤖 Спросить AI-агента
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default OrderCard;
