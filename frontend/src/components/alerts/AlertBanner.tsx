import React from 'react';
import type { Alert } from '../../types/dashboard.types';

interface Props {
    alerts: Alert[];
    onAcknowledge: (id: string) => void;
}

const LEVEL_STYLE: Record<string, string> = {
    critical: 'bg-red-600 text-white',
    warning:  'bg-yellow-500 text-white',
    info:     'bg-blue-500 text-white',
};

const AlertBanner: React.FC<Props> = ({ alerts, onAcknowledge }) => {
    const active = alerts.filter(a => !a.acknowledged);
    if (active.length === 0) return null;

    return (
        <div className="flex flex-col gap-1 px-4 py-2">
            {active.map(alert => (
                <div
                    key={alert.id}
                    className={`flex items-start justify-between gap-3 px-4 py-2.5
                      rounded-xl text-sm font-medium shadow-lg
                      ${LEVEL_STYLE[alert.level]}`}
                >
                    <span className="flex-1">{alert.message}</span>
                    <button
                        onClick={() => onAcknowledge(alert.id)}
                        className="flex-shrink-0 text-white/80 hover:text-white text-lg leading-none"
                        title="Закрыть"
                    >
                        ×
                    </button>
                </div>
            ))}
        </div>
    );
};

export default AlertBanner;
