import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { VALIDATION } from '../../../common/constants/validation.constants';

export class QueryTrashDto {
  @ApiProperty({
    example: 'folder',
    required: false,
    enum: ['folder', 'document'],
  })
  @IsOptional()
  @IsIn(['folder', 'document'])
  type?: 'folder' | 'document';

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
}
