import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { RequestWithDocumentAccess } from '../interfaces/document-access-request.interface';
import {
  DOCUMENT_ACCESS_RESOLVER,
  type IDocumentAccessResolver,
} from '../interfaces/document-access-resolver.interface';
import {
  DOCUMENT_ACCESS_KEY,
  type RequiredDocumentAccess,
} from '../decorators/require-document-access.decorator';

@Injectable()
export class DocumentAccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(DOCUMENT_ACCESS_RESOLVER)
    private readonly accessResolver: IDocumentAccessResolver,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<RequestWithDocumentAccess>();
    const user = request.user;

    if (user?.tipo !== 'TRABAJADOR') {
      throw new ForbiddenException('Acceso exclusivo para personal autorizado');
    }

    const access = await this.accessResolver.resolve(user);
    request.documentAccess = access;

    const required = this.reflector.getAllAndOverride<RequiredDocumentAccess>(
      DOCUMENT_ACCESS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!required) {
      return true;
    }

    if (required === 'VIEW' && !access.canView) {
      throw new ForbiddenException('No tienes acceso al módulo de documentos');
    }

    if (required === 'EDIT' && !access.canEdit) {
      throw new ForbiddenException('No tienes permisos para editar documentos');
    }

    return true;
  }
}
