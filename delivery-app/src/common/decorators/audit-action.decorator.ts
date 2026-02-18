import { SetMetadata } from '@nestjs/common';
import { AuditAction, AuditEntityType } from '../entities/audit-log.entity';

export const AUDIT_ACTION_KEY = 'auditAction';

export interface AuditActionMetadata {
    action: AuditAction;
    entityType: AuditEntityType;
    // Функция для извлечения entityId из параметров запроса
    getEntityId?: (params: any, body: any) => string;
}

/**
 * Декоратор для маркировки метода контроллера как аудируемого
 * Пример: @AuditAction({ action: AuditAction.ORDER_CREATE, entityType: AuditEntityType.ORDER })
 */
export const Audit = (metadata: AuditActionMetadata) =>
    SetMetadata(AUDIT_ACTION_KEY, metadata);
