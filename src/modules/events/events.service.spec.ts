import { EventsService } from './events.service';
import { SOCKET_EVENTS } from './events.constants';

describe('EventsService', () => {
  it('emits a document access change to the affected user', () => {
    const socketService = {
      sendToUser: jest.fn(),
    };
    const service = new EventsService(socketService as never);

    service.emitDocumentAccessChanged('user-1', 'NONE');

    expect(socketService.sendToUser).toHaveBeenCalledWith(
      'user-1',
      SOCKET_EVENTS.DOCUMENTS_ACCESS_CHANGED,
      expect.objectContaining({
        type: SOCKET_EVENTS.DOCUMENTS_ACCESS_CHANGED,
        data: { permission: 'NONE' },
        timestamp: expect.any(String) as string,
      }),
    );
  });
});
