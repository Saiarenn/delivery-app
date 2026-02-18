import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { CouriersService } from './couriers.service';
import { Courier } from './entities/courier.entity';

@Controller('api/v1/couriers')
export class CouriersController {
    constructor(private readonly service: CouriersService) {}

    @Get()
    findAll() { return this.service.findAll(); }

    @Get('available')
    findAvailable() { return this.service.findAvailable(); }

    @Get(':id')
    findOne(@Param('id') id: string) { return this.service.findOne(id); }

    @Post()
    create(@Body() dto: Partial<Courier>) { return this.service.create(dto); }

    @Post(':id/location')
    updateLocation(@Param('id') id: string, @Body() dto: { lat: number; lng: number }) {
        return this.service.updateLocation(id, dto);
    }
}
