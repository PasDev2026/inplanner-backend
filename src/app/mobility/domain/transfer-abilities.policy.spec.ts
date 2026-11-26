import { TransferStatus } from './mobility.enums';
import { buildTransferAbilities } from './transfer-abilities.policy';

const BASE_REQUEST = {
  requester_id: 'user-1',
  supervisor_id: 'jefe-1',
};

const REQUESTER = {
  userId: 'user-1',
  superAdmin: false,
  finance: false,
};

const SUPERVISOR = {
  userId: 'jefe-1',
  superAdmin: false,
  finance: false,
};

const FINANCE = {
  userId: 'finanzas-1',
  superAdmin: false,
  finance: true,
};

describe('buildTransferAbilities', () => {
  it('permite aprobar a la jefatura asignada en la etapa de jefatura', () => {
    const abilities = buildTransferAbilities(
      {
        ...BASE_REQUEST,
        status: TransferStatus.PENDIENTE_JEFATURA,
      },
      SUPERVISOR,
    );

    expect(abilities.can_approve).toBe(true);
    expect(abilities.can_sustain).toBe(false);
    expect(abilities.can_pay).toBe(false);
  });

  it('no permite aprobar a otro usuario en la etapa de jefatura', () => {
    const abilities = buildTransferAbilities(
      {
        ...BASE_REQUEST,
        status: TransferStatus.PENDIENTE_JEFATURA,
      },
      REQUESTER,
    );

    expect(abilities.can_approve).toBe(false);
  });

  it('permite aprobar a Finanzas en la etapa de Finanzas', () => {
    const abilities = buildTransferAbilities(
      {
        ...BASE_REQUEST,
        status: TransferStatus.PENDIENTE_FINANZAS,
      },
      FINANCE,
    );

    expect(abilities.can_approve).toBe(true);
  });

  it('permite sustentar solo al solicitante cuando la solicitud está OK', () => {
    expect(
      buildTransferAbilities(
        { ...BASE_REQUEST, status: TransferStatus.OK },
        REQUESTER,
      ).can_sustain,
    ).toBe(true);

    expect(
      buildTransferAbilities(
        { ...BASE_REQUEST, status: TransferStatus.OK },
        SUPERVISOR,
      ).can_sustain,
    ).toBe(false);
  });

  it('permite pagar solo a Finanzas cuando está sustentado', () => {
    expect(
      buildTransferAbilities(
        { ...BASE_REQUEST, status: TransferStatus.SUSTENTADO },
        FINANCE,
      ).can_pay,
    ).toBe(true);

    expect(
      buildTransferAbilities(
        { ...BASE_REQUEST, status: TransferStatus.SUSTENTADO },
        REQUESTER,
      ).can_pay,
    ).toBe(false);
  });
});
