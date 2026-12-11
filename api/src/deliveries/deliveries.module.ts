import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DeliveriesController } from './deliveries.controller.js';
import { DeliveriesService } from './deliveries.service.js';
import { StateMachineService } from './state-machine.service.js';
import { TrackingController } from './tracking.controller.js';

@Module({
  imports: [AuthModule],
  controllers: [DeliveriesController, TrackingController],
  providers: [DeliveriesService, StateMachineService],
  exports: [DeliveriesService, StateMachineService],
})
export class DeliveriesModule {}
