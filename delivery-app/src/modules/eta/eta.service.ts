import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class EtaService {
    private readonly logger = new Logger(EtaService.name);
    private readonly mlUrl: string;

    constructor(private config: ConfigService) {
        this.mlUrl = config.get('ML_SERVICE_URL', 'http://localhost:8000');
    }

    async predict(params: {
        distance_km: number;
        hour_of_day: number;
        district: string;
        order_type: string;
        weather: string;
        num_stops_before: number;
    }) {
        try {
            const res = await fetch(`${this.mlUrl}/predict`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(params),
                signal: AbortSignal.timeout(5000), // таймаут 5 сек
            });

            if (!res.ok) throw new Error(`ML service error: ${res.status}`);
            return res.json();
        } catch (error) {
            this.logger.error('ML service unavailable', error);
            // Fallback: простая линейная формула если ML недоступен
            const fallbackEta = Math.round((params.distance_km / 28) * 60);
            return {
                eta_minutes:       fallbackEta,
                eta_minutes_low:   fallbackEta - 5,
                eta_minutes_high:  fallbackEta + 10,
                confidence_interval: 7.5,
                model_version:     'fallback-linear',
            };
        }
    }
}
