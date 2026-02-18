import React, { useEffect } from 'react';
import { useETA } from '../../hooks/useETA';

interface Props { orderId: string; onClose: () => void; }

const ETAPanel: React.FC<Props> = ({ orderId, onClose }) => {
    const { predict, result, loading } = useETA();

    useEffect(() => {
        // Вызываем ML сервис с примерными параметрами
        // В реальном проекте — берём данные заказа по orderId
        predict({
            distance_km:      5.5,
            hour_of_day:      new Date().getHours(),
            district:         'center',
            order_type:       'standard',
            weather:          'clear',
            num_stops_before: 2,
        });
    }, [orderId]);

    return (
        <div className="bg-white border-t shadow-lg px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-6">
                <div>
                    <p className="text-xs text-gray-500">Заказ</p>
                    <p className="text-sm font-bold font-mono">{orderId}</p>
                </div>

                {loading ? (
                    <p className="text-sm text-gray-400 animate-pulse">🤖 ML рассчитывает ETA...</p>
                ) : result ? (
                    <>
                        <div>
                            <p className="text-xs text-gray-500">ETA (ML прогноз)</p>
                            <p className="text-lg font-bold text-blue-600">{result.eta_minutes} мин</p>
                        </div>
                        <div>
                            <p className="text-xs text-gray-500">Доверительный интервал</p>
                            <p className="text-sm font-medium text-gray-700">
                                {result.eta_minutes_low}–{result.eta_minutes_high} мин
                            </p>
                        </div>
                        <div>
                            <p className="text-xs text-gray-500">Точность</p>
                            <p className="text-sm font-medium text-green-600">
                                ±{result.confidence_interval} мин
                            </p>
                        </div>
                        {result.estimated_arrival_time && (
                            <div>
                                <p className="text-xs text-gray-500">Прибытие</p>
                                <p className="text-sm font-bold">
                                    {new Date(result.estimated_arrival_time).toLocaleTimeString('ru-RU', {
                                        hour: '2-digit', minute: '2-digit'
                                    })}
                                </p>
                            </div>
                        )}
                    </>
                ) : null}
            </div>
            <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-700 text-xl font-bold"
            >×</button>
        </div>
    );
};

export default ETAPanel;
