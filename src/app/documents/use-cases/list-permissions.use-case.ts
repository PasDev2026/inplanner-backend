import { Inject, Injectable } from '@nestjs/common';
import { QueryPermissionDto } from '../dtos/query-permission.dto';
import { PermissionResponseDto } from '../dtos/response/permission-response.dto';
import type { PaginatedResult } from '../../../common/interfaces/pagination.interface';
import {
  DOCUMENT_PERMISSION_REPOSITORY,
  type IDocumentPermissionRepository,
} from '../repository/document-permission-repository.interface';

@Injectable()
export class ListPermissionsUseCase {
  constructor(
    @Inject(DOCUMENT_PERMISSION_REPOSITORY)
    private readonly permissionRepo: IDocumentPermissionRepository,
  ) {}

  async execute(
    query: QueryPermissionDto,
  ): Promise<PaginatedResult<PermissionResponseDto>> {
    const result = await this.permissionRepo.findEffectiveWithPagination(query);

    return {
      data: result.data.map((record) =>
        PermissionResponseDto.fromEffective(record),
      ),
      meta: result.meta,
    };
  }
}
