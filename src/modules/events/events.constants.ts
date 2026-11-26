export const SOCKET_EVENTS = {
  DOCUMENTS_ACCESS_CHANGED: 'documents:access-changed',
  MOBILITY_REQUEST_CHANGED: 'mobility:request-changed',
  MOBILITY_CATALOGS_CHANGED: 'mobility:catalogs-changed',
} as const;

export type SocketEventName =
  (typeof SOCKET_EVENTS)[keyof typeof SOCKET_EVENTS];

export interface SocketEventPayload<T = Record<string, unknown>> {
  type: string;
  message: string;
  data: T;
  timestamp: string;
}

export type DocumentsAccessLevel = 'VIEWER' | 'EDITOR' | 'NONE';

export type MobilityRequestChange =
  | 'CREATED'
  | 'APPROVED'
  | 'REJECTED'
  | 'EVIDENCE'
  | 'PAYMENT';

export interface MobilityRequestChangedData {
  id_request: string;
  status: string;
  event: MobilityRequestChange;
}

export type MobilityCatalogScope =
  | 'COMPANIES'
  | 'LOCATIONS'
  | 'PAYMENT_METHODS'
  | 'PAYMENT_SOURCES'
  | 'USERS';

export type MobilityCatalogAction = 'CREATED' | 'UPDATED' | 'ASSIGNED';

export interface MobilityCatalogsChangedData {
  scope: MobilityCatalogScope;
  action: MobilityCatalogAction;
}
