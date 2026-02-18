import { Injectable } from '@nestjs/common';
import {
    Courier, DelayEvent, Order,
    AgentDecision, ReassignmentCandidate, ReassignmentAction,
} from './types/agent.types';
import { haversine, estimateMinutes } from './utils/haversine';
import { ExplanationGenerator } from './explanation.generator';

// ── Константы ────────────────────────────────────────────────────────────────
const THRESHOLDS = {
    MIN_DELAY_TO_ACT:         15,  // мин — ниже этого просто ждём
    CRITICAL_DELAY:           45,  // мин — эскалация к менеджеру
    MAX_SEARCH_RADIUS_KM:     10,  // км — радиус поиска курьеров
    AUTO_APPROVE_MAX_DELAY:   30,  // мин — до этого агент решает сам
    SERVICE_TIME_PER_STOP:    5,   // мин на обслуживание каждой остановки
    AVG_SPEED_KMH:            28,
};

// Веса для scoring-функции
const WEIGHTS = {
    distance:  0.45,  // расстояние — самый важный фактор
    load:      0.25,  // свободность курьера
    rating:    0.20,  // рейтинг
    completed: 0.10,  // опыт (кол-во заказов сегодня)
};

@Injectable()
export class DispatcherAgent {
    private readonly explainer = new ExplanationGenerator();

    /**
     * Главная функция агента — анализирует задержку и принимает решение
     */
    async analyzeDelay(
        event: DelayEvent,
        delayedOrder: Order,
        currentCourier: Courier,
        allCouriers: Courier[],
    ): Promise<AgentDecision> {
        console.log(
            `\n[AI Agent] Анализ задержки: заказ ${event.orderId}, ` +
            `курьер ${currentCourier.name}, задержка ${event.delayMinutes} мин`
        );

        // ── Шаг 1: Определяем действие ──────────────────────────────────────────
        const action = this.determineAction(event.delayMinutes);

        if (action === 'wait') {
            const decision: AgentDecision = {
                action: 'wait',
                orderId: event.orderId,
                delayMinutes: event.delayMinutes,
                recommendation: null,
                allCandidates: [],
                explanation: '',
                confidence: 0.9,
                timestamp: new Date(),
                requiresHumanApproval: false,
            };
            decision.explanation = this.explainer.generate(
                decision, event, delayedOrder.address, currentCourier.name
            );
            return decision;
        }

        // ── Шаг 2: Находим свободных курьеров в радиусе ─────────────────────────
        const candidates = this.findCandidates(
            event, delayedOrder, currentCourier, allCouriers
        );

        if (action === 'escalate' || candidates.length === 0) {
            const decision: AgentDecision = {
                action: 'escalate',
                orderId: event.orderId,
                delayMinutes: event.delayMinutes,
                recommendation: null,
                allCandidates: candidates,
                explanation: '',
                confidence: 0.85,
                timestamp: new Date(),
                requiresHumanApproval: true,
            };
            decision.explanation = this.explainer.generate(
                decision, event, delayedOrder.address, currentCourier.name
            );
            return decision;
        }

        // ── Шаг 3: Выбираем лучшего кандидата ───────────────────────────────────
        const best = candidates[0]; // уже отсортированы по score desc

        const confidence = this.calculateConfidence(best, candidates);
        const requiresHumanApproval = event.delayMinutes > THRESHOLDS.AUTO_APPROVE_MAX_DELAY
            || delayedOrder.priority === 'urgent';

        const decision: AgentDecision = {
            action: 'reassign',
            orderId: event.orderId,
            delayMinutes: event.delayMinutes,
            recommendation: best,
            allCandidates: candidates,
            explanation: '',
            confidence,
            timestamp: new Date(),
            requiresHumanApproval,
        };

        decision.explanation = this.explainer.generate(
            decision, event, delayedOrder.address, currentCourier.name
        );

        return decision;
    }

    // ── Приватные методы ──────────────────────────────────────────────────────

