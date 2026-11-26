import { TransferStatus } from './mobility.enums';
import { MobilityStatusPolicy } from './mobility-status.policy';

describe('MobilityStatusPolicy', () => {
  it('marca como cerrados solo PAGADO y RECHAZADO', () => {
    expect(MobilityStatusPolicy.isClosed(TransferStatus.PAGADO)).toBe(true);
    expect(MobilityStatusPolicy.isClosed(TransferStatus.RECHAZADO)).toBe(true);
    expect(MobilityStatusPolicy.isClosed(TransferStatus.OK)).toBe(false);
    expect(
      MobilityStatusPolicy.isClosed(TransferStatus.PENDIENTE_JEFATURA),
    ).toBe(false);
  });

  it('identifica correctamente la etapa de jefatura y de Finanzas', () => {
    expect(
      MobilityStatusPolicy.isSupervisorStage(TransferStatus.PENDIENTE_JEFATURA),
    ).toBe(true);
    expect(
      MobilityStatusPolicy.isSupervisorStage(TransferStatus.PENDIENTE_FINANZAS),
    ).toBe(false);

    expect(
      MobilityStatusPolicy.isFinanceStage(TransferStatus.PENDIENTE_FINANZAS),
    ).toBe(true);
    expect(
      MobilityStatusPolicy.isFinanceStage(TransferStatus.PENDIENTE_JEFATURA),
    ).toBe(false);
  });

  it('solo permite sustentar en OK y pagar en SUSTENTADO', () => {
    expect(MobilityStatusPolicy.canUploadEvidence(TransferStatus.OK)).toBe(
      true,
    );
    expect(
      MobilityStatusPolicy.canUploadEvidence(TransferStatus.SUSTENTADO),
    ).toBe(false);

    expect(
      MobilityStatusPolicy.canRegisterPayment(TransferStatus.SUSTENTADO),
    ).toBe(true);
    expect(MobilityStatusPolicy.canRegisterPayment(TransferStatus.OK)).toBe(
      false,
    );
  });

  it('define las transiciones esperadas', () => {
    expect(MobilityStatusPolicy.nextStatusAfterSupervisorApproval()).toBe(
      TransferStatus.PENDIENTE_FINANZAS,
    );
    expect(MobilityStatusPolicy.nextStatusAfterFinanceApproval()).toBe(
      TransferStatus.OK,
    );
    expect(MobilityStatusPolicy.nextStatusAfterEvidence()).toBe(
      TransferStatus.SUSTENTADO,
    );
    expect(MobilityStatusPolicy.nextStatusAfterPayment()).toBe(
      TransferStatus.PAGADO,
    );
  });
});
