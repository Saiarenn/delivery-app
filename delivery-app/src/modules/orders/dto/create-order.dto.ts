import {
    IsString,
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsEnum,
    IsDateString,
    ValidateNested,
    Min,
    Max,
    Matches
} from 'class-validator';
import { Type } from 'class-transformer';
import { OrderPriority } from '../entities/order.entity';
import { PointGeoJSON } from '../../../common/types/geometry.type';

class LocationDto {
    @IsNumber()
    @Min(-90)
    @Max(90)
    lat: number;

    @IsNumber()
    @Min(-180)
    @Max(180)
    lng: number;
}

export class CreateOrderDto {
    @IsString()
    @IsNotEmpty()
    customerName: string;

    @IsString()
    @Matches(/^\+?[1-9]\d{1,14}$/, { message: 'Invalid phone number format' })
    customerPhone: string;

    @IsString()
    @IsNotEmpty()
    pickupAddress: string;

    @ValidateNested()
    @Type(() => LocationDto)
    @IsOptional()
    pickupLocation?: PointGeoJSON;

    @IsString()
    @IsNotEmpty()
    deliveryAddress: string;

    @ValidateNested()
    @Type(() => LocationDto)
    deliveryLocation: PointGeoJSON;

    @IsDateString()
    @IsOptional()
    pickupTimeWindowStart?: string;

    @IsDateString()
    @IsOptional()
    pickupTimeWindowEnd?: string;

    @IsDateString()
    @IsOptional()
    deliveryTimeWindowStart?: string;

    @IsDateString()
    @IsOptional()
    deliveryTimeWindowEnd?: string;

    @IsNumber()
    @Min(0)
    weight: number;

    @IsNumber()
    @Min(0)
    volume: number;

    @IsEnum(OrderPriority)
    @IsOptional()
    priority?: OrderPriority;

    @IsString()
    @IsOptional()
    specialInstructions?: string;
}
