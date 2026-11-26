import { Injectable } from '@nestjs/common';
import { SocketService } from '../socket/socket.service';
import {
  SOCKET_EVENTS,
  type DocumentsAccessLevel,
  type MobilityCatalogsChangedData,
  type MobilityRequestChangedData,
  type SocketEventPayload,
} from './events.constants';

@Injectable()
export class EventsService {
  constructor(private readonly socketService: SocketService) {}

  emitToUser<T>(
    userId: string,
    event: string,
    payload: SocketEventPayload<T>,
  ): void {
    this.socketService.sendToUser(userId, event, payload);
  }

  emitToAll<T>(event: string, payload: SocketEventPayload<T>): void {
    this.socketService.sendToAll(event, payload);
  }

  emitDocumentAccessChanged(
    userId: string,
    permission: DocumentsAccessLevel,
  ): void {
    this.emitToUser(userId, SOCKET_EVENTS.DOCUMENTS_ACCESS_CHANGED, {
      type: SOCKET_EVENTS.DOCUMENTS_ACCESS_CHANGED,
      message: 'Acceso a Documentos actualizado',
      data: { permission },
      timestamp: new Date().toISOString(),
    });
  }

  emitMobilityRequestChanged(data: MobilityRequestChangedData): void {
    this.emitToAll(SOCKET_EVENTS.MOBILITY_REQUEST_CHANGED, {
      type: SOCKET_EVENTS.MOBILITY_REQUEST_CHANGED,
      message: 'Solicitud de movilidad actualizada',
      data,
      timestamp: new Date().toISOString(),
    });
  }

  emitMobilityCatalogsChanged(data: MobilityCatalogsChangedData): void {
    this.emitToAll(SOCKET_EVENTS.MOBILITY_CATALOGS_CHANGED, {
      type: SOCKET_EVENTS.MOBILITY_CATALOGS_CHANGED,
      message: 'Catálogos de movilidad actualizados',
      data,
      timestamp: new Date().toISOString(),
    });
  }
}
