import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class JwtAuthGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        // Проверяем метку @Public()
        const isPublic = this.reflector.getAllAndOverride<boolean>('isPublic', [
            context.getHandler(),
            context.getClass(),
        ]);
        if (isPublic) return true;   // ← пропускаем без токена

        const request = context.switchToHttp().getRequest();
        const token = this.extractToken(request);

        if (!token) throw new UnauthorizedException('Token not provided');

        try {
            const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret') as any;
            request.user = payload;
            return true;
        } catch {
            throw new UnauthorizedException('Invalid or expired token');
        }
    }

    private extractToken(request: any): string | null {
        const auth = request.headers.authorization;
        if (!auth) return null;
        const [type, token] = auth.split(' ');
        return type === 'Bearer' ? token : null;
    }
}
