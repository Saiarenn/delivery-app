import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Route } from './entities/route.entity';

@Injectable()
export class RoutesService {
    constructor(
        @InjectRepository(Route)
        private readonly repo: Repository<Route>,
    ) {}

    findAll() { return this.repo.find(); }

    findOne(id: string) { return this.repo.findOne({ where: { id } }); }

    create(dto: Partial<Route>) {
        return this.repo.save(this.repo.create(dto));
    }

    plan(body: { courierId: string; orderIds: string[] }) {
        // Заглушка — подключишь реальный алгоритм позже
        return { message: 'Route planned', ...body };
    }
}
