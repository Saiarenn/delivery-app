import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Order, OrderStatus } from '../orders/entities/order.entity';
import { Courier, CourierStatus } from '../couriers/entities/courier.entity';
import { Route, RouteStatus } from './entities/route.entity';
import { planRoutes, PlannedRoute, PlanningResult } from './algorithms/nearest-neighbor';
import { planRoutesByZone } from './algorithms/zone-distributor';

export interface PlanRoutesDto {
    orderIds: string[];       // какие заказы планируем
    courierIds?: string[];    // если не указано — берём всех доступных
    date: string;
    algorithm?: 'nearest_neighbor' | 'zone_based';
    avgSpeedKmh?: number;
}

@Injectable()
export class RoutePlannerService {
    constructor(
        @InjectRepository(Order)
        private readonly orderRepo: Repository<Order>,
        @InjectRepository(Courier)
        private readonly courierRepo: Repository<Courier>,
        @InjectRepository(Route)
        private readonly routeRepo: Repository<Route>,
    ) {}

    async planAndSave(dto: PlanRoutesDto): Promise<PlanningResult> {
        // ── Загружаем заказы из БД
        const orders = await this.orderRepo.find({
            where: {
                id: In(dto.orderIds),
                status: OrderStatus.PENDING,
            },
        });

        if (orders.length === 0) {
            throw new BadRequestException('No pending orders found for given IDs');
        }

        // ── Загружаем курьеров
        const courierWhere = dto.courierIds
            ? { id: In(dto.courierIds), status: CourierStatus.AVAILABLE }
            : { status: CourierStatus.AVAILABLE, isAvailable: true };

        const couriers = await this.courierRepo.find({ where: courierWhere });

        if (couriers.length === 0) {
            throw new BadRequestException('No available couriers found');
        }

        // ── Маппинг в алгоритмические типы
        const orderNodes = orders.map((o) => ({
            orderId: o.id,
            location: o.deliveryLocation,
            weight: Number(o.weight),
            volume: Number(o.volume),
            priority: o.priority as any,
            deliveryTimeWindowEnd: o.deliveryTimeWindowEnd ?? undefined,
        }));

        const courierNodes = couriers.map((c) => ({
            courierId: c.id,
            name: c.name,
            currentLocation: c.currentLocation ?? { lat: 51.1694, lng: 71.4491 },
            maxWeight: Number(c.maxCapacityWeight),
            maxVolume: Number(c.maxCapacityVolume),
        }));

        // ── Запускаем выбранный алгоритм
        const result =
            dto.algorithm === 'zone_based'
                ? planRoutesByZone(orderNodes, courierNodes, {
                    avgSpeedKmh: dto.avgSpeedKmh,
                })
                : planRoutes(orderNodes, courierNodes, {
                    avgSpeedKmh: dto.avgSpeedKmh,
                });

        // ── Сохраняем маршруты в БД и обновляем статусы заказов
        await this.persistRoutes(result, dto.date);

        return result;
    }

    private async persistRoutes(
        result: PlanningResult,
        date: string
    ): Promise<void> {
        for (const planned of result.routes) {
            // Создаём Route
            const route = this.routeRepo.create({
                name: `Route ${planned.courierName} ${date}`,
                courierId: planned.courierId,
                routeDate: new Date(date),
                status: RouteStatus.PLANNED,
                totalDistanceKm: planned.totalDistanceKm,
                totalDurationMinutes: planned.totalDurationMinutes,
                totalOrders: planned.stops.length,
                optimizationMetadata: {
                    utilizationWeight: planned.utilizationWeight,
                    utilizationVolume: planned.utilizationVolume,
                    algorithm: 'nearest_neighbor',
                },
            });

            const savedRoute = await this.routeRepo.save(route);

            // Обновляем заказы: привязываем к маршруту и курьеру
            const orderIds = planned.stops.map((s) => s.orderId);
            await this.orderRepo.update(
                { id: In(orderIds) },
                {
                    routeId: savedRoute.id,
                    assignedCourierId: planned.courierId,
                    status: OrderStatus.ASSIGNED,
                }
            );
        }
    }
}
