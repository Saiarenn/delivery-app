import { BadRequestException } from '@nestjs/common';
import { OrderStatus } from '../entities/order.entity';

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
    [OrderStatus.PENDING]:    [OrderStatus.ASSIGNED,   OrderStatus.CANCELLED],
    [OrderStatus.ASSIGNED]:   [OrderStatus.PICKED_UP,  OrderStatus.CANCELLED],
    [OrderStatus.PICKED_UP]:  [OrderStatus.IN_TRANSIT, OrderStatus.CANCELLED],
    [OrderStatus.IN_TRANSIT]: [OrderStatus.DELIVERED,  OrderStatus.CANCELLED],
    [OrderStatus.DELIVERED]:  [],
    [OrderStatus.CANCELLED]:  [],
};

export class OrderStateMachine {
    static validate(current: OrderStatus, next: OrderStatus): void {
        const allowed = ALLOWED_TRANSITIONS[current] ?? [];
        if (!allowed.includes(next)) {
            throw new BadRequestException(
                `Transition ${current} → ${next} is not allowed. ` +
                `Allowed: [${allowed.join(', ')}]`
            );
        }
    }

    static getAllowedTransitions(current: OrderStatus): OrderStatus[] {
        return ALLOWED_TRANSITIONS[current] ?? [];
    }
}
