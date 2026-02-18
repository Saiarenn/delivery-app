import { Injectable } from '@nestjs/common';
import { DispatcherAgent } from './dispatcher.agent';
import {
    MOCK_COURIERS, MOCK_DELAYED_ORDER, MOCK_DELAY_EVENT,
} from './mock/mock-data';
import { AgentDecision, Courier, DelayEvent, Order } from './types/agent.types';

@Injectable()
export class AiAgentService {
    constructor(private readonly agent: DispatcherAgent) {}

    /** Запуск агента на реальных данных из БД */
    async handleDelay(
        event: DelayEvent,
        delayedOrder: Order,
        currentCourier: Courier,
        allCouriers: Courier[],
    ): Promise<AgentDecision> {
        return this.agent.analyzeDelay(event, delayedOrder, currentCourier, allCouriers);
    }

    /** Демо-запуск на моковых данных */
    async runDemo(): Promise<AgentDecision> {
        const currentCourier = MOCK_COURIERS.find(c => c.id === 'c1')!;
        return this.agent.analyzeDelay(
            MOCK_DELAY_EVENT,
            MOCK_DELAYED_ORDER,
            currentCourier,
            MOCK_COURIERS,
        );
    }
}
