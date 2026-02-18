import { Module, Global } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditLog } from './entities/audit-log.entity';
import { AuditLogService } from './services/audit-log.service';

@Global() // ← делаем глобальным, чтобы не импортировать везде
@Module({
    imports:   [TypeOrmModule.forFeature([AuditLog])],
    providers: [AuditLogService],
    exports:   [AuditLogService],  // ← экспортируем сервис
})
export class AuditLogModule {}
