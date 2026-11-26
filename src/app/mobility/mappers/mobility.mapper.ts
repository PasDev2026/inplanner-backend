import { MobilityCompanyEntity } from '../entities/mobility-company.entity';
import { MobilityLocationEntity } from '../entities/mobility-location.entity';
import { MobilityPaymentMethodEntity } from '../entities/mobility-payment-method.entity';
import { MobilityPaymentSourceEntity } from '../entities/mobility-payment-source.entity';
import { TransferPaymentEntity } from '../entities/transfer-payment.entity';
import { TransferRequestEntity } from '../entities/transfer-request.entity';
import { TransferRequestEventEntity } from '../entities/transfer-request-event.entity';
import { TransferRequestFileEntity } from '../entities/transfer-request-file.entity';
import { UserEntity } from '../../users/entities/user.entity';
import {
  MobilityRole,
  PAYMENT_STATUS_LABELS,
  PaymentStatus,
  TRANSFER_EVENT_LABELS,
  TRANSFER_STATUS_LABELS,
  TransferFileKind,
} from '../domain/mobility.enums';
import type {
  MobilityCompanySummary,
  MobilityLocationSummary,
  MobilityUserAdminResponse,
  MobilityUserSummary,
  PaymentMethodSummary,
  PaymentSourceSummary,
  TransferEndpoint,
  TransferEventResponse,
  TransferFileResponse,
  TransferPaymentResponse,
  TransferPaymentSummary,
  TransferRequestAbilities,
  TransferRequestDetail,
  TransferRequestListItem,
} from '../types/mobility-response.types';

export function getUserDisplayName(user: {
  name?: string | null;
  apellido_paterno?: string | null;
  apellido_materno?: string | null;
}): string {
  return [user.name, user.apellido_paterno, user.apellido_materno]
    .filter((part): part is string => Boolean(part?.trim()))
    .join(' ')
    .trim();
}

export function toMobilityUserSummary(user: UserEntity): MobilityUserSummary {
  return {
    id_user: user.id_user,
    nombre_completo: getUserDisplayName(user),
    name: user.name,
    apellido_paterno: user.apellido_paterno ?? null,
    apellido_materno: user.apellido_materno ?? null,
    email: user.email ?? null,
  };
}

export function toMobilityCompanySummary(
  company: MobilityCompanyEntity,
): MobilityCompanySummary {
  return {
    id_company: company.id_company,
    nombre: company.nombre,
    ruc: company.ruc ?? null,
    activo: company.activo,
  };
}

export function toMobilityLocationSummary(
  location: MobilityLocationEntity,
): MobilityLocationSummary {
  return {
    id_location: location.id_location,
    nombre: location.nombre,
    direccion: location.direccion ?? null,
    activo: location.activo,
  };
}

export function toTransferEndpoint(
  location: MobilityLocationEntity | null,
  other: string | null,
): TransferEndpoint {
  if (location) {
    return {
      location_id: location.id_location,
      nombre: location.nombre,
      direccion: location.direccion ?? null,
      es_otro: false,
    };
  }
  return {
    location_id: null,
    nombre: other ?? '—',
    direccion: null,
    es_otro: true,
  };
}

export function toTransferPaymentSummary(
  payment: TransferPaymentEntity | null | undefined,
): TransferPaymentSummary {
  const status = payment?.status ?? PaymentStatus.PENDIENTE;
  return {
    id_payment: payment?.id_payment ?? null,
    status,
    status_label: PAYMENT_STATUS_LABELS[status],
    method: payment?.method ?? null,
    method_label: payment?.payment_method?.nombre ?? payment?.method ?? null,
    origin: payment?.origin ?? null,
    origin_label: payment?.payment_source?.nombre ?? payment?.origin ?? null,
  };
}

export function toPaymentMethodSummary(
  method: MobilityPaymentMethodEntity,
): PaymentMethodSummary {
  return {
    id_method: method.id_method,
    codigo: method.codigo,
    nombre: method.nombre,
    origen_modo: method.origen_modo,
    requiere_sustento: method.requiere_sustento,
    activo: method.activo,
    orden: method.orden,
  };
}

