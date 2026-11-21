import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { VALIDATION } from '../../../common/constants/validation.constants';

export class QueryDocumentDto {
  @ApiProperty({
    example: '00000000-0000-0000-0000-000000000000',
    required: false,
    description: 'UUID de la carpeta',
  })
  @IsOptional()
  @IsUUID()
  folderId?: string;

  @ApiProperty({
    example: 'manual',
    required: false,
    description: 'Búsqueda por nombre',
  })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  q?: string;

  @ApiProperty({ example: 1, required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(VALIDATION.PAGE_NUMBER_MIN)
  page?: number = 1;

  @ApiProperty({ example: 30, required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(VALIDATION.LIMIT_MIN)
  @Max(VALIDATION.LIMIT_MAX)
  limit?: number = 30;

  @ApiProperty({ example: 'date', required: false, enum: ['date', 'name'] })
  @IsOptional()
  @IsIn(['date', 'name'])
  sort?: 'date' | 'name' = 'date';

  @ApiProperty({ example: 'desc', required: false, enum: ['asc', 'desc'] })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  order?: 'asc' | 'desc' = 'desc';
}
