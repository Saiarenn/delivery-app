import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {Order, OrderStatus} from './entities/order.entity';

@Injectable()
export class OrdersService {
    constructor(
        @InjectRepository(Order)
        private readonly repo: Repository<Order>,
    ) {}

    findAll(filters?: any) {
        return this.repo.find({ order: { createdAt: 'DESC' } });
    }

    async findOne(id: string) {
        const order = await this.repo.findOne({ where: { id } });
        if (!order) throw new NotFoundException(`Order ${id} not found`);
        return order;
    }

    create(dto: Partial<Order>) {
        const order = this.repo.create(dto);
        return this.repo.save(order);
    }

    async updateStatus(id: string, dto: { status: string }) {
        await this.repo.update(id, { status: dto.status as OrderStatus });
        return this.findOne(id);
    }

    async assignCourier(id: string, dto: { courierId: string }) {
        await this.repo.update(id, { assignedCourierId: dto.courierId });
        return this.findOne(id);
    }
}
