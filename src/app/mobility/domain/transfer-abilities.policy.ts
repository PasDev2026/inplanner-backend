import { TransferStatus } from './mobility.enums';
import type { TransferRequestAbilities } from '../types/mobility-response.types';

export interface TransferAbilityViewer {
  userId: string;
  superAdmin: boolean;
  finance: boolean;
}

export interface TransferAbilityRequest {
  status: TransferStatus;
  requester_id: string;
  supervisor_id: string | null;
}

export function buildTransferAbilities(
  request: TransferAbilityRequest,
  viewer: TransferAbilityViewer,
): TransferRequestAbilities {
  return {
    can_approve:
      (request.status === TransferStatus.PENDIENTE_JEFATURA &&
        (request.supervisor_id === viewer.userId || viewer.superAdmin)) ||
      (request.status === TransferStatus.PENDIENTE_FINANZAS && viewer.finance),
    can_sustain:
      request.status === TransferStatus.OK &&
      (request.requester_id === viewer.userId || viewer.superAdmin),
    can_pay: request.status === TransferStatus.SUSTENTADO && viewer.finance,
  };
}
