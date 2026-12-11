import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  CurrentUser,
  type AuthenticatedUser,
} from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { DeliveriesService } from './deliveries.service.js';
import {
  AssignRunnerDto,
  ConfirmDeliveryDto,
  CreateDeliveryDto,
  UpdateStatusDto,
} from './dto/index.js';

@Controller()
export class DeliveriesController {
  constructor(private readonly deliveriesService: DeliveriesService) {}

  @Post('deliveries')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SELLER')
  create(
    @CurrentUser('id') sellerId: string,
    @Body() dto: CreateDeliveryDto,
  ) {
    return this.deliveriesService.create(sellerId, dto);
  }

  @Get('deliveries')
  @UseGuards(JwtAuthGuard)
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.deliveriesService.findAllForUser(user);
  }

  @Get('deliveries/:id')
  @UseGuards(JwtAuthGuard)
  findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.deliveriesService.findOne(id, user);
  }

  @Patch('deliveries/:id/assign')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SELLER')
  assignRunner(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: AssignRunnerDto,
    @CurrentUser('id') sellerId: string,
  ) {
    return this.deliveriesService.assignRunner(id, dto.runner_id, sellerId);
  }

  @Patch('deliveries/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('RUNNER')
  updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.deliveriesService.updateStatus(id, dto, user);
  }

  @Post('deliveries/:id/confirm')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('RUNNER')
  confirmDelivery(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ConfirmDeliveryDto,
    @CurrentUser('id') runnerId: string,
  ) {
    return this.deliveriesService.confirmDeliveryByQr(
      id,
      dto.qr_token,
      runnerId,
    );
  }

  @Get('runners')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SELLER')
  getAvailableRunners() {
    return this.deliveriesService.getAvailableRunners();
  }
}
