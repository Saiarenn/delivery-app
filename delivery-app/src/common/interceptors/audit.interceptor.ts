import {
    Injectable, NestInterceptor, ExecutionContext,
    CallHandler, Logger
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, tap, catchError, throwError } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';
import { AuditLogService } from '../services/audit-log.service';
import { AUDIT_ACTION_KEY, AuditActionMetadata } from '../decorators/audit-action.decorator';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
    private readonly logger = new Logger(AuditInterceptor.name);

    constructor(
        private readonly reflector: Reflector,
        private readonly auditLogService: AuditLogService,
    ) {}

    intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
        const auditMeta = this.reflector.get<AuditActionMetadata>(
            AUDIT_ACTION_KEY,
            context.getHandler(),
        );

        // Если @Audit() не указан — пропускаем логирование
        if (!auditMeta) return next.handle();

        const request  = context.switchToHttp().getRequest();
        const { user, params, body, headers } = request;
        const requestId = uuidv4();
        const ipAddress = this.getIpAddress(request);

        // Сохраняем старые значения ДО изменения (из body)
        const oldValues = body?.oldValues ?? null;

        return next.handle().pipe(
            // Успешный ответ
            tap(async (responseBody) => {
                const entityId = auditMeta.getEntityId
                    ? auditMeta.getEntityId(params, body)
                    : (params?.id ?? responseBody?.id ?? 'unknown');

                await this.auditLogService.log({
                    action:      auditMeta.action,
                    entityType:  auditMeta.entityType,
                    entityId,
                    userId:      user?.sub,
                    userEmail:   user?.email,
                    userRole:    user?.role,
                    oldValues,
                    newValues:   this.sanitize(body),
                    ipAddress,
                    userAgent:   headers['user-agent'],
                    requestId,
                    success:     true,
                });
            }),

            // Ошибка
            catchError(async (error) => {
                await this.auditLogService.log({
                    action:       auditMeta.action,
                    entityType:   auditMeta.entityType,
                    entityId:     params?.id ?? 'unknown',
                    userId:       user?.sub,
                    userEmail:    user?.email,
                    userRole:     user?.role,
                    newValues:    this.sanitize(body),
                    ipAddress,
                    userAgent:    headers['user-agent'],
                    requestId,
                    success:      false,
                    errorMessage: error.message,
                });
                return throwError(() => error);
            }),
        );
    }

    private getIpAddress(request: any): string {
        return (
            request.headers['x-forwarded-for']?.split(',')[0] ||
            request.connection?.remoteAddress ||
            request.ip ||
            'unknown'
        );
    }

    /**
     * Убираем пароли и токены из логов
     */
    private sanitize(data: any): Record<string, any> | null {
        if (!data) return null;
        const sensitive = ['password', 'token', 'secret', 'cardNumber', 'cvv'];
        return Object.fromEntries(
            Object.entries(data).map(([k, v]) =>
                sensitive.some(s => k.toLowerCase().includes(s))
                    ? [k, '***REDACTED***']
                    : [k, v]
            )
        );
    }
}
