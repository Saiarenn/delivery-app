import { Controller, Post, Get, Body } from '@nestjs/common';
import { AuthService } from './auth.service';

// Простой декоратор Public (без отдельного файла)
import { SetMetadata } from '@nestjs/common';
export const Public = () => SetMetadata('isPublic', true);

@Controller('api/v1/auth')
export class AuthController {
    constructor(private readonly service: AuthService) {}

    @Public()           // ← не требует токена
    @Post('login')
    login(@Body() dto: { email: string; password: string }) {
        return this.service.login(dto);
    }

    @Public()           // ← не требует токена
    @Post('register')
    register(@Body() dto: { email: string; password: string; role?: string; fullName?: string }) {
        return this.service.register(dto);
    }

    @Public()           // ← не требует токена
    @Get('seed')
    seed() { return this.service.seedDemoUsers(); }

    @Public()
    @Get('seed/all')
    async seedAll() {
        return this.service.seedAll();
    }
}
