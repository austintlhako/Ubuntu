import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { DeliveryStatus, Role } from '@prisma/client';
import { vi } from 'vitest';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { DeliveriesService } from './deliveries.service.js';
import { StateMachineService } from './state-machine.service.js';

describe('DeliveriesService', () => {
  const seller: AuthenticatedUser = {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'seller@kasithreads.co.za',
    name: 'Tshepo Modise',
    role: Role.SELLER,
    store_name: 'Kasi Threads SA',
  };

  const runner: AuthenticatedUser = {
    id: '22222222-2222-2222-2222-222222222222',
    email: 'sipho@runners.co.za',
    name: 'Sipho Dlamini',
    role: Role.RUNNER,
    store_name: null,
  };

  const otherRunner: AuthenticatedUser = {
    id: '33333333-3333-3333-3333-333333333333',
    email: 'lerato@runners.co.za',
    name: 'Lerato Khumalo',
    role: Role.RUNNER,
    store_name: null,
  };

  let txMock: {
    delivery: {
      findUnique: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
    user: {
      findUnique: ReturnType<typeof vi.fn>;
    };
  };
  let prismaMock: {
    $transaction: ReturnType<typeof vi.fn>;
    delivery: {
      findUnique: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
    };
    user: {
      findMany: ReturnType<typeof vi.fn>;
    };
  };
  let service: DeliveriesService;

  beforeEach(() => {
    txMock = {
      delivery: {
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
      user: {
        findUnique: vi.fn(),
      },
    };
    prismaMock = {
      $transaction: vi.fn((cb: (tx: typeof txMock) => unknown) => cb(txMock)),
      delivery: {
        findUnique: vi.fn(),
        findMany: vi.fn(),
      },
      user: {
        findMany: vi.fn(),
      },
    };

    service = new DeliveriesService(
      prismaMock as unknown as PrismaService,
      new StateMachineService(),
    );
  });

  it('creates a delivery with UBU-XXXXX tracking code, UUID qr_token, and PENDING event', async () => {
    txMock.delivery.findUnique.mockResolvedValue(null);
    txMock.delivery.create.mockImplementation(
      ({ data }: { data: Record<string, unknown> }) => Promise.resolve(data),
    );

    const created = (await service.create(seller.id, {
      buyer_name: 'Thabo Mbeki',
      buyer_phone: '+27834567890',
      delivery_address: '12 Biccard St, Braamfontein, Johannesburg',
      suburb: 'Braamfontein',
      package_description: 'Limited Edition Vintage Kasi Windbreaker (L)',
      price_zar: 850,
    })) as unknown as {
      tracking_code: string;
      qr_token: string;
      status: DeliveryStatus;
      city: string;
      events: { create: { status: DeliveryStatus; note: string } };
    };

    expect(created.tracking_code).toMatch(/^UBU-[A-Z0-9]{5}$/);
    expect(created.qr_token).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
    expect(created.status).toBe(DeliveryStatus.PENDING);
    expect(created.city).toBe('Johannesburg');
    expect(created.events.create.status).toBe(DeliveryStatus.PENDING);
    expect(created.events.create.note).toBe(
      'Package manifested and registered by seller',
    );
  });

  it('enforces ownership in findOne', async () => {
    prismaMock.delivery.findUnique.mockResolvedValue({
      id: '44444444-4444-4444-4444-444444444444',
      seller_id: seller.id,
      runner_id: runner.id,
    });

    await expect(
      service.findOne('44444444-4444-4444-4444-444444444444', otherRunner),
    ).rejects.toThrow(ForbiddenException);
  });

  it('assigns runner from PENDING or ASSIGNED and rejects invalid states', async () => {
    txMock.delivery.findUnique.mockResolvedValueOnce({
      id: 'd1',
      seller_id: seller.id,
      status: DeliveryStatus.PENDING,
    });
    txMock.user.findUnique.mockResolvedValueOnce({
      id: runner.id,
      name: runner.name,
      role: Role.RUNNER,
    });
    txMock.delivery.update.mockResolvedValueOnce({
      id: 'd1',
      status: DeliveryStatus.ASSIGNED,
      runner_id: runner.id,
    });

    const assigned = await service.assignRunner('d1', runner.id, seller.id);
    expect(assigned.status).toBe(DeliveryStatus.ASSIGNED);

    txMock.delivery.findUnique.mockResolvedValueOnce({
      id: 'd1',
      seller_id: seller.id,
      status: DeliveryStatus.PICKED_UP,
    });
    txMock.user.findUnique.mockResolvedValueOnce({
      id: runner.id,
      name: runner.name,
      role: Role.RUNNER,
    });

    await expect(
      service.assignRunner('d1', runner.id, seller.id),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects DELIVERED via updateStatus and requires QR confirmation', async () => {
    await expect(
      service.updateStatus(
        'd1',
        { status: DeliveryStatus.DELIVERED },
        runner,
      ),
    ).rejects.toThrow(BadRequestException);

    txMock.delivery.findUnique.mockResolvedValueOnce({
      id: 'd1',
      runner_id: runner.id,
      status: DeliveryStatus.OUT_FOR_DELIVERY,
      qr_token: 'valid-token-uuid',
    });

    await expect(
      service.confirmDeliveryByQr('d1', 'wrong-token', runner.id),
    ).rejects.toThrow(
      'Invalid QR Token. Handover cannot be authenticated.',
    );

    txMock.delivery.findUnique.mockResolvedValueOnce({
      id: 'd1',
      runner_id: runner.id,
      status: DeliveryStatus.OUT_FOR_DELIVERY,
      qr_token: 'valid-token-uuid',
    });
    txMock.delivery.update.mockResolvedValueOnce({
      id: 'd1',
      status: DeliveryStatus.DELIVERED,
      delivered_at: new Date(),
    });

    const confirmed = await service.confirmDeliveryByQr(
      'd1',
      'valid-token-uuid',
      runner.id,
    );
    expect(confirmed.status).toBe(DeliveryStatus.DELIVERED);
    expect(confirmed.delivered_at).toBeInstanceOf(Date);
  });

  it('masks buyer PII for POPIA compliance in getPublicTracking', async () => {
    prismaMock.delivery.findUnique.mockResolvedValue({
      tracking_code: 'UBU-84920',
      status: DeliveryStatus.OUT_FOR_DELIVERY,
      package_description: 'Limited Edition Vintage Kasi Windbreaker (L)',
      buyer_name: 'Thabo Mbeki',
      buyer_phone: '+27834567890',
      suburb: 'Braamfontein',
      city: 'Johannesburg',
      current_latitude: -26.1929,
      current_longitude: 28.0305,
      created_at: new Date('2026-12-11T10:00:00Z'),
      updated_at: new Date('2026-12-11T10:30:00Z'),
      delivered_at: null,
      seller: {
        name: 'Tshepo Modise',
        store_name: 'Kasi Threads SA',
      },
      runner: {
        name: 'Sipho Dlamini',
      },
      events: [
        {
          id: 'e1',
          status: DeliveryStatus.PENDING,
          note: 'Package manifested and registered by seller',
          created_at: new Date('2026-12-11T10:00:00Z'),
        },
      ],
    });

    const tracked = (await service.getPublicTracking(
      'ubu-84920',
    )) as Record<string, unknown>;

    expect(tracked.tracking_code).toBe('UBU-84920');
    expect(tracked.buyer_name).toBe('Thabo M.');
    expect(tracked.buyer_phone).toBe('+27 *** *** 7890');
    expect(tracked.delivery_area).toBe('Braamfontein, Johannesburg');
    expect(tracked.store_name).toBe('Kasi Threads SA');
    expect(tracked).not.toHaveProperty('qr_token');
    expect(tracked).not.toHaveProperty('delivery_address');

    prismaMock.delivery.findUnique.mockResolvedValueOnce({
      tracking_code: 'UBU-11111',
      status: DeliveryStatus.ASSIGNED,
      package_description: 'Custom Varsity Jacket',
      buyer_name: 'Kagiso Rabada',
      buyer_phone: '0823456789',
      suburb: 'Maboneng',
      city: 'Johannesburg',
      current_latitude: null,
      current_longitude: null,
      created_at: new Date('2026-12-11T10:00:00Z'),
      updated_at: new Date('2026-12-11T10:15:00Z'),
      delivered_at: null,
      seller: {
        name: 'Tshepo Modise',
        store_name: 'Kasi Threads SA',
      },
      runner: {
        name: 'Sipho Dlamini',
      },
      events: [],
    });

    const localPhoneTracked = (await service.getPublicTracking(
      'UBU-11111',
    )) as Record<string, unknown>;
    expect(localPhoneTracked.buyer_name).toBe('Kagiso R.');
    expect(localPhoneTracked.buyer_phone).toBe('+27 *** *** 6789');
  });
});
