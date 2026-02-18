import {
    Injectable, CanActivate, ExecutionContext,
    ForbiddenException, NotFoundException
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from '../../modules/orders/entities/order.entity';
import { UserRole } from '../decorators/roles.decorator';

/**
 * Курьер может видеть/менять только СВОИ заказы
 * Диспетчер и Admin — любые
 */
@Injectable()
export class CourierResourceGuard implements CanActivate {
    constructor(
        @InjectRepository(Order)
        private readonly orderRepo: Repository<Order>,
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();
        const { user, params } = request;

        // Диспетчер и Admin имеют полный доступ
        if (user.role === UserRole.ADMIN || user.role === UserRole.DISPATCHER) {
            return true;
        }

        // Курьер — проверяем что заказ принадлежит ему
        if (user.role === UserRole.COURIER) {
            const orderId = params.id;
            if (!orderId) return true;

            const order = await this.orderRepo.findOne({ where: { id: orderId } });
            if (!order) throw new NotFoundException('Order not found');

            if (order.assignedCourierId !== user.sub) {
                throw new ForbiddenException(
                    'Courier can only access their own orders'
                );
            }

            return true;
        }

        throw new ForbiddenException('Unknown role');
    }
}
