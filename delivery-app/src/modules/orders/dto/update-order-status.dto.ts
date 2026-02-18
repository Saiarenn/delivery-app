import {IsEnum, IsNumber, IsOptional, IsString, ValidateNested} from 'class-validator';
import { Type } from 'class-transformer';
import { OrderStatus } from '../entities/order.entity';
import { PointGeoJSON } from '../../../common/types/geometry.type';

class LocationDto {
    @IsNumber()
    lat: number;

    @IsNumber()
    lng: number;
}

export class UpdateOrderStatusDto {
    @IsEnum(OrderStatus)
    status: OrderStatus;

    @ValidateNested()
    @Type(() => LocationDto)
    @IsOptional()
    location?: PointGeoJSON;

    @IsString()
    @IsOptional()
    notes?: string;

    @IsOptional()
    metadata?: Record<string, any>;
}
