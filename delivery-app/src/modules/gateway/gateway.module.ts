import { Module } from '@nestjs/common';
import { DispatcherGateway } from './dispatcher.gateway';

@Module({
    providers: [DispatcherGateway],
    exports:   [DispatcherGateway],   // ← экспортируем чтобы инжектить в другие сервисы
})
export class GatewayModule {}
