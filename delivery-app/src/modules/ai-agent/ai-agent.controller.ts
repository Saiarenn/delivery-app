import { Controller, Post, Get, Body } from '@nestjs/common';
import { AiAgentService } from './ai-agent.service';
import {MOCK_DELAY_EVENT} from "@modules/ai-agent/mock/mock-data";

@Controller('api/v1/ai')
export class AiAgentController {
    constructor(private readonly service: AiAgentService) {}

    /** GET /api/v1/ai/demo — запуск на моковых данных */
    @Get('demo')
    async demo() {
        const decision = await this.service.runDemo();
        return {
            decision,
            // Выводим объяснение отдельно для читаемости
            explanationFormatted: decision.explanation,
        };
    }

    /** POST /api/v1/ai/recommendations/reassign */
    @Post('recommendations/reassign')
    async recommend(@Body() body: {
        orderId: string;
        delayMinutes: number;
        reason?: string;
    }) {
        // В реальном проекте — загружаем данные из БД
        // Здесь для демо используем моки с подменой delayMinutes
        const event = { ...MOCK_DELAY_EVENT, ...body };
        const decision = await this.service.runDemo();
        return decision;
    }
}