    private determineAction(delayMinutes: number): ReassignmentAction {
        if (delayMinutes < THRESHOLDS.MIN_DELAY_TO_ACT) return 'wait';
        if (delayMinutes >= THRESHOLDS.CRITICAL_DELAY)  return 'escalate';
        return 'reassign';
    }

    private findCandidates(
        event: DelayEvent,
        order: Order,
        currentCourier: Courier,
        allCouriers: Courier[],
    ): ReassignmentCandidate[] {
        const candidates: ReassignmentCandidate[] = [];

        for (const courier of allCouriers) {
            // Пропускаем текущего курьера и недоступных
            if (courier.id === currentCourier.id) continue;
            if (courier.status !== 'available') continue;
            if (!courier.currentLocation) continue;

            // Проверяем грузоподъёмность
            const remainingCapacity = courier.maxWeight - courier.currentLoad;
            if (remainingCapacity < order.weight) continue;

            // Проверяем радиус
            const distanceToCourier = haversine(event.courierLocation, courier.currentLocation);
            if (distanceToCourier > THRESHOLDS.MAX_SEARCH_RADIUS_KM) continue;

            // Расстояние от курьера до точки доставки
            const distanceToDelivery = haversine(courier.currentLocation, order.location);
            const pickupMinutes  = estimateMinutes(distanceToCourier,  THRESHOLDS.AVG_SPEED_KMH);
            const deliveryMinutes = estimateMinutes(distanceToDelivery, THRESHOLDS.AVG_SPEED_KMH);

            const score = this.calculateScore(
                courier, distanceToDelivery, THRESHOLDS.MAX_SEARCH_RADIUS_KM
            );

            candidates.push({
                courier,
                distanceKm: parseFloat(distanceToDelivery.toFixed(2)),
                estimatedPickupMinutes: pickupMinutes,
                estimatedDeliveryMinutes: deliveryMinutes,
                score,
                scoreBreakdown: this.getScoreBreakdown(courier, distanceToDelivery),
            });
        }

        // Сортируем по score убыванию
        return candidates.sort((a, b) => b.score - a.score);
    }

    /**
     * Многофакторная scoring-функция
     * Каждый компонент нормируется в [0, 1], затем взвешивается
     */
    private calculateScore(
        courier: Courier,
        distanceKm: number,
        maxRadius: number,
    ): number {
        const breakdown = this.getScoreBreakdown(courier, distanceKm, maxRadius);
        return (
            breakdown.distanceScore  * WEIGHTS.distance +
            breakdown.loadScore      * WEIGHTS.load +
            breakdown.ratingScore    * WEIGHTS.rating +
            breakdown.completedScore * WEIGHTS.completed
        );
    }

    private getScoreBreakdown(
        courier: Courier,
        distanceKm: number,
        maxRadius = THRESHOLDS.MAX_SEARCH_RADIUS_KM,
    ) {
        // Ближе = лучше (линейная нормировка)
        const distanceScore  = Math.max(0, 1 - distanceKm / maxRadius);
        // Меньше груза = лучше
        const loadScore      = 1 - courier.currentLoad / courier.maxWeight;
        // Рейтинг 1-5 → 0-1
        const ratingScore    = (courier.avgRating - 1) / 4;
        // Больше выполнено сегодня = опытнее (cap 20)
        const completedScore = Math.min(courier.completedToday / 20, 1);

        return {
            distanceScore:  parseFloat(distanceScore.toFixed(3)),
            loadScore:      parseFloat(loadScore.toFixed(3)),
            ratingScore:    parseFloat(ratingScore.toFixed(3)),
            completedScore: parseFloat(completedScore.toFixed(3)),
        };
    }

    /**
     * Уверенность агента: высокая если лучший кандидат явно лучше остальных
     */
    private calculateConfidence(
        best: ReassignmentCandidate,
        all: ReassignmentCandidate[],
    ): number {
        if (all.length === 1) return 0.75; // только один вариант — умеренная уверенность
        const second = all[1];
        const gap = best.score - second.score;
        // gap > 0.2 → высокая уверенность, gap < 0.05 → низкая
        return parseFloat(Math.min(0.5 + gap * 2.5, 0.99).toFixed(2));
    }
}
