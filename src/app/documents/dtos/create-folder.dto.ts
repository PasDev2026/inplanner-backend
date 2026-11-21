import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

const FOLDER_NAME_PATTERN = /^[^/\\]+$/;
const FOLDER_NAME_NO_DOTS = /^(?!.*\.\.).*$/;

export class CreateFolderDto {
  @ApiProperty({
    example: 'Recursos Humanos',
    description: 'Nombre de la carpeta',
  })
  @Transform(({ value }): unknown =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty({ message: 'El nombre de la carpeta es requerido' })
  @MaxLength(150, {
    message: 'El nombre de la carpeta no debe exceder los 150 caracteres',
  })
  @Matches(FOLDER_NAME_PATTERN, {
    message: 'El nombre no puede contener / ni \\',
  })
  @Matches(FOLDER_NAME_NO_DOTS, {
    message: 'El nombre no puede contener ..',
  })
  name: string;

  @ApiProperty({
    example: null,
    required: false,
    description: 'UUID de la carpeta padre. Null para una carpeta raíz.',
  })
  @IsOptional()
  @IsUUID()
  parentId?: string | null;

  @ApiProperty({
    example: 0,
    required: false,
    description:
      '0 Público, 1 Solo área, 2 Solo sede, 3 Mencionados, 4 Privado',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(4)
  privacyLevel?: number;

  @ApiProperty({ example: 1, required: false, description: 'ID del área' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  areaId?: number;

  @ApiProperty({
    example: '00000000-0000-0000-0000-000000000000',
    required: false,
    description: 'UUID de la sede',
  })
  @IsOptional()
  @IsUUID()
  sedeId?: string;

  @ApiProperty({
    example: ['00000000-0000-0000-0000-000000000000'],
    required: false,
    type: [String],
    description: 'Usuarios mencionados para privacidad 3',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsUUID('4', { each: true })
  mentionedUserIds?: string[];
}
