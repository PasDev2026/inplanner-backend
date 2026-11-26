import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { TransferStatus } from '../domain/mobility.enums';

export const TRANSFER_REQUEST_SCOPES = [
  'mine',
  'approvals',
  'finance',
  'all',
] as const;

export type TransferRequestScope = (typeof TRANSFER_REQUEST_SCOPES)[number];

export class CreateTransferRequestDto {
  @ApiProperty({ description: 'UUID de la empresa que financia el traslado' })
  @IsUUID()
  company_id: string;

  @ApiProperty({ example: '2026-11-25', description: 'Fecha del viaje' })
  @IsDateString()
  travel_date: string;

  @ApiPropertyOptional({ description: 'UUID de la ubicación de origen' })
  @IsOptional()
  @IsUUID()
  origin_location_id?: string;

  @ApiPropertyOptional({
    description: 'Texto libre cuando el origen no está en el catálogo',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  origin_other?: string;

  @ApiPropertyOptional({ description: 'UUID de la ubicación de destino' })
  @IsOptional()
  @IsUUID()
  destination_location_id?: string;

  @ApiPropertyOptional({
    description: 'Texto libre cuando el destino no está en el catálogo',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  destination_other?: string;

  @ApiProperty({ example: 'Reunión con proveedor en Sur' })
  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  reason: string;

  @ApiProperty({ example: 35.5 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  estimated_amount: number;

  @ApiPropertyOptional({ default: 'PEN', enum: ['PEN'] })
  @IsOptional()
  @IsIn(['PEN'])
  currency?: string;
}

export class QueryTransferRequestDto {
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

  @ApiPropertyOptional({ enum: TRANSFER_REQUEST_SCOPES, default: 'mine' })
  @IsOptional()
  @IsIn(TRANSFER_REQUEST_SCOPES)
  scope?: TransferRequestScope;

  @ApiPropertyOptional({ enum: TransferStatus })
  @IsOptional()
  @IsEnum(TransferStatus)
  status?: TransferStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  company_id?: string;

  @ApiPropertyOptional({ example: '2026-11-01' })
  @IsOptional()
  @IsDateString()
  date_from?: string;

  @ApiPropertyOptional({ example: '2026-11-30' })
  @IsOptional()
  @IsDateString()
  date_to?: string;

  @ApiPropertyOptional({
    description: 'Busca por solicitante, empresa o motivo',
  })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  search?: string;
}

export class ApprovalDto {
  @ApiProperty({ enum: ['APROBAR', 'RECHAZAR'] })
  @IsIn(['APROBAR', 'RECHAZAR'])
  action: 'APROBAR' | 'RECHAZAR';

  @ApiPropertyOptional({
    description: 'Obligatorio cuando la acción es RECHAZAR',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comment?: string;
}

export class EvidenceDto {
  @ApiProperty({ example: 42.8, description: 'Monto real del servicio' })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  final_amount: number;
}

export class PaymentDto {
  @ApiProperty({
    example: 'TRANSFERENCIA',
    description: 'Código del catálogo de métodos de pago',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  method: string;

  @ApiPropertyOptional({
    example: 'BCP',
    description: 'Código del catálogo de orígenes, si el método lo permite',
  })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  origin?: string;
}
