import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Courier } from './entities/courier.entity';
import { CourierStatus } from './entities/courier.entity';

@Injectable()
export class CouriersService {
    constructor(
        @InjectRepository(Courier)
        private readonly repo: Repository<Courier>,
    ) {}

    findAll() { return this.repo.find(); }

    findAvailable() {
        return this.repo.find({ where: { status: CourierStatus.AVAILABLE } });
    }

    async findOne(id: string) {
        const c = await this.repo.findOne({ where: { id } });
        if (!c) throw new NotFoundException(`Courier ${id} not found`);
        return c;
    }

    create(dto: Partial<Courier>) {
        return this.repo.save(this.repo.create(dto));
    }

    async updateLocation(id: string, dto: { lat: number; lng: number }) {
        await this.repo.update(id, { lat: dto.lat, lng: dto.lng });
        return this.findOne(id);
    }
}
