import { randomInt, randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DeliveryStatus, Prisma, Role } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateDeliveryDto, UpdateStatusDto } from './dto/index.js';
import { StateMachineService } from './state-machine.service.js';

const TRACKING_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  store_name: true,
} as const;

const RUNNER_URGENCY_RANK: Record<DeliveryStatus, number> = {
  [DeliveryStatus.OUT_FOR_DELIVERY]: 0,
  [DeliveryStatus.PICKED_UP]: 1,
  [DeliveryStatus.ASSIGNED]: 2,
  [DeliveryStatus.PENDING]: 3,
  [DeliveryStatus.DELIVERED]: 4,
  [DeliveryStatus.CANCELLED]: 5,
};

function maskBuyerName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'Customer';
  }
  if (parts.length === 1) {
    return parts[0];
  }
  const first = parts[0];
  const lastInitial = parts[parts.length - 1][0]?.toUpperCase() ?? '';
  return lastInitial ? `${first} ${lastInitial}.` : first;
}

function maskBuyerPhone(phone: string): string {
  const compact = phone.replace(/[\s-]/g, '');
  if (compact.length < 4) {
    return '***';
  }
  const lastFour = compact.slice(-4);
  if (compact.startsWith('+27')) {
    return `+27 *** *** ${lastFour}`;
  }
  if (compact.startsWith('0')) {
    return `0** *** ${lastFour}`;
  }
  return `*** *** ${lastFour}`;
}

function buildDefaultStatusNote(
  status: DeliveryStatus,
  latitude?: number,
  longitude?: number,
): string {
  const baseNotes: Record<DeliveryStatus, string> = {
    [DeliveryStatus.PENDING]: 'Parcel returned to pending dispatch queue',
    [DeliveryStatus.ASSIGNED]: 'Assigned to runner',
    [DeliveryStatus.PICKED_UP]: 'Package picked up from seller by runner',
    [DeliveryStatus.OUT_FOR_DELIVERY]: 'Runner is out for delivery to buyer',
    [DeliveryStatus.DELIVERED]:
      'Package handed over. Scanned QR code cryptographic verification successful',
    [DeliveryStatus.CANCELLED]: 'Delivery cancelled',
  };

  const base = baseNotes[status];
  if (latitude !== undefined && longitude !== undefined) {
    return `${base} (GPS: ${latitude.toFixed(5)}, ${longitude.toFixed(5)})`;
  }
  return base;
}

