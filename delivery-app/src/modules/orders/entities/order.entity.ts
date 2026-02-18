import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export enum OrderStatus {
    PENDING    = 'pending',
    ASSIGNED   = 'assigned',
    PICKED_UP  = 'picked_up',
    IN_TRANSIT = 'in_transit',
    DELIVERED  = 'delivered',
    CANCELLED  = 'cancelled',
}

export enum OrderPriority {
    URGENT   = 'urgent',
    HIGH     = 'high',
    STANDARD = 'standard',
    LOW      = 'low',
}

@Entity('orders')
export class Order {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'customer_name' })
    customerName: string;

    @Column()
    address: string;

    @Column({ type: 'float', default: 0 })
    lat: number;

    @Column({ type: 'float', default: 0 })
    lng: number;

    // Алиас для совместимости с route-planner
    get deliveryLocation() { return { lat: this.lat, lng: this.lng }; }

    @Column({ type: 'enum', enum: OrderStatus, default: OrderStatus.PENDING })
    status: OrderStatus;

    @Column({ type: 'enum', enum: OrderPriority, default: OrderPriority.STANDARD })
    priority: OrderPriority;

    @Column({ name: 'assigned_courier_id', nullable: true })
    assignedCourierId: string;

    @Column({ name: 'route_id', nullable: true })
    routeId: string;

    @Column({ type: 'float', default: 1 })
    weight: number;

    @Column({ type: 'float', default: 0 })
    volume: number;

    @Column({ name: 'delivery_time_window_end', type: 'timestamp', nullable: true })
    deliveryTimeWindowEnd: Date;

    @Column({ type: 'timestamp', nullable: true })
    eta: Date;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
