import { DataSource } from 'typeorm';
import { config } from 'dotenv';
import { Order } from '@modules/orders/entities/order.entity';
import { Courier } from '@modules/couriers/entities/courier.entity';
import { Route } from '../modules/routes/entities/route.entity';
import { DeliveryStatus } from '../modules/orders/entities/delivery-status.entity';

config(); // загружаем .env

export const AppDataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || '0000',
    database: process.env.DB_NAME || 'delivery_app',
    entities: [Order, Courier, Route, DeliveryStatus],
    migrations: ['src/migrations/*.ts'],
    synchronize: false, // НИКОГДА не включай true в production
    logging: process.env.NODE_ENV === 'development',
});
