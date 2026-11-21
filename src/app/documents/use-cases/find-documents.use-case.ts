import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { JwtPayload } from '../../auth/interfaces/auth-types';
import type { DocumentAccess } from '../../../common/interfaces/document-access.interface';
import { DocumentVisibilityService } from '../document-visibility.service';
import { QueryDocumentDto } from '../dtos/query-document.dto';
import { toDocumentResponse } from '../mappers/document-response.mapper';
import type { PaginatedResult } from '../../../common/interfaces/pagination.interface';
import { DocumentResponseDto } from '../dtos/response/document-response.dto';
import {
  DOCUMENT_FOLDER_REPOSITORY,
  type IDocumentFolderRepository,
} from '../repository/document-folder-repository.interface';
import {
  DOCUMENT_REPOSITORY,
  type IDocumentRepository,
} from '../repository/document-repository.interface';

@Injectable()
export class FindDocumentsUseCase {
  constructor(
    @Inject(DOCUMENT_REPOSITORY)
    private readonly documentRepo: IDocumentRepository,
    @Inject(DOCUMENT_FOLDER_REPOSITORY)
    private readonly folderRepo: IDocumentFolderRepository,
    private readonly visibility: DocumentVisibilityService,
  ) {}

  async execute(
    query: QueryDocumentDto,
    user: JwtPayload,
    access: DocumentAccess,
  ): Promise<PaginatedResult<DocumentResponseDto>> {
    const visibleFolderIds = await this.visibility.getVisibleFolderIds(
      user,
      access,
    );

    if (visibleFolderIds.length === 0) {
      return this.emptyPage(query.page ?? 1, query.limit ?? 30);
    }

    let folderIds = visibleFolderIds;
    if (query.folderId) {
      if (!visibleFolderIds.includes(query.folderId)) {
        throw new NotFoundException('Carpeta no encontrada');
      }
      folderIds = [query.folderId];
    }

    const result = await this.documentRepo.findWithPagination(query, folderIds);
    const pathMap = await this.folderRepo.findPathMap();

    return {
      data: result.data.map((document) =>
        toDocumentResponse(document, pathMap),
      ),
      meta: result.meta,
    };
  }

  private emptyPage(
    page: number,
    limit: number,
  ): PaginatedResult<DocumentResponseDto> {
    return {
      data: [],
      meta: { page, limit, total: 0, totalPages: 0 },
    };
  }
}
