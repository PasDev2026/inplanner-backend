export enum TransferStatus {
  PENDIENTE_JEFATURA = 'PENDIENTE_JEFATURA',
  PENDIENTE_FINANZAS = 'PENDIENTE_FINANZAS',
  OK = 'OK',
  SUSTENTADO = 'SUSTENTADO',
  PAGADO = 'PAGADO',
  RECHAZADO = 'RECHAZADO',
}

export enum TransferEventType {
  CREATED = 'CREATED',
  SUPERVISOR_APPROVED = 'SUPERVISOR_APPROVED',
  SUPERVISOR_REJECTED = 'SUPERVISOR_REJECTED',
  FINANCE_APPROVED = 'FINANCE_APPROVED',
  FINANCE_REJECTED = 'FINANCE_REJECTED',
  EVIDENCE_UPLOADED = 'EVIDENCE_UPLOADED',
  PAYMENT_REGISTERED = 'PAYMENT_REGISTERED',
}

export enum TransferFileKind {
  EVIDENCIA = 'EVIDENCIA',
  SUSTENTO_DEVOLUCION = 'SUSTENTO_DEVOLUCION',
}

export enum MobilityRole {
  FINANZAS = 'FINANZAS',
}

export enum PaymentStatus {
  PENDIENTE = 'PENDIENTE',
  PAGADO = 'PAGADO',
}

export enum PaymentOriginMode {
  NO = 'NO',
  OPCIONAL = 'OPCIONAL',
  OBLIGATORIO = 'OBLIGATORIO',
}

export const TRANSFER_STATUS_LABELS: Record<TransferStatus, string> = {
  [TransferStatus.PENDIENTE_JEFATURA]: 'Pendiente de jefatura',
  [TransferStatus.PENDIENTE_FINANZAS]: 'Pendiente de Finanzas',
  [TransferStatus.OK]: 'OK',
  [TransferStatus.SUSTENTADO]: 'Sustentado',
  [TransferStatus.PAGADO]: 'Pagado',
  [TransferStatus.RECHAZADO]: 'Rechazado',
};

export const TRANSFER_EVENT_LABELS: Record<TransferEventType, string> = {
  [TransferEventType.CREATED]: 'Solicitud creada',
  [TransferEventType.SUPERVISOR_APPROVED]: 'Aprobada por jefatura',
  [TransferEventType.SUPERVISOR_REJECTED]: 'Rechazada por jefatura',
  [TransferEventType.FINANCE_APPROVED]: 'Aprobada por Finanzas',
  [TransferEventType.FINANCE_REJECTED]: 'Rechazada por Finanzas',
  [TransferEventType.EVIDENCE_UPLOADED]: 'Sustento cargado',
  [TransferEventType.PAYMENT_REGISTERED]: 'Pago registrado',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  [PaymentStatus.PENDIENTE]: 'Pendiente',
  [PaymentStatus.PAGADO]: 'Pagado',
};

export const MOBILITY_ALLOWED_FILES: Record<string, string[]> = {
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.png': ['image/png'],
  '.webp': ['image/webp'],
  '.pdf': ['application/pdf'],
};

export const MOBILITY_PREVIEWABLE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

/** Tamaño máximo por archivo: 25 MB, igual que Documentos. */
export const MOBILITY_MAX_FILE_SIZE = 25 * 1024 * 1024;

export function isMobilityPreviewableMime(mimeType: string): boolean {
  return MOBILITY_PREVIEWABLE_MIME_TYPES.has(mimeType);
}
