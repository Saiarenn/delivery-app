import { AgentDecision, DelayEvent, ReassignmentCandidate } from './types/agent.types';

export class ExplanationGenerator {
    /**
     * Генерирует человекочитаемое объяснение решения для диспетчера
     */
    generate(
        decision: AgentDecision,
        event: DelayEvent,
        orderAddress: string,
        currentCourierName: string,
    ): string {
        const time = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

        const header = this.buildHeader(event, currentCourierName, orderAddress, time);

        if (decision.action === 'wait') {
            return `${header}\n\n${this.buildWaitExplanation(decision)}`;
        }

        if (decision.action === 'escalate') {
            return `${header}\n\n${this.buildEscalateExplanation(decision)}`;
        }

        if (decision.action === 'reassign' && decision.recommendation) {
            return `${header}\n\n${this.buildReassignExplanation(decision, decision.recommendation)}`;
        }

        return `${header}\n\nАгент не смог выработать рекомендацию. Требуется ручное вмешательство.`;
    }

    private buildHeader(
        event: DelayEvent,
        courierName: string,
        address: string,
        time: string,
    ): string {
        return [
            `⚠️  ОБНАРУЖЕНА ЗАДЕРЖКА [${time}]`,
            `─────────────────────────────────────`,
            `📦 Заказ:    ${event.orderId}`,
            `📍 Адрес:    ${address}`,
            `🚴 Курьер:   ${courierName}`,
            `🕐 Плановое ETA:   ${event.plannedETA.toLocaleTimeString('ru-RU')}`,
            `🕐 Текущее время:  ${event.currentTime.toLocaleTimeString('ru-RU')}`,
            `⏱️  Задержка:  ${event.delayMinutes} мин ${event.reason ? `(причина: ${event.reason})` : ''}`,
        ].join('\n');
    }

    private buildWaitExplanation(decision: AgentDecision): string {
        return [
            `✅  РЕШЕНИЕ: ОЖИДАТЬ (уверенность: ${Math.round(decision.confidence * 100)}%)`,
            ``,
            `Агент рекомендует не переназначать заказ, поскольку:`,
            `• Задержка ${decision.delayMinutes} мин находится в пределах допустимого порога`,
            `• Переназначение займёт больше времени, чем ожидание текущего курьера`,
            `• Доступных курьеров в радиусе 5 км: ${decision.allCandidates.length}`,
            ``,
            `Действий не требуется. Мониторинг продолжается.`,
        ].join('\n');
    }

    private buildEscalateExplanation(decision: AgentDecision): string {
        return [
            `🔴  РЕШЕНИЕ: ЭСКАЛАЦИЯ К МЕНЕДЖЕРУ (уверенность: ${Math.round(decision.confidence * 100)}%)`,
            ``,
            `Автоматическое переназначение невозможно:`,
            `• Задержка ${decision.delayMinutes} мин — критическая`,
            `• Свободных курьеров в зоне доставки не найдено`,
            `• Требуется ручное решение: связаться с клиентом или изменить условия`,
            ``,
            `Рекомендуется уведомить клиента о задержке.`,
        ].join('\n');
    }

    private buildReassignExplanation(
        decision: AgentDecision,
        best: ReassignmentCandidate,
    ): string {
        const { scoreBreakdown: sb } = best;
        const otherCount = decision.allCandidates.length - 1;

        return [
            `🔄  РЕШЕНИЕ: ПЕРЕНАЗНАЧИТЬ КУРЬЕРА (уверенность: ${Math.round(decision.confidence * 100)}%)`,
            ``,
            `👤 Рекомендуемый курьер: ${best.courier.name}`,
            `   📞 Телефон: ${best.courier.phone}`,
            `   📍 Расстояние до точки: ${best.distanceKm.toFixed(1)} км`,
            `   ⏱️  Прибудет через: ~${best.estimatedPickupMinutes} мин`,
            `   📦 Загрузка: ${best.courier.currentLoad}/${best.courier.maxWeight} кг`,
            `   ⭐ Рейтинг: ${best.courier.avgRating.toFixed(1)} / 5.0`,
            `   ✅ Выполнено сегодня: ${best.courier.completedToday} заказов`,
            ``,
            `📊 Оценка кандидата (score: ${best.score.toFixed(2)}/1.00):`,
            `   • Близость:     ${(sb.distanceScore * 100).toFixed(0)}%`,
            `   • Свободность:  ${(sb.loadScore * 100).toFixed(0)}%`,
            `   • Рейтинг:      ${(sb.ratingScore * 100).toFixed(0)}%`,
            `   • Опытность:    ${(sb.completedScore * 100).toFixed(0)}%`,
            ``,
            otherCount > 0
                ? `🔍 Рассмотрено альтернатив: ${otherCount} (показаны менее оптимальные)`
                : `🔍 Других кандидатов не найдено`,
            ``,
            `⚡ Ожидаемый выигрыш: переназначение сократит задержку с ${decision.delayMinutes} до ~${best.estimatedPickupMinutes} мин`,
            decision.requiresHumanApproval
                ? `\n🔐 Требуется подтверждение диспетчера перед переназначением`
                : `\n✅ Можно применить автоматически`,
        ].join('\n');
    }
}
