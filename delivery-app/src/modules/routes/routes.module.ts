import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RoutesController }      from './routes.controller';
import { RoutesService }         from './routes.service';
import { RoutePlannerService }   from './route-planner.service';
import { Route }    from './entities/route.entity';
import { Order }    from '../orders/entities/order.entity';
import { Courier }  from '../couriers/entities/courier.entity';

@Module({
    imports:     [TypeOrmModule.forFeature([Route, Order, Courier])],
    controllers: [RoutesController],
    providers:   [RoutesService, RoutePlannerService],
    exports:     [RoutesService, RoutePlannerService],
})
export class RoutesModule {}
