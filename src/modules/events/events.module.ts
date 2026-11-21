import { Global, Module } from '@nestjs/common';
import { SocketModule } from '../socket/socket.module';
import { EventsService } from './events.service';

@Global()
@Module({
  imports: [SocketModule],
  providers: [EventsService],
  exports: [EventsService],
})
export class EventsModule {}
