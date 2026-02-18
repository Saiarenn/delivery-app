import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn } from 'typeorm';

export enum RouteStatus {
    PLANNED   = 'planned',
    ACTIVE    = 'active',
    COMPLETED = 'completed',
    CANCELLED = 'cancelled',
}

@Entity('routes')
export class Route {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ nullable: true })
    name: string;

    @Column({ name: 'route_date', type: 'date', nullable: true })
    routeDate: Date;

    @Column({ name: 'courier_id' })
    courierId: string;

    @Column({ type: 'jsonb', default: [] })
    stops: any[];

    @Column({ name: 'total_distance_km', type: 'float', default: 0 })
    totalDistanceKm: number;

    @Column({ name: 'estimated_duration_min', type: 'float', default: 0 })
    estimatedDurationMin: number;

    @Column({ name: 'total_duration_minutes', type: 'float', default: 0 })
    totalDurationMinutes: number;                          // ← добавь

    @Column({ name: 'total_orders', default: 0 })
    totalOrders: number;                                   // ← добавь

    @Column({ name: 'optimization_metadata', type: 'jsonb', nullable: true })
    optimizationMetadata: Record<string, any>;             // ← добавь

    @Column({ type: 'enum', enum: RouteStatus, default: RouteStatus.PLANNED })
    status: RouteStatus;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;
}
