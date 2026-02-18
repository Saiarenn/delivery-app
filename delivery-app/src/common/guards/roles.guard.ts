import {
    Injectable, CanActivate, ExecutionContext,
    ForbiddenException
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY, UserRole } from '../decorators/roles.decorator';

/**
 * RBAC Guard: проверяет роль пользователя [web:87]
 *
 * Матрица доступа:
 * ┌─────────────────────────────┬────────┬────────────┬─────────┐
 * │ Действие                    │ Admin  │ Dispatcher │ Courier │
 * ├─────────────────────────────┼────────┼────────────┼─────────┤
 * │ Создать заказ               │  ✅    │     ✅     │   ❌    │
 * │ Список всех заказов         │  ✅    │     ✅     │   ❌    │
 * │ Свои заказы (курьер)        │  ✅    │     ✅     │   ✅    │
 * │ Назначить курьера           │  ✅    │     ✅     │   ❌    │
 * │ Изменить статус заказа      │  ✅    │     ✅     │   ✅*   │
 * │ Просмотр маршрутов          │  ✅    │     ✅     │   ✅*   │
 * │ Создать маршрут             │  ✅    │     ✅     │   ❌    │
 * │ Просмотр AuditLog           │  ✅    │     ✅     │   ❌    │
 * │ Управление пользователями   │  ✅    │     ❌     │   ❌    │
 * └─────────────────────────────┴────────┴────────────┴─────────┘
 * * только своих
 */
@Injectable()
export class RolesGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);

        // Если роли не указаны — пропускаем (только JWT проверка)
        if (!requiredRoles || requiredRoles.length === 0) return true;

        const { user } = context.switchToHttp().getRequest();
        if (!user) throw new ForbiddenException('User not authenticated');

        const hasRole = requiredRoles.some(role => user.role === role);

        if (!hasRole) {
            throw new ForbiddenException(
                `Access denied. Required roles: [${requiredRoles.join(', ')}]. ` +
                `Your role: ${user.role}`
            );
        }

        return true;
    }
}
