import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiAgentController } from './ai-agent.controller';
import { AiAgentService }    from './ai-agent.service';
import { DispatcherAgent }   from './dispatcher.agent';

@Module({
    controllers: [AiAgentController],
    providers:   [AiAgentService, DispatcherAgent],
    exports:     [AiAgentService],
})
export class AiAgentModule {}
