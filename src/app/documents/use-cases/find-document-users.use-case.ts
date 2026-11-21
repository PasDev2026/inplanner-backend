import { Inject, Injectable } from '@nestjs/common';
import { QueryDocumentUserDto } from '../dtos/query-document-user.dto';
import { DocumentUserResponseDto } from '../dtos/response/document-user-response.dto';
import {
  DOCUMENT_USER_REPOSITORY,
  type IDocumentUserRepository,
} from '../repository/document-user-repository.interface';

@Injectable()
export class FindDocumentUsersUseCase {
  constructor(
    @Inject(DOCUMENT_USER_REPOSITORY)
    private readonly userRepo: IDocumentUserRepository,
  ) {}

  async execute(
    query: QueryDocumentUserDto,
  ): Promise<DocumentUserResponseDto[]> {
    const users = await this.userRepo.searchActive(
      query.search,
      query.limit ?? 20,
    );

    return users.map((user) => DocumentUserResponseDto.fromEntity(user));
  }
}
