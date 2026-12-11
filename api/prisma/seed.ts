import "dotenv/config";
import { DeliveryStatus, PrismaClient, Role } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import * as bcrypt from "bcrypt";

const connectionString =
  process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "";

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  const hashedPassword = await bcrypt.hash("Ubuntu2025!", 10);

  const seller = await prisma.user.upsert({
    where: { email: "seller@kasithreads.co.za" },
    update: {
      name: "Tshepo Modise",
      phone: "+27821110001",
      role: Role.SELLER,
      store_name: "Kasi Threads SA",
      password: hashedPassword,
    },
    create: {
      email: "seller@kasithreads.co.za",
      name: "Tshepo Modise",
      phone: "+27821110001",
      role: Role.SELLER,
      store_name: "Kasi Threads SA",
      password: hashedPassword,
    },
  });

  const sipho = await prisma.user.upsert({
    where: { email: "sipho@runners.co.za" },
    update: {
      name: "Sipho Dlamini",
      phone: "+27782220002",
      role: Role.RUNNER,
      password: hashedPassword,
    },
    create: {
      email: "sipho@runners.co.za",
      name: "Sipho Dlamini",
      phone: "+27782220002",
      role: Role.RUNNER,
      password: hashedPassword,
    },
  });

  const lerato = await prisma.user.upsert({
    where: { email: "lerato@runners.co.za" },
    update: {
      name: "Lerato Khumalo",
      phone: "+27793330003",
      role: Role.RUNNER,
      password: hashedPassword,
    },
    create: {
      email: "lerato@runners.co.za",
      name: "Lerato Khumalo",
      phone: "+27793330003",
      role: Role.RUNNER,
      password: hashedPassword,
    },
  });

  const now = Date.now();
  const minsAgo = (minutes: number) => new Date(now - minutes * 60_000);

  const seedDeliveries = [
    {
      tracking_code: "UBU-84920",
      seller_id: seller.id,
      runner_id: sipho.id,
      buyer_name: "Thabo Mbeki",
      buyer_phone: "+27834567890",
      delivery_address: "12 Biccard St, Braamfontein, Johannesburg",
      suburb: "Braamfontein",
      city: "Johannesburg",
      package_description: "Limited Edition Vintage Kasi Windbreaker (L)",
      price_zar: "850.00",
      status: DeliveryStatus.OUT_FOR_DELIVERY,
      current_latitude: -26.1929,
      current_longitude: 28.0305,
      events: [
        {
          status: DeliveryStatus.PENDING,
          note: "Dispatch label created by Kasi Threads SA.",
          actor_id: seller.id,
          created_at: minsAgo(45),
        },
        {
          status: DeliveryStatus.ASSIGNED,
          note: "Assigned to runner Sipho Dlamini.",
          actor_id: seller.id,
          created_at: minsAgo(35),
        },
        {
          status: DeliveryStatus.PICKED_UP,
          note: "Parcel picked up from Kasi Threads SA.",
          actor_id: sipho.id,
          created_at: minsAgo(20),
        },
        {
          status: DeliveryStatus.OUT_FOR_DELIVERY,
          note: "Runner en route to Braamfontein.",
          actor_id: sipho.id,
          created_at: minsAgo(8),
        },
      ],
    },
    {
      tracking_code: "UBU-10294",
      seller_id: seller.id,
      runner_id: lerato.id,
      buyer_name: "Nomvula Sithole",
      buyer_phone: "+27729876543",
      delivery_address: "Craftsmen's Ship, 260 Fox St, Maboneng",
      suburb: "Maboneng",
      city: "Johannesburg",
      package_description: "Custom Retro High-Top Sneakers (Size 7)",
      price_zar: "1400.00",
      status: DeliveryStatus.ASSIGNED,
      current_latitude: -26.2041,
      current_longitude: 28.0597,
      events: [
        {
          status: DeliveryStatus.PENDING,
          note: "Dispatch label created by Kasi Threads SA.",
          actor_id: seller.id,
          created_at: minsAgo(25),
        },
        {
          status: DeliveryStatus.ASSIGNED,
          note: "Assigned to runner Lerato Khumalo.",
          actor_id: seller.id,
          created_at: minsAgo(15),
        },
      ],
    },
    {
      tracking_code: "UBU-39481",
      seller_id: seller.id,
      runner_id: null,
      buyer_name: "Kgosi Tau",
      buyer_phone: "+27845551234",
      delivery_address: "Vilakazi St, Orlando West, Soweto",
      suburb: "Soweto",
      city: "Johannesburg",
      package_description: "Graphic Tee Triple-Pack (M)",
      price_zar: "650.00",
      status: DeliveryStatus.PENDING,
      current_latitude: -26.2385,
      current_longitude: 27.9089,
      events: [
        {
          status: DeliveryStatus.PENDING,
          note: "Dispatch label created by Kasi Threads SA. Awaiting runner assignment.",
          actor_id: seller.id,
          created_at: minsAgo(5),
        },
      ],
    },
  ];

  for (const item of seedDeliveries) {
    const { events, ...deliveryData } = item;

    await prisma.$transaction(async (tx) => {
      const delivery = await tx.delivery.upsert({
        where: { tracking_code: deliveryData.tracking_code },
        update: deliveryData,
        create: deliveryData,
      });

      await tx.deliveryEvent.deleteMany({
        where: { delivery_id: delivery.id },
      });

      await tx.deliveryEvent.createMany({
        data: events.map((event) => ({
          ...event,
          delivery_id: delivery.id,
        })),
      });
    });
  }

  console.log(
    `Seeded 3 users (1 seller, 2 runners) and ${seedDeliveries.length} deliveries.`,
  );
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