export function toPaymentSourceSummary(
  source: MobilityPaymentSourceEntity,
): PaymentSourceSummary {
  return {
    id_source: source.id_source,
    codigo: source.codigo,
    nombre: source.nombre,
    activo: source.activo,
    orden: source.orden,
  };
}

export function toTransferFileResponse(
  file: TransferRequestFileEntity,
): TransferFileResponse {
  return {
    id_file: file.id_file,
    kind: file.kind,
    file_name: file.file_name,
    mime_type: file.mime_type,
    bytes: file.bytes,
    created_at: file.created_at.toISOString(),
    uploaded_by: toMobilityUserSummary(file.uploaded_by),
  };
}

export function toTransferEventResponse(
  event: TransferRequestEventEntity,
): TransferEventResponse {
  return {
    id_event: event.id_event,
    event_type: event.event_type,
    event_label: TRANSFER_EVENT_LABELS[event.event_type],
    from_status: event.from_status,
    to_status: event.to_status,
    actor: toMobilityUserSummary(event.actor),
    comment: event.comment,
    created_at: event.created_at.toISOString(),
  };
}

export function toTransferListItem(
  request: TransferRequestEntity,
  abilities: TransferRequestAbilities,
): TransferRequestListItem {
  return {
    id_request: request.id_request,
    travel_date: request.travel_date,
    created_at: request.created_at.toISOString(),
    status: request.status,
    status_label: TRANSFER_STATUS_LABELS[request.status],
    company: toMobilityCompanySummary(request.company),
    requester: toMobilityUserSummary(request.requester),
    supervisor: request.supervisor
      ? toMobilityUserSummary(request.supervisor)
      : null,
    origin: toTransferEndpoint(request.origin_location, request.origin_other),
    destination: toTransferEndpoint(
      request.destination_location,
      request.destination_other,
    ),
    reason: request.reason,
    estimated_amount: request.estimated_amount,
    final_amount: request.final_amount,
    difference:
      request.final_amount === null
        ? null
        : Number((request.final_amount - request.estimated_amount).toFixed(2)),
    currency: request.currency,
    payment: toTransferPaymentSummary(request.payment),
    abilities,
  };
}

export function toTransferDetail(
  request: TransferRequestEntity,
  abilities: TransferRequestAbilities,
): TransferRequestDetail {
  const base = toTransferListItem(request, abilities);

  const files = [...(request.files ?? [])].sort(
    (a, b) => a.created_at.getTime() - b.created_at.getTime(),
  );
  const events = [...(request.events ?? [])].sort(
    (a, b) => a.created_at.getTime() - b.created_at.getTime(),
  );

  const mappedFiles = files.map(toTransferFileResponse);
  const payment = request.payment;

  const paymentResponse: TransferPaymentResponse = {
    ...base.payment,
    paid_by: payment?.paid_by ? toMobilityUserSummary(payment.paid_by) : null,
    paid_at: payment?.paid_at ? payment.paid_at.toISOString() : null,
    files: mappedFiles.filter(
      (file) => file.kind === TransferFileKind.SUSTENTO_DEVOLUCION,
    ),
  };

  return {
    ...base,
    updated_at: request.updated_at.toISOString(),
    closed_at: request.closed_at ? request.closed_at.toISOString() : null,
    files: mappedFiles,
    events: events.map(toTransferEventResponse),
    payment: paymentResponse,
  };
}

export function toMobilityUserAdminResponse(
  user: UserEntity,
  roles: MobilityRole[],
): MobilityUserAdminResponse {
  return {
    id_user: user.id_user,
    name: user.name,
    apellido_paterno: user.apellido_paterno ?? null,
    apellido_materno: user.apellido_materno ?? null,
    numero_documento: user.numero_documento,
    email: user.email ?? null,
    estado: user.estado,
    jefe: user.jefe ? toMobilityUserSummary(user.jefe) : null,
    company: user.company ? toMobilityCompanySummary(user.company) : null,
    roles,
  };
}
