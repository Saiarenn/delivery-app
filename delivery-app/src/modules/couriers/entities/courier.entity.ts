import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export enum CourierStatus {
    AVAILABLE = 'available',
    BUSY      = 'busy',
    OFFLINE   = 'offline',
    ON_BREAK  = 'on_break',
}

@Entity('couriers')
export class Courier {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    name: string;

    @Column({ unique: true })
    phone: string;

    @Column({ name: 'is_available', default: true })
    isAvailable: boolean;

    @Column({ type: 'enum', enum: CourierStatus, default: CourierStatus.AVAILABLE })
    status: CourierStatus;

    @Column({ type: 'float', nullable: true })
    lat: number;

    @Column({ type: 'float', nullable: true })
    lng: number;

    // Алиас для совместимости с route-planner
    get currentLocation() { return { lat: this.lat ?? 51.1694, lng: this.lng ?? 71.4491 }; }

    @Column({ name: 'max_weight', type: 'float', default: 20 })
    maxWeight: number;

    // Алиас
    get maxCapacityWeight() { return this.maxWeight; }

    @Column({ name: 'max_volume', type: 'float', default: 100 })
    maxVolume: number;

    get maxCapacityVolume() { return this.maxVolume; }

    @Column({ name: 'current_load', type: 'float', default: 0 })
    currentLoad: number;

    @Column({ name: 'avg_rating', type: 'float', default: 5.0 })
    avgRating: number;

    @Column({ name: 'completed_today', default: 0 })
    completedToday: number;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
