import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { VALIDATION } from '../../../common/constants/validation.constants';

export class QueryPermissionDto {
  @ApiProperty({
    example: 'maria',
    required: false,
    description: 'Nombre, apellido, email o documento',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiProperty({
    example: 'EDITOR',
    required: false,
    enum: ['VIEWER', 'EDITOR', 'NONE'],
  })
  @IsOptional()
  @IsIn(['VIEWER', 'EDITOR', 'NONE'])
  permission?: 'VIEWER' | 'EDITOR' | 'NONE';

  @ApiProperty({ example: 1, required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(VALIDATION.PAGE_NUMBER_MIN)
  page?: number = 1;

  @ApiProperty({ example: 20, required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(VALIDATION.LIMIT_MIN)
  @Max(VALIDATION.LIMIT_MAX)
  limit?: number = 20;
}
