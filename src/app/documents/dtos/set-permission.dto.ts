import { IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import type { DocumentPermissionLevel } from '../entities/document-permission.entity';

export class SetPermissionDto {
  @ApiProperty({
    example: 'EDITOR',
    enum: ['VIEWER', 'EDITOR', 'NONE'],
    description: 'Nivel de permiso global del usuario',
  })
  @IsIn(['VIEWER', 'EDITOR', 'NONE'])
  permission: DocumentPermissionLevel;
}
