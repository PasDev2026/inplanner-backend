import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { MobilityRole } from '../domain/mobility.enums';

export class AssignMobilityUserDto {
  @ApiPropertyOptional({
    description: 'UUID del jefe directo. Enviar null para desasignar.',
    nullable: true,
  })
  @IsOptional()
  @IsUUID()
  jefe_id?: string | null;

  @ApiPropertyOptional({
    description:
      'UUID de la empresa del colaborador. Enviar null para desasignar.',
    nullable: true,
  })
  @IsOptional()
  @IsUUID()
  company_id?: string | null;

  @ApiPropertyOptional({
    enum: MobilityRole,
    isArray: true,
    description: 'Roles locales de movilidad',
  })
  @IsOptional()
  @IsArray()
  @IsEnum(MobilityRole, { each: true })
  roles?: MobilityRole[];
}

export class QueryMobilityUserDto {
  @ApiPropertyOptional({ default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 20, maximum: 100 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(150)
  search?: string;
}
