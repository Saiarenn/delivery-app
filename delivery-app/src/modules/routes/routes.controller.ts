import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { RoutesService } from './routes.service';

@Controller('api/v1/routes')
export class RoutesController {
    constructor(private readonly service: RoutesService) {}

    @Get()
    findAll() { return this.service.findAll(); }

    @Get(':id')
    findOne(@Param('id') id: string) { return this.service.findOne(id); }

    @Post('plan')
    plan(@Body() body: { courierId: string; orderIds: string[] }) {
        return this.service.plan(body);
    }
}
