import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog, AuditAction, AuditEntityType } from '../entities/audit-log.entity';

export interface CreateAuditLogDto {
    action: AuditAction;
    entityType: AuditEntityType;
    entityId: string;
    userId?: string;
    userEmail?: string;
    userRole?: string;
    oldValues?: Record<string, any>;
    newValues?: Record<string, any>;
    ipAddress?: string;
    userAgent?: string;
    requestId?: string;
    success?: boolean;
    errorMessage?: string;
}

@Injectable()
export class AuditLogService {
    private readonly logger = new Logger(AuditLogService.name);

    constructor(
        @InjectRepository(AuditLog)
        private readonly repo: Repository<AuditLog>,
    ) {}

    /**
     * Записать событие в лог.
     * Async fire-and-forget — не блокирует основной запрос [web:86]
     */
    async log(dto: CreateAuditLogDto): Promise<void> {
        try {
            const entry = this.repo.create({
                ...dto,
                success: dto.success ?? true,
            });
            await this.repo.save(entry);

            // Дублируем критические события в консоль (для мониторинга)
            if (this.isCriticalAction(dto.action)) {
                this.logger.warn(
                    `[AUDIT] ${dto.action} | user=${dto.userEmail} | ` +
                    `entity=${dto.entityType}:${dto.entityId} | ip=${dto.ipAddress}`
                );
            }
        } catch (error) {
            // Ошибка логирования НЕ должна ломать основной запрос
            this.logger.error('Failed to write audit log', error);
        }
    }

    /**
     * Поиск логов с фильтрами
     */
    async findAll(filters: {
        entityType?: AuditEntityType;
        entityId?: string;
        userId?: string;
        action?: AuditAction;
        from?: Date;
        to?: Date;
        limit?: number;
        offset?: number;
    }): Promise<{ data: AuditLog[]; total: number }> {
        const qb = this.repo.createQueryBuilder('log');

        if (filters.entityType) qb.andWhere('log.entityType = :entityType', { entityType: filters.entityType });
        if (filters.entityId)   qb.andWhere('log.entityId = :entityId',     { entityId: filters.entityId });
        if (filters.userId)     qb.andWhere('log.userId = :userId',         { userId: filters.userId });
        if (filters.action)     qb.andWhere('log.action = :action',         { action: filters.action });
        if (filters.from)       qb.andWhere('log.createdAt >= :from',       { from: filters.from });
        if (filters.to)         qb.andWhere('log.createdAt <= :to',         { to: filters.to });

        const total = await qb.getCount();
        const data = await qb
            .orderBy('log.createdAt', 'DESC')
            .limit(filters.limit || 50)
            .offset(filters.offset || 0)
            .getMany();

        return { data, total };
    }

    private isCriticalAction(action: AuditAction): boolean {
        return [
            AuditAction.ORDER_CANCEL,
            AuditAction.AI_REASSIGN_APPLY,
            AuditAction.AUTH_FAILED,
            AuditAction.ROUTE_RECALCULATE,
        ].includes(action);
    }
}
