import { Transform } from 'class-transformer';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateDocumentDto {
  @ApiProperty({
    example: 'Manual de Operaciones v2.docx',
    required: false,
    description: 'Nuevo nombre visible del documento',
  })
  @IsOptional()
  @Transform(({ value }): unknown =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(255)
  fileName?: string;

  @ApiProperty({
    example: '00000000-0000-0000-0000-000000000000',
    required: false,
    description: 'UUID de la carpeta destino',
  })
  @IsOptional()
  @IsUUID()
  folderId?: string;
}
