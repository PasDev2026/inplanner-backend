import { PartialType } from '@nestjs/mapped-types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { PaymentOriginMode } from '../domain/mobility.enums';

export class CreateMobilityCompanyDto {
  @ApiProperty({ example: 'Insalud Hub S.A.C.', maxLength: 150 })
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  nombre: string;

  @ApiPropertyOptional({
    example: '20601234567',
    description: 'RUC de 11 dígitos (opcional)',
  })
  @IsOptional()
  @IsString()
  @Matches(/^(10|15|17|20)\d{9}$/, {
    message: 'El RUC debe tener 11 dígitos y empezar con 10, 15, 17 o 20',
  })
  ruc?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class UpdateMobilityCompanyDto extends PartialType(
  CreateMobilityCompanyDto,
) {}

export class CreateMobilityLocationDto {
  @ApiProperty({ example: 'Hub', maxLength: 150 })
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  nombre: string;

  @ApiPropertyOptional({
    example: 'Av. Manuel Olguín 335, Santiago de Surco (Link Tower)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  direccion?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class UpdateMobilityLocationDto extends PartialType(
  CreateMobilityLocationDto,
) {}

export class CreatePaymentMethodDto {
  @ApiProperty({ example: 'TRANSFERENCIA', maxLength: 30 })
  @IsString()
  @Matches(/^[A-Z0-9_]+$/, {
    message: 'El código solo permite mayúsculas, números y guion bajo',
  })
  @MaxLength(30)
  codigo: string;

  @ApiProperty({ example: 'Transferencia bancaria', maxLength: 100 })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  nombre: string;

  @ApiProperty({
    enum: PaymentOriginMode,
    default: PaymentOriginMode.NO,
  })
  @IsEnum(PaymentOriginMode)
  origen_modo: PaymentOriginMode;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  requiere_sustento?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  orden?: number;
}

export class UpdatePaymentMethodDto extends PartialType(
  CreatePaymentMethodDto,
) {}

export class CreatePaymentSourceDto {
  @ApiProperty({ example: 'BCP', maxLength: 30 })
  @IsString()
  @Matches(/^[A-Z0-9_]+$/, {
    message: 'El código solo permite mayúsculas, números y guion bajo',
  })
  @MaxLength(30)
  codigo: string;

  @ApiProperty({ example: 'Banco BCP', maxLength: 100 })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  nombre: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  orden?: number;
}

export class UpdatePaymentSourceDto extends PartialType(
  CreatePaymentSourceDto,
) {}
