import { TransferStatus } from './mobility.enums';

/**
 * Reglas puras de la máquina de estados del módulo de movilidad.
 * Se centralizan aquí para que los servicios no repitan condiciones.
 */
export class MobilityStatusPolicy {
  static isClosed(status: TransferStatus): boolean {
    return (
      status === TransferStatus.PAGADO || status === TransferStatus.RECHAZADO
    );
  }

  static isSupervisorStage(status: TransferStatus): boolean {
    return status === TransferStatus.PENDIENTE_JEFATURA;
  }

  static isFinanceStage(status: TransferStatus): boolean {
    return status === TransferStatus.PENDIENTE_FINANZAS;
  }

  static canUploadEvidence(status: TransferStatus): boolean {
    return status === TransferStatus.OK;
  }

  static canRegisterPayment(status: TransferStatus): boolean {
    return status === TransferStatus.SUSTENTADO;
  }

  static nextStatusAfterSupervisorApproval(): TransferStatus {
    return TransferStatus.PENDIENTE_FINANZAS;
  }

  static nextStatusAfterFinanceApproval(): TransferStatus {
    return TransferStatus.OK;
  }

  static nextStatusAfterEvidence(): TransferStatus {
    return TransferStatus.SUSTENTADO;
  }

  static nextStatusAfterPayment(): TransferStatus {
    return TransferStatus.PAGADO;
  }
}
