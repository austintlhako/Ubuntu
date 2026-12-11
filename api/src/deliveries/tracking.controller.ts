import { Controller, Get, Param } from '@nestjs/common';
import { DeliveriesService } from './deliveries.service.js';

@Controller('track')
export class TrackingController {
  constructor(private readonly deliveriesService: DeliveriesService) {}

  @Get(':trackingCode')
  trackParcel(@Param('trackingCode') trackingCode: string) {
    return this.deliveriesService.getPublicTracking(trackingCode);
  }
}
