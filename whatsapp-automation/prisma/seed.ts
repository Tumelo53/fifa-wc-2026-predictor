import { PrismaClient } from "@prisma/client";
import { encryptSecret } from "../src/lib/crypto.js";

const prisma = new PrismaClient();

/**
 * Demo tenant so a fresh clone has something to talk to.
 * PHONE_NUMBER_ID and DEMO_ACCESS_TOKEN come from the Meta app dashboard.
 */
async function main() {
  const encryptionKey = process.env.APP_ENCRYPTION_KEY;
  if (!encryptionKey) throw new Error("APP_ENCRYPTION_KEY is required to seed");

  const accessToken = process.env.DEMO_ACCESS_TOKEN;

  const business = await prisma.business.upsert({
    where: { slug: "bella-hair" },
    update: {},
    create: {
      name: "Bella Hair Studio",
      slug: "bella-hair",
      timezone: "Africa/Johannesburg",
      phoneNumberId: process.env.PHONE_NUMBER_ID ?? "demo-phone-number-id",
      greeting:
        "Hi! You've reached Bella Hair Studio in Braamfontein. " +
        "We're open Tue–Sat and we take card, cash and SnapScan.",
      handoffNumber: process.env.HANDOFF_NUMBER,
      ...(accessToken ? { accessTokenEnc: encryptSecret(accessToken, encryptionKey) } : {}),
    },
  });

  await prisma.faqEntry.deleteMany({ where: { businessId: business.id } });
  await prisma.faqEntry.createMany({
    data: [
      {
        businessId: business.id,
        question: "What are your opening hours?",
        answer: "We're open Tuesday to Friday 09:00–18:00, and Saturday 08:00–15:00. Closed Sunday and Monday.",
        keywords: ["hours", "open", "closing", "time"],
      },
      {
        businessId: business.id,
        question: "Where are you located?",
        answer: "42 Juta Street, Braamfontein, Johannesburg. There's paid parking right next door.",
        keywords: ["where", "address", "location", "directions", "parking"],
      },
      {
        businessId: business.id,
        question: "How much is a cut?",
        answer: "A ladies' cut and blow-dry is R450. A gents' cut is R220. Braiding is quoted on the day.",
        keywords: ["price", "cost", "how much", "rate"],
      },
      {
        businessId: business.id,
        question: "Do you take walk-ins?",
        answer: "We do, but Saturdays fill up fast — booking here on WhatsApp is safest.",
        keywords: ["walk in", "walkin", "booking", "appointment"],
      },
    ],
  });

  await prisma.service.deleteMany({ where: { businessId: business.id } });
  await prisma.service.createMany({
    data: [
      { businessId: business.id, name: "Ladies cut & blow-dry", durationMin: 60, priceCents: 45_000 },
      { businessId: business.id, name: "Gents cut", durationMin: 30, priceCents: 22_000 },
      { businessId: business.id, name: "Colour & treatment", durationMin: 120, priceCents: 95_000 },
    ],
  });

  await prisma.businessHour.deleteMany({ where: { businessId: business.id } });
  await prisma.businessHour.createMany({
    data: [
      // Tue–Fri 09:00–18:00, Sat 08:00–15:00.
      { businessId: business.id, dayOfWeek: 2, openMinute: 540, closeMinute: 1080 },
      { businessId: business.id, dayOfWeek: 3, openMinute: 540, closeMinute: 1080 },
      { businessId: business.id, dayOfWeek: 4, openMinute: 540, closeMinute: 1080 },
      { businessId: business.id, dayOfWeek: 5, openMinute: 540, closeMinute: 1080 },
      { businessId: business.id, dayOfWeek: 6, openMinute: 480, closeMinute: 900 },
    ],
  });

  for (const product of [
    { sku: "SHMP-01", name: "Argan repair shampoo", priceCents: 18_000, stock: 24 },
    { sku: "COND-01", name: "Argan repair conditioner", priceCents: 19_000, stock: 18 },
    { sku: "OIL-01", name: "Hair oil 50ml", priceCents: 12_500, stock: 40 },
    { sku: "BONNET-01", name: "Satin bonnet", priceCents: 9_000, stock: null },
  ]) {
    await prisma.product.upsert({
      where: { businessId_sku: { businessId: business.id, sku: product.sku } },
      update: product,
      create: { ...product, businessId: business.id },
    });
  }

  console.log(`Seeded ${business.name} (${business.id})`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
