import { SetMetadata } from '@nestjs/common';

export enum UserRole {
    ADMIN      = 'admin',
    DISPATCHER = 'dispatcher',
    COURIER    = 'courier',
}

export const ROLES_KEY = 'roles';

/**
 * Декоратор для ограничения доступа по роли
 * Пример: @Roles(UserRole.DISPATCHER, UserRole.ADMIN)
 */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
