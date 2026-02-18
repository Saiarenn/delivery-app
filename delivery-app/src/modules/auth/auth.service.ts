import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import * as jwt from 'jsonwebtoken';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
    constructor(
        @InjectRepository(User)
        private readonly repo: Repository<User>,
    ) {}

    async register(dto: { email: string; password: string; role?: string; fullName?: string }) {
        const exists = await this.repo.findOne({ where: { email: dto.email } });
        if (exists) throw new ConflictException('Email already exists');

        const hash = await bcrypt.hash(dto.password, 10);
        const user = this.repo.create({ ...dto, password: hash });
        const saved = await this.repo.save(user);
        return this.buildTokenResponse(saved);
    }

    async login(dto: { email: string; password: string }) {
        const user = await this.repo.findOne({ where: { email: dto.email } });
        if (!user) throw new UnauthorizedException('Invalid credentials');

        const valid = await bcrypt.compare(dto.password, user.password);
        if (!valid) throw new UnauthorizedException('Invalid credentials');

        return this.buildTokenResponse(user);
    }

    async seedDemoUsers() {
        const demos = [
            { email: 'dispatcher@demo.com', password: 'demo123', role: 'dispatcher', fullName: 'Диспетчер' },
            { email: 'courier@demo.com',    password: 'demo123', role: 'courier',    fullName: 'Курьер' },
            { email: 'admin@demo.com',      password: 'demo123', role: 'admin',      fullName: 'Админ' },
        ];

        for (const u of demos) {
            const exists = await this.repo.findOne({ where: { email: u.email } });
            if (!exists) {
                const hash = await bcrypt.hash(u.password, 10);
                await this.repo.save(this.repo.create({ ...u, password: hash }));
            }
        }
        return { message: 'Demo users ready' };
    }

    private buildTokenResponse(user: User) {
        const payload = { sub: user.id, email: user.email, role: user.role };
        const token = jwt.sign(payload, process.env.JWT_SECRET || 'dev_secret', { expiresIn: '8h' });
        return {
            access_token: token,
            user: { id: user.id, email: user.email, role: user.role, fullName: user.fullName },
        };
    }

    async seedAll() {
        await this.seedDemoUsers();
        await this.seedCouriers();
        await this.seedOrders();
        return { message: '✅ Demo data created' };
    }

    private async seedCouriers() {
        const { DataSource } = require('typeorm');
        // Инжектим через конструктор лучше — но для seed сойдёт прямой импорт entity
        const courierRepo = this.repo.manager.getRepository('Courier');

        const couriers = [
            { name: 'Алексей Дронов',  phone: '+77011112233', status: 'busy',      lat: 51.169,  lng: 71.449, maxWeight: 20, maxVolume: 100, avgRating: 4.2, completedToday: 5,  isAvailable: false },
            { name: 'Дмитрий Ким',     phone: '+77012223344', status: 'available', lat: 51.175,  lng: 71.455, maxWeight: 25, maxVolume: 120, avgRating: 4.8, completedToday: 8,  isAvailable: true  },
            { name: 'Сергей Панов',    phone: '+77013334455', status: 'available', lat: 51.185,  lng: 71.465, maxWeight: 15, maxVolume: 80,  avgRating: 4.5, completedToday: 12, isAvailable: true  },
            { name: 'Марат Сейткали',  phone: '+77014445566', status: 'on_break',  lat: 51.155,  lng: 71.480, maxWeight: 20, maxVolume: 100, avgRating: 3.9, completedToday: 3,  isAvailable: false },
            { name: 'Нурлан Бекенов',  phone: '+77015556677', status: 'available', lat: 51.190,  lng: 71.440, maxWeight: 30, maxVolume: 150, avgRating: 4.7, completedToday: 10, isAvailable: true  },
        ];

        for (const c of couriers) {
            const exists = await courierRepo.findOne({ where: { phone: c.phone } });
            if (!exists) await courierRepo.save(courierRepo.create(c));
        }
    }

    private async seedOrders() {
        const orderRepo = this.repo.manager.getRepository('Order');
        const now = new Date();
        const past   = (m: number) => new Date(now.getTime() - m * 60_000);
        const future = (m: number) => new Date(now.getTime() + m * 60_000);

        const orders = [
            // Задержанные (isAtRisk)
            {
                customerName: 'Иван Петров',
                address: 'пр. Кабанбай Батыра 15',
                lat: 51.178, lng: 71.458,
                status: 'in_transit', priority: 'high',
                assignedCourierId: null,
                weight: 5, volume: 20,
                eta: past(22),
            },
            {
                customerName: 'Мария Козлова',
                address: 'ул. Достык 14',
                lat: 51.171, lng: 71.471,
                status: 'in_transit', priority: 'standard',
                assignedCourierId: null,
                weight: 2, volume: 10,
                eta: past(8),
            },
            // В пути нормально
            {
                customerName: 'Анна Сидорова',
                address: 'ул. Сарайшык 5',
                lat: 51.163, lng: 71.452,
                status: 'in_transit', priority: 'standard',
                assignedCourierId: null,
                weight: 3, volume: 15,
                eta: future(12),
            },
            {
                customerName: 'Олег Нурманов',
                address: 'пр. Республики 32',
                lat: 51.182, lng: 71.443,
                status: 'assigned', priority: 'urgent',
                assignedCourierId: null,
                weight: 8, volume: 40,
                eta: future(35),
            },
            // Ожидают
            {
                customerName: 'Нурлан Ахметов',
                address: 'ул. Иманова 10',
                lat: 51.190, lng: 71.460,
                status: 'pending', priority: 'low',
                assignedCourierId: null,
                weight: 1, volume: 5,
                eta: future(60),
            },
            {
                customerName: 'Айгерим Жаксыбекова',
                address: 'ул. Бейбитшилик 33',
                lat: 51.160, lng: 71.435,
                status: 'pending', priority: 'high',
                assignedCourierId: null,
                weight: 6, volume: 30,
                eta: future(45),
            },
            {
                customerName: 'Руслан Темиров',
                address: 'пр. Туран 24',
                lat: 51.195, lng: 71.470,
                status: 'pending', priority: 'standard',
                assignedCourierId: null,
                weight: 4, volume: 20,
                eta: future(50),
            },
            // Доставлен
            {
                customerName: 'Светлана Ли',
                address: 'ул. Желтоксан 7',
                lat: 51.168, lng: 71.444,
                status: 'delivered', priority: 'standard',
                assignedCourierId: null,
                weight: 2, volume: 10,
                eta: past(40),
            },
            {
                customerName: 'Даурен Касымов',
                address: 'пр. Назарбаева 18',
                lat: 51.174, lng: 71.463,
                status: 'delivered', priority: 'high',
                assignedCourierId: null,
                weight: 7, volume: 35,
                eta: past(60),
            },
            // Забран
            {
                customerName: 'Камила Юсупова',
                address: 'ул. Кенесары 45',
                lat: 51.186, lng: 71.456,
                status: 'picked_up', priority: 'urgent',
                assignedCourierId: null,
                weight: 10, volume: 50,
                eta: future(20),
            },
        ];

        for (const o of orders) {
            await orderRepo.save(orderRepo.create(o));
        }
    }

}
