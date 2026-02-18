import { IsUUID, IsOptional } from 'class-validator';

export class AssignCourierDto {
    @IsUUID()
    courierId: string;

    @IsUUID()
    @IsOptional()
    routeId?: string;
}
