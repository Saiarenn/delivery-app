import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';

import { AuditLogModule }   from './common/audit-log.module';
import { AuditInterceptor } from './common/interceptors/audit.interceptor';
import { JwtAuthGuard }     from './common/guards/jwt-auth.guard';
import { RolesGuard }       from './common/guards/roles.guard';
import { OrdersModule }     from './modules/orders/orders.module';
import { CouriersModule }   from './modules/couriers/couriers.module';
import { RoutesModule }     from './modules/routes/routes.module';
import { AiAgentModule }    from './modules/ai-agent/ai-agent.module';
import {AuthModule} from "@modules/auth/auth.module";
import {GatewayModule} from "@modules/gateway/gateway.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject:  [ConfigService],
      useFactory: (cfg: ConfigService) => ({
        type:        'postgres',
        host:        cfg.get('DB_HOST',     'localhost'),
        port:        cfg.get<number>('DB_PORT', 5432),
        username:    cfg.get('DB_USER',     'postgres'),
        password:    cfg.get('DB_PASSWORD', 'postgres'),
        database:    cfg.get('DB_NAME',     'delivery_app'),
        entities:    [__dirname + '/**/*.entity{.ts,.js}'],
        synchronize: cfg.get('NODE_ENV') !== 'production', // false в проде!
        logging:     false,
      }),
    }),

    AuditLogModule,
    OrdersModule,
    CouriersModule,
    RoutesModule,
    AiAgentModule,
    AuthModule,
    GatewayModule,
  ],
  providers: [
    { provide: APP_GUARD,       useClass: JwtAuthGuard    },
    { provide: APP_GUARD,       useClass: RolesGuard      },
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
  ],
})
export class AppModule {}
