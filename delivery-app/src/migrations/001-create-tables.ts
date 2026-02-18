import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTables1708242000000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Включаем PostGIS [web:17][web:20]
        await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS postgis;`);

        // Создаем таблицу couriers
        await queryRunner.query(`
      CREATE TABLE couriers (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        phone VARCHAR(50) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'offline',
        max_capacity_weight DECIMAL(10, 2) NOT NULL,
        max_capacity_volume DECIMAL(10, 3) NOT NULL,
        skills JSONB DEFAULT '{}',
        current_location GEOMETRY(Point, 4326),
        last_location_update TIMESTAMP,
        is_available BOOLEAN DEFAULT true,
        shift_start TIME,
        shift_end TIME,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

        // Создаем таблицу routes
        await queryRunner.query(`
      CREATE TABLE routes (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        courier_id UUID NOT NULL REFERENCES couriers(id),
        route_date DATE NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'planned',
        planned_start_time TIMESTAMP,
        planned_end_time TIMESTAMP,
        actual_start_time TIMESTAMP,
        actual_end_time TIMESTAMP,
        total_distance_km DECIMAL(10, 2) DEFAULT 0,
        total_duration_minutes INTEGER DEFAULT 0,
        total_orders INTEGER DEFAULT 0,
        optimization_metadata JSONB,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

        // Создаем таблицу orders
        await queryRunner.query(`
      CREATE TABLE orders (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        customer_name VARCHAR(255) NOT NULL,
        customer_phone VARCHAR(50) NOT NULL,
        pickup_address VARCHAR(500) NOT NULL,
        pickup_location GEOMETRY(Point, 4326),
        delivery_address VARCHAR(500) NOT NULL,
        delivery_location GEOMETRY(Point, 4326) NOT NULL,
        pickup_time_window_start TIMESTAMP,
        pickup_time_window_end TIMESTAMP,
        delivery_time_window_start TIMESTAMP,
        delivery_time_window_end TIMESTAMP,
        weight DECIMAL(10, 2) DEFAULT 0,
        volume DECIMAL(10, 3) DEFAULT 0,
        priority VARCHAR(50) DEFAULT 'standard',
        special_instructions TEXT,
        status VARCHAR(50) NOT NULL DEFAULT 'pending',
        assigned_courier_id UUID REFERENCES couriers(id),
        route_id UUID REFERENCES routes(id),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

        // Создаем таблицу delivery_statuses
        await queryRunner.query(`
      CREATE TABLE delivery_statuses (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        status VARCHAR(50) NOT NULL,
        location GEOMETRY(Point, 4326),
        timestamp TIMESTAMP NOT NULL,
        notes TEXT,
        metadata JSONB,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

        // Создаем индексы [web:12][web:18]
        await queryRunner.query(`CREATE INDEX idx_orders_status_created ON orders(status, created_at);`);
        await queryRunner.query(`CREATE INDEX idx_orders_courier ON orders(assigned_courier_id);`);
        await queryRunner.query(`CREATE INDEX idx_orders_delivery_location ON orders USING GIST(delivery_location);`);
        await queryRunner.query(`CREATE INDEX idx_couriers_location ON couriers USING GIST(current_location);`);
        await queryRunner.query(`CREATE INDEX idx_couriers_status ON couriers(status);`);
        await queryRunner.query(`CREATE INDEX idx_routes_courier_date ON routes(courier_id, route_date);`);
        await queryRunner.query(`CREATE INDEX idx_delivery_statuses_order_time ON delivery_statuses(order_id, timestamp DESC);`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE delivery_statuses;`);
        await queryRunner.query(`DROP TABLE orders;`);
        await queryRunner.query(`DROP TABLE routes;`);
        await queryRunner.query(`DROP TABLE couriers;`);
        await queryRunner.query(`DROP EXTENSION postgis;`);
    }
}
