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

describe('Delivery Lifecycle & POPIA Compliance (e2e)', () => {
  let app: INestApplication<App>;

  const sellerId = '11111111-1111-4111-8111-111111111111';
  const runner1Id = '22222222-2222-4222-8222-222222222222';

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
    ];

    const deliveries: StoredDelivery[] = [];

    const pickFields = <T extends Record<string, unknown>>(
      source: T,
      select: Record<string, unknown>,
    ): Record<string, unknown> => {
      const out: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(select)) {
        if (value === true) {
          out[key] = source[key];
        }
      }
      return out;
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
          return Promise.resolve(
            pickFields(found as unknown as Record<string, unknown>, select),
          );
        },
      },
      delivery: {
        findUnique: ({
          where,
          select,
        }: {
          where: { id?: string; tracking_code?: string };
          select?: Record<string, unknown>;
        }) => {
          const found = deliveries.find(
            (d) =>
              (where.id && d.id === where.id) ||
              (where.tracking_code && d.tracking_code === where.tracking_code),
          );
          if (!found) return Promise.resolve(null);
          if (!select) return Promise.resolve({ ...found });

          const projected = pickFields(
            found as unknown as Record<string, unknown>,
            select,
          );
          if (select.seller && typeof select.seller === 'object') {
            const seller = users.find((u) => u.id === found.seller_id)!;
            projected.seller = pickFields(
              seller as unknown as Record<string, unknown>,
              (select.seller as { select: Record<string, unknown> }).select,
            );
          }
          if (select.runner && typeof select.runner === 'object') {
            const runner = users.find((u) => u.id === found.runner_id);
            projected.runner = runner
              ? pickFields(
                  runner as unknown as Record<string, unknown>,
                  (select.runner as { select: Record<string, unknown> }).select,
                )
              : null;
          }
          if (select.events && typeof select.events === 'object') {
            const eventSelect = (
              select.events as { select?: Record<string, unknown> }
            ).select;
            projected.events = found.events.map((ev) =>
              eventSelect
                ? pickFields(
                    ev as unknown as Record<string, unknown>,
                    eventSelect,
                  )
                : { ...ev },
            );
          }
          return Promise.resolve(projected);
        },
        create: ({
          data,
        }: {
          data: {
            tracking_code: string;
            qr_token: string;
            seller_id: string;
            buyer_name: string;
            buyer_phone: string;
            delivery_address: string;
            suburb: string;
            city: string;
            package_description: string;
            price_zar: string;
            status: DeliveryStatus;
            events: {
              create: {
                status: DeliveryStatus;
                note: string;
                actor_id: string;
              };
            };
          };
        }) => {
          const id = randomUUID();
          const now = new Date();
          const created: StoredDelivery = {
            id,
            tracking_code: data.tracking_code,
            qr_token: data.qr_token,
            seller_id: data.seller_id,
            runner_id: null,
            buyer_name: data.buyer_name,
            buyer_phone: data.buyer_phone,
            delivery_address: data.delivery_address,
            suburb: data.suburb,
            city: data.city,
            package_description: data.package_description,
            price_zar: data.price_zar,
            status: data.status,
            current_latitude: null,
            current_longitude: null,
            created_at: now,
            updated_at: now,
            delivered_at: null,
            events: [
              {
                id: randomUUID(),
                delivery_id: id,
                status: data.events.create.status,
                note: data.events.create.note,
                actor_id: data.events.create.actor_id,
                created_at: now,
              },
            ],
          };
          deliveries.push(created);

          const seller = users.find((u) => u.id === created.seller_id)!;
          return Promise.resolve({
            ...created,
            seller: pickUser(seller),
            runner: null,
            events: [...created.events],
          });
        },
        update: ({
          where,
          data,
        }: {
          where: { id: string };
          data: {
            runner_id?: string | null;
            status?: DeliveryStatus;
            current_latitude?: number;
            current_longitude?: number;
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
          const found = deliveries.find((d) => d.id === where.id);
          if (!found) throw new Error('Delivery not found');

          if (data.runner_id !== undefined) found.runner_id = data.runner_id;
          if (data.status !== undefined) found.status = data.status;
          if (data.current_latitude !== undefined) {
            found.current_latitude = data.current_latitude;
          }
          if (data.current_longitude !== undefined) {
            found.current_longitude = data.current_longitude;
          }
          if (data.delivered_at !== undefined) {
            found.delivered_at = data.delivered_at;
          }
          found.updated_at = new Date();

          if (data.events?.create) {
            found.events.push({
              id: randomUUID(),
              delivery_id: found.id,
              status: data.events.create.status,
              note: data.events.create.note,
              actor_id: data.events.create.actor_id,
              created_at: new Date(),
            });
          }

          const seller = users.find((u) => u.id === found.seller_id)!;
          const runner = users.find((u) => u.id === found.runner_id);
          return Promise.resolve({
            ...found,
            seller: pickUser(seller),
            runner: runner ? pickUser(runner) : null,
            events: [...found.events],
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

  it('executes full parcel lifecycle from manifest to QR delivery with POPIA public masking', async () => {
    const sellerLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'seller@kasithreads.co.za',
        password: 'Ubuntu2025!',
      })
      .expect(200);
    const sellerToken = (sellerLogin.body as { access_token: string })
      .access_token;

    const createRes = await request(app.getHttpServer())
      .post('/api/deliveries')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        buyer_name: 'Thabo Mbeki',
        buyer_phone: '+27834567890',
        delivery_address: '12 Biccard St, Braamfontein, Johannesburg',
        suburb: 'Braamfontein',
        package_description: 'Limited Edition Vintage Kasi Windbreaker (L)',
        price_zar: 850,
      })
      .expect(201);

    const created = createRes.body as {
      id: string;
      tracking_code: string;
      qr_token: string;
      status: DeliveryStatus;
    };

    expect(created.status).toBe(DeliveryStatus.PENDING);
    expect(created.tracking_code).toMatch(/^UBU-[A-Z0-9]{5}$/);
    expect(created.qr_token).toBeTruthy();

    const assignRes = await request(app.getHttpServer())
      .patch(`/api/deliveries/${created.id}/assign`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ runner_id: runner1Id })
      .expect(200);

    expect((assignRes.body as { status: DeliveryStatus }).status).toBe(
      DeliveryStatus.ASSIGNED,
    );

    const runnerLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'sipho@runners.co.za',
        password: 'Ubuntu2025!',
      })
      .expect(200);
    const runnerToken = (runnerLogin.body as { access_token: string })
      .access_token;

    const pickedUpRes = await request(app.getHttpServer())
      .patch(`/api/deliveries/${created.id}/status`)
      .set('Authorization', `Bearer ${runnerToken}`)
      .send({ status: DeliveryStatus.PICKED_UP })
      .expect(200);

    expect((pickedUpRes.body as { status: DeliveryStatus }).status).toBe(
      DeliveryStatus.PICKED_UP,
    );

    const outForDeliveryRes = await request(app.getHttpServer())
      .patch(`/api/deliveries/${created.id}/status`)
      .set('Authorization', `Bearer ${runnerToken}`)
      .send({
        status: DeliveryStatus.OUT_FOR_DELIVERY,
        current_latitude: -26.1929,
        current_longitude: 28.0305,
      })
      .expect(200);

    expect((outForDeliveryRes.body as { status: DeliveryStatus }).status).toBe(
      DeliveryStatus.OUT_FOR_DELIVERY,
    );

    const publicTrackRes = await request(app.getHttpServer())
      .get(`/api/track/${created.tracking_code}`)
      .expect(200);

    const tracked = publicTrackRes.body as Record<string, unknown>;
    expect(tracked.tracking_code).toBe(created.tracking_code);
    expect(tracked.status).toBe(DeliveryStatus.OUT_FOR_DELIVERY);
    expect(tracked.buyer_name).toBe('Thabo M.');
    expect(tracked.buyer_phone).toBe('+27 *** *** 7890');
    expect(tracked.delivery_area).toBe('Braamfontein, Johannesburg');
    expect(tracked.delivery_address).toBeUndefined();
    expect(tracked.qr_token).toBeUndefined();

    const confirmRes = await request(app.getHttpServer())
      .post(`/api/deliveries/${created.id}/confirm`)
      .set('Authorization', `Bearer ${runnerToken}`)
      .send({ qr_token: created.qr_token })
      .expect(200);

    const delivered = confirmRes.body as {
      status: DeliveryStatus;
      delivered_at: string;
      events: Array<{ status: DeliveryStatus }>;
    };
    expect(delivered.status).toBe(DeliveryStatus.DELIVERED);
    expect(delivered.delivered_at).toBeTruthy();
    expect(delivered.events.map((e) => e.status)).toEqual([
      DeliveryStatus.PENDING,
      DeliveryStatus.ASSIGNED,
      DeliveryStatus.PICKED_UP,
      DeliveryStatus.OUT_FOR_DELIVERY,
      DeliveryStatus.DELIVERED,
    ]);
  });
});
