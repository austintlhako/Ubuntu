import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DeliveryStatus, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

interface StoredUser {
  id: string;
  email: string;
  password: string;
  name: string;
  phone: string;
  role: Role;
  store_name: string | null;
}

interface StoredEvent {
  id: string;
  delivery_id: string;
  status: DeliveryStatus;
  note: string;
  actor_id: string | null;
  created_at: Date;
}

interface StoredDelivery {
  id: string;
  tracking_code: string;
  qr_token: string;
  seller_id: string;
  runner_id: string | null;
  buyer_name: string;
  buyer_phone: string;
  delivery_address: string;
  suburb: string;
  city: string;
  package_description: string;
  price_zar: string;
  status: DeliveryStatus;
  current_latitude: number | null;
  current_longitude: number | null;
  created_at: Date;
  updated_at: Date;
  delivered_at: Date | null;
  events: StoredEvent[];
}

describe('QR Verification Handover (e2e)', () => {
  let app: INestApplication<App>;
  let deliveryRecord: StoredDelivery;

  const sellerId = '11111111-1111-4111-8111-111111111111';
  const runner1Id = '22222222-2222-4222-8222-222222222222';
  const runner2Id = '33333333-3333-4333-8333-333333333333';
  const deliveryId = '44444444-4444-4444-8444-444444444444';
  const validQrToken = '55555555-5555-4555-8555-555555555555';

  beforeEach(async () => {
    const hashedPassword = await bcrypt.hash('Ubuntu2025!', 10);

    const users: StoredUser[] = [
      {
        id: sellerId,
        email: 'seller@kasithreads.co.za',
        password: hashedPassword,
        name: 'Tshepo Modise',
        phone: '+27821110001',
        role: Role.SELLER,
        store_name: 'Kasi Threads SA',
      },
      {
        id: runner1Id,
        email: 'sipho@runners.co.za',
        password: hashedPassword,
        name: 'Sipho Dlamini',
        phone: '+27782220002',
        role: Role.RUNNER,
        store_name: null,
      },
      {
        id: runner2Id,
        email: 'lerato@runners.co.za',
        password: hashedPassword,
        name: 'Lerato Khumalo',
        phone: '+27793330003',
        role: Role.RUNNER,
        store_name: null,
      },
    ];

    deliveryRecord = {
      id: deliveryId,
      tracking_code: 'UBU-84920',
      qr_token: validQrToken,
      seller_id: sellerId,
      runner_id: runner1Id,
      buyer_name: 'Thabo Mbeki',
      buyer_phone: '+27834567890',
      delivery_address: '12 Biccard St, Braamfontein, Johannesburg',
      suburb: 'Braamfontein',
      city: 'Johannesburg',
      package_description: 'Limited Edition Vintage Kasi Windbreaker (L)',
      price_zar: '850.00',
      status: DeliveryStatus.OUT_FOR_DELIVERY,
      current_latitude: -26.1929,
      current_longitude: 28.0305,
      created_at: new Date(),
      updated_at: new Date(),
      delivered_at: null,
      events: [
        {
          id: randomUUID(),
          delivery_id: deliveryId,
          status: DeliveryStatus.PENDING,
          note: 'Package manifested and registered by seller',
          actor_id: sellerId,
          created_at: new Date(),
        },
        {
          id: randomUUID(),
          delivery_id: deliveryId,
          status: DeliveryStatus.ASSIGNED,
          note: 'Assigned to runner Sipho Dlamini',
          actor_id: sellerId,
          created_at: new Date(),
        },
        {
          id: randomUUID(),
          delivery_id: deliveryId,
          status: DeliveryStatus.PICKED_UP,
          note: 'Package picked up from seller by runner',
          actor_id: runner1Id,
          created_at: new Date(),
        },
        {
          id: randomUUID(),
          delivery_id: deliveryId,
          status: DeliveryStatus.OUT_FOR_DELIVERY,
          note: 'Runner is out for delivery to buyer',
          actor_id: runner1Id,
          created_at: new Date(),
        },
      ],
    };

    const pickUser = (u: StoredUser) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      phone: u.phone,
      role: u.role,
      store_name: u.store_name,
    });

    const prismaStub = {
      user: {
        findUnique: ({
          where,
          select,
        }: {
          where: { id?: string; email?: string };
          select?: Record<string, boolean>;
        }) => {
          const found = users.find(
            (u) =>
              (where.id && u.id === where.id) ||
              (where.email && u.email === where.email),
          );
          if (!found) return Promise.resolve(null);
          if (!select) return Promise.resolve(found);
          const result: Record<string, unknown> = {};
          for (const key of Object.keys(select)) {
            if (select[key]) {
              result[key] = found[key as keyof StoredUser];
            }
          }
          return Promise.resolve(result);
        },
      },
      delivery: {
        findUnique: ({ where }: { where: { id?: string } }) => {
          if (where.id !== deliveryRecord.id) return Promise.resolve(null);
          return Promise.resolve({ ...deliveryRecord });
        },
        update: ({
          where,
          data,
        }: {
          where: { id: string };
          data: {
            status?: DeliveryStatus;
            delivered_at?: Date;
            events?: {
              create: {
                status: DeliveryStatus;
                note: string;
                actor_id: string;
              };
            };
          };
        }) => {
          if (where.id !== deliveryRecord.id) {
            throw new Error('Delivery not found');
          }
          if (data.status) deliveryRecord.status = data.status;
          if (data.delivered_at) deliveryRecord.delivered_at = data.delivered_at;
          deliveryRecord.updated_at = new Date();
          if (data.events?.create) {
            deliveryRecord.events.push({
              id: randomUUID(),
              delivery_id: deliveryRecord.id,
              status: data.events.create.status,
              note: data.events.create.note,
              actor_id: data.events.create.actor_id,
              created_at: new Date(),
            });
          }

          const seller = users.find((u) => u.id === deliveryRecord.seller_id)!;
          const runner = users.find((u) => u.id === deliveryRecord.runner_id);

          return Promise.resolve({
            ...deliveryRecord,
            seller: pickUser(seller),
            runner: runner ? pickUser(runner) : null,
            events: [...deliveryRecord.events],
          });
        },
      },
      $transaction: async <T>(
        fn: (tx: typeof prismaStub) => Promise<T>,
      ): Promise<T> => fn(prismaStub),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaStub)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('rejects invalid qr_token with 400, blocks wrong runner with 403, and confirms valid handover with 200', async () => {
    const runner1Login = await request(app.getHttpServer())
      .post('/api/auth/demo/RUNNER_1')
      .expect(200);
    const runner1Token = (runner1Login.body as { access_token: string })
      .access_token;

    const runner2Login = await request(app.getHttpServer())
      .post('/api/auth/demo/RUNNER_2')
      .expect(200);
    const runner2Token = (runner2Login.body as { access_token: string })
      .access_token;

    const invalidQrRes = await request(app.getHttpServer())
      .post(`/api/deliveries/${deliveryId}/confirm`)
      .set('Authorization', `Bearer ${runner1Token}`)
      .send({ qr_token: '00000000-0000-4000-8000-000000000000' })
      .expect(400);

    expect((invalidQrRes.body as { message: string }).message).toContain(
      'Invalid QR Token',
    );
    expect(deliveryRecord.status).toBe(DeliveryStatus.OUT_FOR_DELIVERY);

    await request(app.getHttpServer())
      .post(`/api/deliveries/${deliveryId}/confirm`)
      .set('Authorization', `Bearer ${runner2Token}`)
      .send({ qr_token: validQrToken })
      .expect(403);

    const confirmRes = await request(app.getHttpServer())
      .post(`/api/deliveries/${deliveryId}/confirm`)
      .set('Authorization', `Bearer ${runner1Token}`)
      .send({ qr_token: validQrToken })
      .expect(200);

    const confirmedBody = confirmRes.body as {
      status: DeliveryStatus;
      delivered_at: string;
      events: Array<{ status: DeliveryStatus; note: string }>;
    };

    expect(confirmedBody.status).toBe(DeliveryStatus.DELIVERED);
    expect(confirmedBody.delivered_at).toBeTruthy();
    expect(deliveryRecord.status).toBe(DeliveryStatus.DELIVERED);
    expect(deliveryRecord.delivered_at).toBeInstanceOf(Date);
    expect(confirmedBody.events.at(-1)?.status).toBe(DeliveryStatus.DELIVERED);
    expect(confirmedBody.events.at(-1)?.note).toContain(
      'QR code cryptographic verification successful',
    );
  });
});
