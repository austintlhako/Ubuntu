import { Module } from '@nestjs/common';
import { StateMachineService } from './state-machine.service.js';

@Module({
  providers: [StateMachineService],
  exports: [StateMachineService],
})
export class DeliveriesModule {}
