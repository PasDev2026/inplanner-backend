import { DocumentFolderEntity } from '../../entities/document-folder.entity';
import {
  FolderResponseDto,
  FolderResponseOptions,
} from './folder-response.dto';

export type FolderTreeResponseOptions = FolderResponseOptions;

export class FolderTreeResponseDto extends FolderResponseDto {
  children: FolderTreeResponseDto[] = [];

  static fromEntity(
    entity: DocumentFolderEntity,
    options: FolderTreeResponseOptions,
  ): FolderTreeResponseDto {
    return Object.assign(
      new FolderTreeResponseDto(),
      FolderResponseDto.fromEntity(entity, options),
    );
  }
}
