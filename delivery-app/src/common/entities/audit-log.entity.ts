import {
    Entity, Column, PrimaryGeneratedColumn,
    CreateDateColumn, Index
} from 'typeorm';

export enum AuditAction {
    // Orders
    ORDER_CREATE         = 'ORDER_CREATE',
    ORDER_STATUS_CHANGE  = 'ORDER_STATUS_CHANGE',
    ORDER_ASSIGN_COURIER = 'ORDER_ASSIGN_COURIER',
    ORDER_CANCEL         = 'ORDER_CANCEL',
    // Couriers
    COURIER_CREATE       = 'COURIER_CREATE',
    COURIER_UPDATE       = 'COURIER_UPDATE',
    // Routes
    ROUTE_CREATE         = 'ROUTE_CREATE',
    ROUTE_RECALCULATE    = 'ROUTE_RECALCULATE',
    // Auth
    AUTH_LOGIN           = 'AUTH_LOGIN',
    AUTH_LOGOUT          = 'AUTH_LOGOUT',
    AUTH_FAILED          = 'AUTH_FAILED',
    // AI Agent
    AI_REASSIGN_APPLY    = 'AI_REASSIGN_APPLY',
}

export enum AuditEntityType {
    ORDER   = 'order',
    COURIER = 'courier',
    ROUTE   = 'route',
    USER    = 'user',
}

@Entity('audit_logs')
@Index(['entityType', 'entityId'])
@Index(['userId', 'createdAt'])
@Index(['action', 'createdAt'])
export class AuditLog {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 100 })
    action: AuditAction;

    @Column({ name: 'entity_type', type: 'varchar', length: 50 })
    entityType: AuditEntityType;

    @Column({ name: 'entity_id', type: 'varchar', length: 100 })
    entityId: string;

    // Кто совершил действие
    @Column({ name: 'user_id', type: 'varchar', length: 100, nullable: true })
    userId: string;

    @Column({ name: 'user_email', type: 'varchar', length: 255, nullable: true })
    userEmail: string;

    @Column({ name: 'user_role', type: 'varchar', length: 50, nullable: true })
    userRole: string;

    // Что изменилось
    @Column({ name: 'old_values', type: 'jsonb', nullable: true })
    oldValues: Record<string, any>;

    @Column({ name: 'new_values', type: 'jsonb', nullable: true })
    newValues: Record<string, any>;

    // Откуда
    @Column({ name: 'ip_address', type: 'varchar', length: 50, nullable: true })
    ipAddress: string;

    @Column({ name: 'user_agent', type: 'text', nullable: true })
    userAgent: string;

    @Column({ name: 'request_id', type: 'varchar', length: 100, nullable: true })
    requestId: string;

    // Результат
    @Column({ name: 'success', type: 'boolean', default: true })
    success: boolean;

    @Column({ name: 'error_message', type: 'text', nullable: true })
    errorMessage: string;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;
}
