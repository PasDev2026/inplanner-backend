import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { DocumentAccess } from '../interfaces/document-access.interface';
import type { RequestWithDocumentAccess } from '../interfaces/document-access-request.interface';

export const CurrentDocumentAccess = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): DocumentAccess | undefined => {
    const request = ctx.switchToHttp().getRequest<RequestWithDocumentAccess>();
    return request.documentAccess;
  },
);
