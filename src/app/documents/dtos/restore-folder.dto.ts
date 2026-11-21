import { Transform } from 'class-transformer';
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

const FOLDER_NAME_PATTERN = /^[^/\\]+$/;
const FOLDER_NAME_NO_DOTS = /^(?!.*\.\.).*$/;

export class RestoreFolderDto {
  @ApiProperty({
    example: 'Manuales restaurados',
    required: false,
    description: 'Nombre nuevo si hay conflicto al restaurar',
  })
  @IsOptional()
  @Transform(({ value }): unknown =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(150)
  @Matches(FOLDER_NAME_PATTERN, {
    message: 'El nombre no puede contener / ni \\',
  })
  @Matches(FOLDER_NAME_NO_DOTS, {
    message: 'El nombre no puede contener ..',
  })
  name?: string;
}
