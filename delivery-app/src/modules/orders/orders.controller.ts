import { Controller, Get, Post, Patch, Body, Param } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { Order } from './entities/order.entity';

@Controller('api/v1/orders')
export class OrdersController {
    constructor(private readonly service: OrdersService) {}

    @Get()
    findAll() { return this.service.findAll(); }

    @Get(':id')
    findOne(@Param('id') id: string) { return this.service.findOne(id); }

    @Post()
    create(@Body() dto: Partial<Order>) { return this.service.create(dto); }

    @Patch(':id/status')
    updateStatus(@Param('id') id: string, @Body() dto: { status: string }) {
        return this.service.updateStatus(id, dto);
    }

    @Post(':id/assign')
    assignCourier(@Param('id') id: string, @Body() dto: { courierId: string }) {
        return this.service.assignCourier(id, dto);
    }
}