@Injectable()
export class DeliveriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stateMachine: StateMachineService,
  ) {}

  private async generateUniqueTrackingCode(
    tx: Prisma.TransactionClient,
  ): Promise<string> {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      let suffix = '';
      for (let i = 0; i < 5; i += 1) {
        suffix += TRACKING_ALPHABET[randomInt(0, TRACKING_ALPHABET.length)];
      }
      const candidate = `UBU-${suffix}`;
      const existing = await tx.delivery.findUnique({
        where: { tracking_code: candidate },
        select: { id: true },
      });
      if (!existing) {
        return candidate;
      }
    }
    throw new BadRequestException(
      'Unable to generate a unique tracking code. Please retry.',
    );
  }

  async create(sellerId: string, dto: CreateDeliveryDto) {
    return this.prisma.$transaction(async (tx) => {
      const trackingCode = await this.generateUniqueTrackingCode(tx);
      const qrToken = randomUUID();

      const delivery = await tx.delivery.create({
        data: {
          tracking_code: trackingCode,
          qr_token: qrToken,
          seller_id: sellerId,
          buyer_name: dto.buyer_name.trim(),
          buyer_phone: dto.buyer_phone.trim(),
          delivery_address: dto.delivery_address.trim(),
          suburb: dto.suburb.trim(),
          city: dto.city?.trim() || 'Johannesburg',
          package_description: dto.package_description.trim(),
          price_zar: dto.price_zar.toFixed(2),
          status: DeliveryStatus.PENDING,
          events: {
            create: {
              status: DeliveryStatus.PENDING,
              note: 'Package manifested and registered by seller',
              actor_id: sellerId,
            },
          },
        },
        include: {
          seller: { select: SAFE_USER_SELECT },
          runner: { select: SAFE_USER_SELECT },
          events: { orderBy: { created_at: 'asc' } },
        },
      });

      return delivery;
    });
  }

  async findAllForUser(user: AuthenticatedUser) {
    if (user.role === Role.SELLER) {
      return this.prisma.delivery.findMany({
        where: { seller_id: user.id },
        include: {
          runner: { select: SAFE_USER_SELECT },
          events: { orderBy: { created_at: 'asc' } },
        },
        orderBy: { created_at: 'desc' },
      });
    }

    const runnerDeliveries = await this.prisma.delivery.findMany({
      where: { runner_id: user.id },
      include: {
        seller: { select: SAFE_USER_SELECT },
        events: { orderBy: { created_at: 'asc' } },
      },
      orderBy: { created_at: 'asc' },
    });

    return runnerDeliveries.sort((a, b) => {
      const rankDiff =
        RUNNER_URGENCY_RANK[a.status] - RUNNER_URGENCY_RANK[b.status];
      if (rankDiff !== 0) {
        return rankDiff;
      }
      return a.created_at.getTime() - b.created_at.getTime();
    });
  }

  async findOne(id: string, user: AuthenticatedUser) {
    const delivery = await this.prisma.delivery.findUnique({
      where: { id },
      include: {
        seller: { select: SAFE_USER_SELECT },
        runner: { select: SAFE_USER_SELECT },
        events: { orderBy: { created_at: 'asc' } },
      },
    });

    if (!delivery) {
      throw new NotFoundException(`Delivery ${id} not found`);
    }

    const isOwnerSeller =
      user.role === Role.SELLER && delivery.seller_id === user.id;
    const isAssignedRunner =
      user.role === Role.RUNNER && delivery.runner_id === user.id;

    if (!isOwnerSeller && !isAssignedRunner) {
      throw new ForbiddenException('You do not have access to this delivery');
    }

    return delivery;
  }

  async assignRunner(deliveryId: string, runnerId: string, sellerId: string) {
    return this.prisma.$transaction(async (tx) => {
      const delivery = await tx.delivery.findUnique({
        where: { id: deliveryId },
      });

      if (!delivery) {
        throw new NotFoundException(`Delivery ${deliveryId} not found`);
      }

      if (delivery.seller_id !== sellerId) {
        throw new ForbiddenException(
          'Only the creating seller can assign a runner to this delivery',
        );
      }

      const runner = await tx.user.findUnique({
        where: { id: runnerId },
        select: SAFE_USER_SELECT,
      });

      if (!runner || runner.role !== Role.RUNNER) {
        throw new BadRequestException(
          'Selected assignee must be a registered RUNNER',
        );
      }

      if (delivery.status === DeliveryStatus.ASSIGNED) {
        this.stateMachine.validateTransition(
          DeliveryStatus.ASSIGNED,
          DeliveryStatus.PENDING,
        );
        this.stateMachine.validateTransition(
          DeliveryStatus.PENDING,
          DeliveryStatus.ASSIGNED,
        );
      } else {
        this.stateMachine.validateTransition(
          delivery.status,
          DeliveryStatus.ASSIGNED,
        );
      }

      return tx.delivery.update({
        where: { id: deliveryId },
        data: {
          runner_id: runner.id,
          status: DeliveryStatus.ASSIGNED,
          events: {
            create: {
              status: DeliveryStatus.ASSIGNED,
              note: `Assigned to runner ${runner.name}`,
              actor_id: sellerId,
            },
          },
        },
        include: {
          seller: { select: SAFE_USER_SELECT },
          runner: { select: SAFE_USER_SELECT },
          events: { orderBy: { created_at: 'asc' } },
        },
      });
    });
  }

  async updateStatus(
    deliveryId: string,
    dto: UpdateStatusDto,
    user: AuthenticatedUser,
  ) {
    if (dto.status === DeliveryStatus.DELIVERED) {
      throw new BadRequestException(
        'Deliveries cannot transition to DELIVERED via /status. Use POST /api/deliveries/:id/confirm with QR token verification.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const delivery = await tx.delivery.findUnique({
        where: { id: deliveryId },
      });

      if (!delivery) {
        throw new NotFoundException(`Delivery ${deliveryId} not found`);
      }

      if (delivery.runner_id !== user.id) {
        throw new ForbiddenException(
          'Only the assigned runner can advance this delivery status',
        );
      }

      this.stateMachine.validateTransition(delivery.status, dto.status);

      const note =
        dto.note?.trim() ||
        buildDefaultStatusNote(
          dto.status,
          dto.current_latitude,
          dto.current_longitude,
        );

      return tx.delivery.update({
        where: { id: deliveryId },
        data: {
          status: dto.status,
          ...(dto.status === DeliveryStatus.PENDING
            ? { runner_id: null }
            : {}),
          ...(dto.current_latitude !== undefined
            ? { current_latitude: dto.current_latitude }
            : {}),
          ...(dto.current_longitude !== undefined
            ? { current_longitude: dto.current_longitude }
            : {}),
          events: {
            create: {
              status: dto.status,
              note,
              actor_id: user.id,
            },
          },
        },
        include: {
          seller: { select: SAFE_USER_SELECT },
          runner: { select: SAFE_USER_SELECT },
          events: { orderBy: { created_at: 'asc' } },
        },
      });
    });
  }

  async confirmDeliveryByQr(
    deliveryId: string,
    scannedQrToken: string,
    runnerId: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const delivery = await tx.delivery.findUnique({
        where: { id: deliveryId },
      });

      if (!delivery) {
        throw new NotFoundException(`Delivery ${deliveryId} not found`);
      }

      if (delivery.runner_id !== runnerId) {
        throw new ForbiddenException(
          'Only the assigned runner can confirm delivery handover',
        );
      }

      this.stateMachine.validateTransition(
        delivery.status,
        DeliveryStatus.DELIVERED,
      );

      if (delivery.qr_token !== scannedQrToken.trim()) {
        throw new BadRequestException(
          'Invalid QR Token. Handover cannot be authenticated.',
        );
      }

      return tx.delivery.update({
        where: { id: deliveryId },
        data: {
          status: DeliveryStatus.DELIVERED,
          delivered_at: new Date(),
          events: {
            create: {
              status: DeliveryStatus.DELIVERED,
              note: 'Package handed over. Scanned QR code cryptographic verification successful',
              actor_id: runnerId,
            },
          },
        },
        include: {
          seller: { select: SAFE_USER_SELECT },
          runner: { select: SAFE_USER_SELECT },
          events: { orderBy: { created_at: 'asc' } },
        },
      });
    });
  }

  async getPublicTracking(trackingCode: string) {
    const normalizedCode = trackingCode.trim().toUpperCase();

    const delivery = await this.prisma.delivery.findUnique({
      where: { tracking_code: normalizedCode },
      select: {
        tracking_code: true,
        status: true,
        package_description: true,
        buyer_name: true,
        buyer_phone: true,
        suburb: true,
        city: true,
        current_latitude: true,
        current_longitude: true,
        created_at: true,
        updated_at: true,
        delivered_at: true,
        seller: {
          select: {
            name: true,
            store_name: true,
          },
        },
        runner: {
          select: {
            name: true,
          },
        },
        events: {
          select: {
            id: true,
            status: true,
            note: true,
            created_at: true,
          },
          orderBy: { created_at: 'asc' },
        },
      },
    });

    if (!delivery) {
      throw new NotFoundException(
        `No delivery found for tracking code ${normalizedCode}`,
      );
    }

    return {
      tracking_code: delivery.tracking_code,
      status: delivery.status,
      package_description: delivery.package_description,
      store_name: delivery.seller.store_name ?? delivery.seller.name,
      buyer_name: maskBuyerName(delivery.buyer_name),
      buyer_phone: maskBuyerPhone(delivery.buyer_phone),
      delivery_area: `${delivery.suburb}, ${delivery.city}`,
      suburb: delivery.suburb,
      city: delivery.city,
      runner_name: delivery.runner?.name ?? null,
      current_latitude: delivery.current_latitude,
      current_longitude: delivery.current_longitude,
      created_at: delivery.created_at,
      updated_at: delivery.updated_at,
      delivered_at: delivery.delivered_at,
      events: delivery.events,
    };
  }

  async getAvailableRunners() {
    return this.prisma.user.findMany({
      where: { role: Role.RUNNER },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
      },
      orderBy: { name: 'asc' },
    });
  }
}
