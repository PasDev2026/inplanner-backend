import type { JwtPayload } from '../auth/interfaces/auth-types';
import { DocumentAccessService } from './document-access.service';

const worker: JwtPayload = {
  sub: 'user-1',
  persona_id: 'persona-1',
  numero_documento: '12345678',
  nombres: 'María',
  apellido_paterno: 'López',
  sexo: 'F',
  fecha_nacimiento: '1990-01-01',
  tipo: 'TRABAJADOR',
  pais_codigo: 'PE',
  sede_activa: {
    sede_id: 'sede-1',
    sede_nombre: 'Lima',
    sede_slug: 'lima',
    rol_codigo: 'PERSONAL',
  },
  otras_sedes: [],
};

function createService(permission: unknown = null, user: unknown = null) {
  const permissionRepo = {
    findByUserId: jest.fn().mockResolvedValue(permission),
  };
  const userRepo = {
    findByIdWithArea: jest.fn().mockResolvedValue(user),
  };

  return new DocumentAccessService(permissionRepo as never, userRepo as never);
}

describe('DocumentAccessService', () => {
  it('defaults every worker without an explicit permission to VIEWER', async () => {
    const service = createService(null, {
      id_user: worker.sub,
      sede_id: 'sede-1',
      area: null,
    });

    await expect(service.resolve(worker)).resolves.toMatchObject({
      level: 'VIEWER',
      canView: true,
      canEdit: false,
      canManagePermissions: false,
    });
  });

  it('respects an explicit NONE permission', async () => {
    const service = createService({ permission: 'NONE' }, null);

    await expect(service.resolve(worker)).resolves.toMatchObject({
      level: 'NONE',
      canView: false,
      canEdit: false,
    });
  });

  it('always resolves SUPER_ADMINISTRADOR as EDITOR', async () => {
    const superAdmin: JwtPayload = {
      ...worker,
      sede_activa: {
        ...worker.sede_activa,
        rol_codigo: 'SUPER_ADMINISTRADOR',
      },
    };
    const service = createService({ permission: 'NONE' }, null);

    await expect(service.resolve(superAdmin)).resolves.toMatchObject({
      level: 'EDITOR',
      canView: true,
      canEdit: true,
      canManagePermissions: true,
    });
  });
});
