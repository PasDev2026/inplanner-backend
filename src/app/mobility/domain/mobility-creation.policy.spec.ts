import { getMobilityCreationBlockReason } from './mobility-creation.policy';

const ACTIVE_USER = {
  estado: true,
  company_id: 'company-1',
  company: { activo: true },
  jefe_id: 'jefe-1',
  jefe: { estado: true },
};

describe('getMobilityCreationBlockReason', () => {
  it('permite crear cuando el usuario, la empresa y la jefatura están activos', () => {
    expect(getMobilityCreationBlockReason(ACTIVE_USER)).toBeNull();
  });

  it('permite al superadmin crear sin jefatura si tiene empresa activa', () => {
    expect(
      getMobilityCreationBlockReason(
        { ...ACTIVE_USER, jefe_id: null, jefe: null },
        { isSuperAdmin: true },
      ),
    ).toBeNull();
  });

  it('mantiene la empresa obligatoria para el superadmin', () => {
    expect(
      getMobilityCreationBlockReason(
        { ...ACTIVE_USER, company_id: null, company: null },
        { isSuperAdmin: true },
      ),
    ).toContain('empresa');
  });

  it('permite al superadmin aunque su jefatura esté inactiva', () => {
    expect(
      getMobilityCreationBlockReason(
        { ...ACTIVE_USER, jefe: { estado: false } },
        { isSuperAdmin: true },
      ),
    ).toBeNull();
  });

  it('bloquea usuarios desactivados', () => {
    expect(
      getMobilityCreationBlockReason({ ...ACTIVE_USER, estado: false }),
    ).toContain('desactivado');
  });

  it('bloquea usuarios sin empresa', () => {
    expect(
      getMobilityCreationBlockReason({
        ...ACTIVE_USER,
        company_id: null,
        company: null,
      }),
    ).toContain('empresa');
  });

  it('bloquea empresas inactivas', () => {
    expect(
      getMobilityCreationBlockReason({
        ...ACTIVE_USER,
        company: { activo: false },
      }),
    ).toContain('inactiva');
  });

  it('bloquea usuarios sin jefatura', () => {
    expect(
      getMobilityCreationBlockReason({
        ...ACTIVE_USER,
        jefe_id: null,
        jefe: null,
      }),
    ).toContain('jefatura');
  });

  it('bloquea jefaturas inactivas', () => {
    expect(
      getMobilityCreationBlockReason({
        ...ACTIVE_USER,
        jefe: { estado: false },
      }),
    ).toContain('jefatura');
  });
});
