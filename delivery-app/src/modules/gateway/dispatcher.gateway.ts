import {
    WebSocketGateway, WebSocketServer,
    OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit,
    SubscribeMessage, MessageBody
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
    cors: {
        origin: ['http://localhost:5173', 'http://localhost:3000'],
        credentials: false,
    },
})
export class DispatcherGateway
    implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
    @WebSocketServer()
    server: Server;

    private readonly logger = new Logger(DispatcherGateway.name);

    afterInit() {
        this.logger.log('✅ WebSocket Gateway initialized');
    }

    handleConnection(client: Socket) {
        this.logger.log(`Client connected: ${client.id}`);
        client.emit('connected', { message: 'WS connected', timestamp: new Date() });
    }

    handleDisconnect(client: Socket) {
        this.logger.log(`Client disconnected: ${client.id}`);
    }

    @SubscribeMessage('courier:location_update')
    handleLocationUpdate(@MessageBody() data: any) {
        this.server.emit('courier:location_update', data);
    }

    emitOrderStatusChanged(orderId: string, status: string) {
        this.server.emit('order:status_changed', { orderId, status, timestamp: new Date() });
    }

    emitDelayAlert(orderId: string, courierId: string, delayMinutes: number) {
        this.server.emit('alert:delay_detected', { orderId, courierId, delayMinutes, timestamp: new Date() });
    }

    emitRecommendation(orderId: string, explanation: string) {
        this.server.emit('recommendation:new', { orderId, explanation, timestamp: new Date() });
    }
}
