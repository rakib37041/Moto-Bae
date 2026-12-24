import "dotenv/config";
import { hashPassword } from "better-auth/crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function upsertUserWithPassword(params: {
  id: string;
  name: string;
  email: string;
  password: string;
  role: "OWNER" | "MANAGER" | "STAFF";
  phone: string;
  baseSalaryPaisa: number;
}) {
  const passwordHash = await hashPassword(params.password);

  await prisma.user.upsert({
    where: { email: params.email },
    update: {
      name: params.name,
      role: params.role,
      phone: params.phone,
      baseSalaryPaisa: params.baseSalaryPaisa,
      isActive: true,
    },
    create: {
      id: params.id,
      name: params.name,
      email: params.email,
      emailVerified: true,
      role: params.role,
      phone: params.phone,
      baseSalaryPaisa: params.baseSalaryPaisa,
      isActive: true,
    },
  });

  await prisma.account.upsert({
    where: { id: `acc_${params.id}` },
    update: { password: passwordHash, accountId: params.id },
    create: {
      id: `acc_${params.id}`,
      accountId: params.id,
      providerId: "credential",
      userId: params.id,
      password: passwordHash,
    },
  });
}

async function main() {
  console.log("Seeding Moto Bae Garage database...");

  // 1. Users (Owner, Manager, Staff)
  await upsertUserWithPassword({
    id: "user_owner",
    name: "Rakib Hasan (Owner)",
    email: "owner@motobae.com",
    password: "Password123!",
    role: "OWNER",
    phone: "01711-000001",
    baseSalaryPaisa: 0,
  });

  await upsertUserWithPassword({
    id: "user_manager",
    name: "Tariq Ahmed (Manager)",
    email: "manager@motobae.com",
    password: "Password123!",
    role: "MANAGER",
    phone: "01711-000002",
    baseSalaryPaisa: 2500000, // ৳25,000
  });

  await upsertUserWithPassword({
    id: "user_staff",
    name: "Kamrul Islam (Mechanic)",
    email: "staff@motobae.com",
    password: "Password123!",
    role: "STAFF",
    phone: "01711-000003",
    baseSalaryPaisa: 1800000, // ৳18,000
  });

  // 2. Garage Settings
  await prisma.garageSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      name: "Moto Bae Garage",
      tagline: "Precision Motorcycle Care & Genuine Spare Parts",
      address: "House 24, Road 7, Mirpur 10, Dhaka 1216",
      phone: "+880 1711-000000",
      whatsapp: "8801711000000",
      openingHours: "Sat - Thu: 9:00 AM - 9:00 PM (Friday Closed)",
      accentColor: "#F97316",
      invoiceHeader: "Moto Bae Garage — Genuine Parts & Expert Servicing",
      invoiceFooter: "Thank you for riding with us! Electrical parts have no warranty after fitting.",
      aboutText:
        "Moto Bae Garage is Dhaka's trusted two-wheeler workshop. From routine oil changes and EFI diagnostics to full engine rebuilds, our certified mechanics treat every bike like their own.",
    },
  });

  // 3. Part Categories & Parts
  const categories = [
    { name: "Engine Oil", slug: "engine-oil" },
    { name: "Brake & Clutch", slug: "brake-clutch" },
    { name: "Filters & Plugs", slug: "filters-plugs" },
    { name: "Chain & Sprocket", slug: "chain-sprocket" },
  ];

  for (const cat of categories) {
    await prisma.partCategory.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name },
      create: cat,
    });
  }

  const oilCat = await prisma.partCategory.findUniqueOrThrow({ where: { slug: "engine-oil" } });
  const brakeCat = await prisma.partCategory.findUniqueOrThrow({ where: { slug: "brake-clutch" } });
  const filterCat = await prisma.partCategory.findUniqueOrThrow({ where: { slug: "filters-plugs" } });
  const chainCat = await prisma.partCategory.findUniqueOrThrow({ where: { slug: "chain-sprocket" } });

  const demoParts = [
    {
      name: "Motul 7100 10W-40 4T Full Synthetic (1L)",
      sku: "OIL-MOT-7100",
      barcode: "8901000001",
      categoryId: oilCat.id,
      brand: "Motul",
      compatibleModels: ["Yamaha R15 V3/V4", "Suzuki GSX-R150", "Honda CBR150R", "MT-15"],
      costPricePaisa: 115000, // ৳1,150
      sellingPricePaisa: 145000, // ৳1,450
      quantity: 18,
      minStockLevel: 5,
      imageUrl: "/images/part-oil.jpg",
    },
    {
      name: "Yamalube 10W-40 Semi-Synthetic (1L)",
      sku: "OIL-YAM-1040",
      barcode: "8901000002",
      categoryId: oilCat.id,
      brand: "Yamalube",
      compatibleModels: ["Yamaha FZS V2/V3", "Yamaha Saluto", "R15"],
      costPricePaisa: 62000,
      sellingPricePaisa: 78000,
      quantity: 25,
      minStockLevel: 6,
      imageUrl: "/images/part-oil.jpg",
    },
    {
      name: "Front Disc Brake Pad (FZS / R15)",
      sku: "BRK-PAD-FZ",
      barcode: "8901000003",
      categoryId: brakeCat.id,
      brand: "Yamaha Genuine",
      compatibleModels: ["Yamaha FZS V2", "Yamaha FZS V3", "Yamaha Fazer"],
      costPricePaisa: 32000,
      sellingPricePaisa: 48000,
      quantity: 2, // Low stock alert demo
      minStockLevel: 4,
      imageUrl: "/images/part-kit.jpg",
    },
    {
      name: "NGK Iridium Spark Plug CR8EIX",
      sku: "PLG-NGK-CR8",
      barcode: "8901000004",
      categoryId: filterCat.id,
      brand: "NGK",
      compatibleModels: ["Pulsar NS160", "Apache RTR 160 4V", "Suzuki Gixxer"],
      costPricePaisa: 85000,
      sellingPricePaisa: 110000,
      quantity: 10,
      minStockLevel: 3,
      imageUrl: "/images/part-kit.jpg",
    },
    {
      name: "DID O-Ring Chain & Sprocket Kit (428H)",
      sku: "CHN-DID-428",
      barcode: "8901000005",
      categoryId: chainCat.id,
      brand: "DID Japan",
      compatibleModels: ["Yamaha FZS V3", "Suzuki Gixxer SF", "Honda Hornet"],
      costPricePaisa: 210000,
      sellingPricePaisa: 265000,
      quantity: 6,
      minStockLevel: 2,
      imageUrl: "/images/part-kit.jpg",
    },
  ];

  for (const p of demoParts) {
    await prisma.part.upsert({
      where: { sku: p.sku },
      update: { imageUrl: p.imageUrl },
      create: p,
    });
  }

  // 4. Default Expense Categories
  const expCats = ["Staff Bills", "Snacks & Tea", "Rent", "Electricity", "Transport", "Tools & Supplies", "Other"];
  for (const name of expCats) {
    await prisma.expenseCategory.upsert({
      where: { name },
      update: {},
      create: { name, isDefault: true },
    });
  }

  // 5. Supplier
  const existingSupplier = await prisma.supplier.findFirst({ where: { name: "Bangla Moto Parts Traders" } });
  if (!existingSupplier) {
    await prisma.supplier.create({
      data: {
        name: "Bangla Moto Parts Traders",
        phone: "01811-223344",
        address: "Bangshal, Old Dhaka",
        balanceDuePaisa: 500000, // ৳5,000 payable
      },
    });
  }

  // 6. Customer & Bike
  const customer = await prisma.customer.upsert({
    where: { phone: "01911-556677" },
    update: {},
    create: {
      name: "Arif Rahman",
      phone: "01911-556677",
      address: "Mirpur 11, Dhaka",
    },
  });

  await prisma.bike.upsert({
    where: { registrationNo: "DHAKA METRO-LA-45-8821" },
    update: {},
    create: {
      customerId: customer.id,
      registrationNo: "DHAKA METRO-LA-45-8821",
      model: "Yamaha FZS V3",
      brand: "Yamaha",
      year: 2023,
    },
  });

  // 7. Landing Page Content (Services, Reviews, FAQs)
  if ((await prisma.landingService.count()) === 0) {
    await prisma.landingService.createMany({
      data: [
        {
          title: "Periodic Master Service",
          description: "Complete 25-point inspection, throttle body/carburetor cleaning, chain lube, brake check & wash.",
          startingPricePaisa: 80000,
          icon: "Wrench",
          sortOrder: 1,
        },
        {
          title: "Engine Oil & Filter Change",
          description: "Quick synthetic or semi-synthetic oil replacement with genuine oil filter & drain plug torque check.",
          startingPricePaisa: 15000,
          icon: "Droplets",
          sortOrder: 2,
        },
        {
          title: "EFI & Electrical Diagnostics",
          description: "OBD scanner check, battery load test, charging coil & wiring troubleshooting.",
          startingPricePaisa: 50000,
          icon: "Zap",
          sortOrder: 3,
        },
        {
          title: "Engine Overhaul & Rebuild",
          description: "Precision piston, valve, timing chain, and clutch plate rebuild with genuine OEM parts.",
          startingPricePaisa: 350000,
          icon: "Cog",
          sortOrder: 4,
        },
      ],
    });
  }

  if ((await prisma.review.count()) === 0) {
    await prisma.review.createMany({
      data: [
        {
          customerName: "Tanvir Hossain",
          bikeModel: "Yamaha R15 V4",
          rating: 5,
          comment: "Super clean workshop! They fixed my front fork seal and EFI issue in 2 hours with genuine parts.",
        },
        {
          customerName: "Nabil Mahmud",
          bikeModel: "Suzuki Gixxer SF",
          rating: 5,
          comment: "Transparent pricing — they give a proper printed bill for every part and labour charge.",
        },
        {
          customerName: "Sajidul Karim",
          bikeModel: "Honda CB Hornet 160R",
          rating: 5,
          comment: "Best garage in Mirpur. Booked online and my bike was taken in right on time.",
        },
      ],
    });
  }

  if ((await prisma.faqItem.count()) === 0) {
    await prisma.faqItem.createMany({
      data: [
        {
          question: "Do you use 100% genuine spare parts?",
          answer: "Yes. We stock OEM and trusted aftermarket brands like Motul, NGK, DID, and Yamaha/Honda/Suzuki genuine parts.",
          sortOrder: 1,
        },
        {
          question: "How long does a regular master service take?",
          answer: "A standard periodic service takes around 1.5 to 2 hours. Booking ahead helps us reserve a bay for you.",
          sortOrder: 2,
        },
        {
          question: "What payment methods do you accept?",
          answer: "We accept Cash, bKash, Nagad, and Debit/Credit Cards.",
          sortOrder: 3,
        },
      ],
    });
  }

  console.log("Seed completed successfully!");
  console.log("Demo logins (password: Password123!):");
  console.log("  Owner:   owner@motobae.com");
  console.log("  Manager: manager@motobae.com");
  console.log("  Staff:   staff@motobae.com");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
