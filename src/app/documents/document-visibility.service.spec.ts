import { PrivacyLevel } from '../../common/enums/privacy-level.enum';
import type { JwtPayload } from '../auth/interfaces/auth-types';
import type { DocumentAccess } from './document-access.service';
import { DocumentVisibilityService } from './document-visibility.service';

const baseUser: JwtPayload = {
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

const viewerAccess: DocumentAccess = {
  level: 'VIEWER',
  canView: true,
  canEdit: false,
  canCreateRootFolder: false,
  canManagePermissions: false,
  areaId: 1,
  areaName: 'Recursos Humanos',
  activeSedeId: 'sede-1',
};

const editorAccess: DocumentAccess = {
  ...viewerAccess,
  level: 'EDITOR',
  canEdit: true,
  canCreateRootFolder: true,
};

function createService() {
  const folderRepo = {
    find: jest.fn(),
    createQueryBuilder: jest.fn(),
  };
  const memberRepo = {
    exists: jest.fn(),
  };

  const service = new DocumentVisibilityService(
    folderRepo as never,
    memberRepo as never,
  );

  return { service, folderRepo, memberRepo };
}

describe('DocumentVisibilityService', () => {
  it('denies access to NONE users', async () => {
    const { service } = createService();
    const access = { ...viewerAccess, level: 'NONE' as const, canView: false };

    await expect(
      service.canSeePrivacy(
        {
          ownerId: 'other',
          privacyLevel: PrivacyLevel.PUBLICO,
          areaId: null,
          sedeId: null,
        },
        baseUser,
        access,
      ),
    ).resolves.toBe(false);
  });

  it('allows the superadministrator to see any folder', async () => {
    const { service } = createService();
    const superAdmin: JwtPayload = {
      ...baseUser,
      sede_activa: {
        ...baseUser.sede_activa,
        rol_codigo: 'SUPER_ADMINISTRADOR',
      },
    };

    await expect(
      service.canSeePrivacy(
        {
          ownerId: 'other',
          privacyLevel: PrivacyLevel.PRIVADO,
          areaId: null,
          sedeId: null,
        },
        superAdmin,
        viewerAccess,
      ),
    ).resolves.toBe(true);
  });

  it('allows the owner to see a private folder', async () => {
    const { service } = createService();

    await expect(
      service.canSeePrivacy(
        {
          ownerId: baseUser.sub,
          privacyLevel: PrivacyLevel.PRIVADO,
          areaId: null,
          sedeId: null,
        },
        baseUser,
        viewerAccess,
      ),
    ).resolves.toBe(true);
  });

  it('allows a public folder', async () => {
    const { service } = createService();

    await expect(
      service.canSeePrivacy(
        {
          ownerId: 'other',
          privacyLevel: PrivacyLevel.PUBLICO,
          areaId: null,
          sedeId: null,
        },
        baseUser,
        viewerAccess,
      ),
    ).resolves.toBe(true);
  });

  it('allows a folder from the same area', async () => {
    const { service } = createService();

    await expect(
      service.canSeePrivacy(
        {
          ownerId: 'other',
          privacyLevel: PrivacyLevel.SOLO_AREA,
          areaId: 1,
          sedeId: null,
        },
        baseUser,
        viewerAccess,
      ),
    ).resolves.toBe(true);
  });

  it('denies a folder from another area', async () => {
    const { service } = createService();

    await expect(
      service.canSeePrivacy(
        {
          ownerId: 'other',
          privacyLevel: PrivacyLevel.SOLO_AREA,
          areaId: 2,
          sedeId: null,
        },
        baseUser,
        viewerAccess,
      ),
    ).resolves.toBe(false);
  });

  it('allows a folder from the same sede', async () => {
    const { service } = createService();

    await expect(
      service.canSeePrivacy(
        {
          ownerId: 'other',
          privacyLevel: PrivacyLevel.SOLO_SEDE,
          areaId: null,
          sedeId: 'sede-1',
        },
        baseUser,
        viewerAccess,
      ),
    ).resolves.toBe(true);
  });

  it('denies a folder from another sede', async () => {
    const { service } = createService();

    await expect(
      service.canSeePrivacy(
        {
          ownerId: 'other',
          privacyLevel: PrivacyLevel.SOLO_SEDE,
          areaId: null,
          sedeId: 'sede-2',
        },
        baseUser,
        viewerAccess,
      ),
    ).resolves.toBe(false);
  });

  it('allows mentioned users without querying the database', async () => {
    const { service, memberRepo } = createService();

    await expect(
      service.canSeePrivacy(
        {
          ownerId: 'other',
          privacyLevel: PrivacyLevel.SOLO_MENCIONADOS,
          areaId: null,
          sedeId: null,
          mentionedUserIds: [baseUser.sub],
        },
        baseUser,
        viewerAccess,
      ),
    ).resolves.toBe(true);
    expect(memberRepo.exists).not.toHaveBeenCalled();
  });

  it('checks membership for existing mentioned folders', async () => {
    const { service, memberRepo } = createService();
    memberRepo.exists.mockResolvedValue(true);

    await expect(
      service.canSeePrivacy(
        {
          ownerId: 'other',
          privacyLevel: PrivacyLevel.SOLO_MENCIONADOS,
          areaId: null,
          sedeId: null,
          rootId: 'root-1',
        },
        baseUser,
        viewerAccess,
      ),
    ).resolves.toBe(true);
    expect(memberRepo.exists).toHaveBeenCalledWith('root-1', baseUser.sub);
  });

  it('requires EDITOR to edit a folder', async () => {
    const { service } = createService();
    const folder = {
      id_folder: 'folder-1',
      root_folder_id: null,
      owner_id: 'other',
      privacy_level: PrivacyLevel.PUBLICO,
      area_id: null,
      sede_id: null,
    } as never;

    await expect(
      service.canEditFolder(folder, baseUser, viewerAccess),
    ).resolves.toBe(false);
    await expect(
      service.canEditFolder(folder, baseUser, editorAccess),
    ).resolves.toBe(true);
  });
});
