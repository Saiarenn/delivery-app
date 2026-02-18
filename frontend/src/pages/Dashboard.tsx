import React, { useState, useCallback } from 'react';
import DeliveryMap     from '../components/map/DeliveryMap';
import OrderList       from '../components/sidebar/OrderList';
import AlertBanner     from '../components/alerts/AlertBanner';
import ETAPanel        from '../components/eta/ETAPanel';
import { useOrders }   from '../hooks/useOrders';
import { useCouriers } from '../hooks/useCouriers';
import { useWebSocket } from '../hooks/useWebSocket';
import type { Alert }  from '../types/dashboard.types';
import { aiApi }       from '../api/client';

interface Props {
    currentUser: { email: string; role: string; fullName: string };
    onLogout: () => void;
}

const Dashboard: React.FC<Props> = ({ currentUser, onLogout }) => {
    const {
        orders, loading, updateOrder, refetch,
        alerts: orderAlerts,   // ← алерты из задержанных заказов
        dismissAlert,
    } = useOrders();

    const { couriers, updateCourierLocation } = useCouriers();

    const [wsAlerts,  setWsAlerts]  = useState<Alert[]>([]);  // ← WS + AI алерты
    const [selectedOrderId, setSelected] = useState<string | null>(null);
    const [aiLoading, setAiLoading] = useState(false);

    // Все алерты вместе
    const allAlerts = [...orderAlerts, ...wsAlerts];

    // ── WebSocket ───────────────────────────────────────────────────────────────
    const handleWsMessage = useCallback((msg: any) => {
        switch (msg.type) {
            case 'order:status_changed':
                updateOrder({ id: msg.payload.orderId, status: msg.payload.status });
                break;

            case 'courier:location_update':
                updateCourierLocation(msg.payload.courierId, {
                    lat: msg.payload.lat,
                    lng: msg.payload.lng,
                });
                break;

            case 'alert:delay_detected':
                setWsAlerts(prev => [...prev, {
                    id:           `ws-${Date.now()}`,
                    orderId:      msg.payload.orderId,
                    courierId:    msg.payload.courierId,
                    level:        'critical' as const,
                    message:      `⚠️ Задержка ${msg.payload.delayMinutes} мин: заказ ${msg.payload.orderId}`,
                    timestamp:    new Date(),
                    acknowledged: false,
                }]);
                break;

            case 'recommendation:new':
                setWsAlerts(prev => [...prev, {
                    id:           `rec-${Date.now()}`,
                    orderId:      msg.payload.orderId,
                    level:        'warning' as const,
                    message:      `🤖 AI: ${msg.payload.explanation}`,
                    timestamp:    new Date(),
                    acknowledged: false,
                }]);
                break;
        }
    }, [updateOrder, updateCourierLocation]);

    const { connected } = useWebSocket(handleWsMessage);

    // ── AI агент ────────────────────────────────────────────────────────────────
    const requestAiHelp = async (orderId: string, delayMinutes: number) => {
        setAiLoading(true);
        try {
            const decision = await aiApi.getRecommendations({ orderId, delayMinutes });
            setWsAlerts(prev => [...prev, {
                id:           `ai-${Date.now()}`,
                orderId,
                level:        'warning' as const,
                message:      decision.explanation ?? '🤖 AI проанализировал ситуацию',
                timestamp:    new Date(),
                acknowledged: false,
            }]);
        } catch {
            setWsAlerts(prev => [...prev, {
                id:           `ai-err-${Date.now()}`,
                orderId,
                level:        'info' as const,
                message:      '🤖 AI-агент временно недоступен',
                timestamp:    new Date(),
                acknowledged: false,
            }]);
        } finally {
            setAiLoading(false);
        }
    };

    // ── Статистика ──────────────────────────────────────────────────────────────
    const stats = {
        totalActive:    orders.filter(o => !['delivered', 'cancelled'].includes(o.status)).length,
        delayed:        orders.filter(o => o.isAtRisk).length,
        completedToday: orders.filter(o => o.status === 'delivered').length,
        activeCouriers: couriers.filter(c => c.status !== 'offline').length,
        onTimeRate:     orders.length
            ? Math.round((1 - orders.filter(o => o.isAtRisk).length / orders.length) * 100)
            : 100,
    };

    // ── Закрытие алертов из обоих источников ────────────────────────────────────
    const handleAcknowledge = useCallback((id: string) => {
        dismissAlert(id);   // из orderAlerts
        setWsAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged: true } : a));
    }, [dismissAlert]);

    return (
        <div className="flex flex-col h-screen bg-gray-50">

            {/* ── Хедер ── */}
            <header className="flex items-center justify-between px-5 py-3 bg-white border-b shadow-sm">
                <div className="flex items-center gap-3">
                    <span className="text-2xl">🚚</span>
                    <div>
                        <h1 className="text-base font-bold">DeliveryApp — Диспетчер</h1>
                        <p className="text-xs text-gray-400">
                            {new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}
                        </p>
                    </div>
                </div>

                {/* Статы */}
                <div className="flex gap-5">
                    {[
                        { label: 'Активных',  value: stats.totalActive,     color: 'text-blue-600'  },
                        { label: 'Задержек',  value: stats.delayed,         color: 'text-red-500'   },
                        { label: 'Курьеров',  value: stats.activeCouriers,  color: 'text-green-600' },
                        { label: 'Вовремя',   value: `${stats.onTimeRate}%`,color: 'text-green-600' },
                    ].map(s => (
                        <div key={s.label} className="text-center">
                            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
                            <p className="text-[10px] text-gray-400">{s.label}</p>
                        </div>
                    ))}
                </div>

                {/* Индикаторы + юзер */}
                <div className="flex items-center gap-3">
                    <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-medium
            ${connected
                        ? 'bg-green-50 border-green-200 text-green-700'
                        : 'bg-red-50 border-red-200 text-red-600'}`}>
                        <span className={`w-2 h-2 rounded-full ${connected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
                        {connected ? 'Live' : 'Reconnecting...'}
                    </div>

                    <div className={`flex items-center gap-1.5 border rounded-full px-3 py-1 text-xs font-medium
            ${aiLoading
                        ? 'bg-yellow-50 border-yellow-200 text-yellow-700'
                        : 'bg-blue-50 border-blue-200 text-blue-700'}`}>
            <span className={`w-2 h-2 rounded-full ${aiLoading
                ? 'bg-yellow-500 animate-ping'
                : 'bg-blue-500 animate-pulse'}`} />
                        {aiLoading ? 'AI думает...' : 'AI Agent'}
                    </div>

                    <button
                        onClick={refetch}
                        className="text-xs text-gray-500 hover:text-gray-800 border rounded-lg px-3 py-1 transition-colors"
                    >
                        🔄 Обновить
                    </button>

                    <div className="flex items-center gap-2 bg-gray-50 border rounded-full px-3 py-1">
                        <span className="text-xs text-gray-600">👤 {currentUser.fullName}</span>
                        <span className="text-[10px] text-gray-400 bg-gray-200 px-1.5 rounded-full">
              {currentUser.role}
            </span>
                    </div>

                    <button
                        onClick={onLogout}
                        className="text-xs text-gray-500 hover:text-red-600 border rounded-lg px-3 py-1 transition-colors"
                    >
                        Выйти
                    </button>
                </div>
            </header>

            {/* ── Алерты ── */}
            <AlertBanner
                alerts={allAlerts}
                onAcknowledge={handleAcknowledge}
            />

            {/* ── Основной контент ── */}
            <div className="flex flex-1 overflow-hidden">

                {/* Сайдбар */}
                <aside className="w-80 flex-shrink-0 bg-white border-r flex flex-col overflow-hidden">
                    <div className="px-3 pt-3 pb-1 border-b flex items-center justify-between">
                        <h2 className="text-sm font-bold text-gray-700">
                            📋 Заказы
                            {loading && (
                                <span className="ml-2 text-xs text-gray-400 animate-pulse">загрузка...</span>
                            )}
                        </h2>
                        {stats.delayed > 0 && (
                            <span className="bg-red-100 text-red-600 text-[10px] px-2 py-0.5 rounded-full font-semibold">
                {stats.delayed} с риском
              </span>
                        )}
                    </div>
                    <OrderList
                        orders={orders}
                        selectedOrderId={selectedOrderId}
                        onSelect={setSelected}
                        onRequestAiHelp={requestAiHelp}
                    />
                </aside>

                {/* Карта */}
                <main className="flex-1 flex flex-col relative">
                    <div className="flex-1">
                        <DeliveryMap
                            orders={orders}
                            couriers={couriers}
                            onOrderSelect={setSelected}
                        />
                    </div>

                    {selectedOrderId && (
                        <ETAPanel
                            orderId={selectedOrderId}
                            onClose={() => setSelected(null)}
                        />
                    )}
                </main>
            </div>
        </div>
    );
};

export default Dashboard;
