import { prisma } from "@/lib/prisma";
import { toDhakaDateString } from "@/lib/timezone";
import { getCurrentUser } from "@/lib/rbac";
import { LandingClient } from "@/components/public/LandingClient";

export const dynamic = "force-dynamic";

export default async function PublicLandingPage() {
  const [currentUser, settings, services, parts, categories, gallery, reviews, faqs] =
    await Promise.all([
      getCurrentUser(),
      prisma.garageSettings.findUnique({ where: { id: "default" } }),
      prisma.landingService.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      }),
      // Strictly select public fields only — NEVER expose costPricePaisa or exact quantity!
      prisma.part.findMany({
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          brand: true,
          categoryId: true,
          category: { select: { name: true } },
          compatibleModels: true,
          sellingPricePaisa: true,
          quantity: true,
          imageUrl: true,
        },
        orderBy: { name: "asc" },
      }),
      prisma.partCategory.findMany({
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
      prisma.galleryItem.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.review.findMany({ where: { isActive: true } }),
      prisma.faqItem.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      }),
    ]);

  const garage = {
    name: settings?.name ?? "Moto Bae Garage",
    tagline: settings?.tagline ?? "Precision Motorcycle Care & Genuine Spare Parts",
    address: settings?.address ?? "Dhaka, Bangladesh",
    phone: settings?.phone ?? "+880 1711-000000",
    whatsapp: settings?.whatsapp ?? "8801711000000",
    openingHours: settings?.openingHours ?? "Sat - Thu: 9:00 AM - 9:00 PM",
    mapEmbedUrl: settings?.mapEmbedUrl ?? null,
    aboutText:
      settings?.aboutText ??
      "Trusted motorcycle diagnostics, servicing, and genuine spare parts.",
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AutoRepair",
    name: garage.name,
    description: garage.aboutText,
    telephone: garage.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: garage.address,
      addressCountry: "BD",
    },
    openingHours: garage.openingHours,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingClient
        currentUser={
          currentUser
            ? {
                name: currentUser.name,
                email: currentUser.email,
                role: currentUser.role,
              }
            : null
        }
        settings={garage}
        services={services}
        parts={parts.map((p) => ({
          id: p.id,
          name: p.name,
          brand: p.brand,
          categoryId: p.categoryId,
          categoryName: p.category.name,
          compatibleModels: p.compatibleModels,
          sellingPricePaisa: p.sellingPricePaisa,
          inStock: p.quantity > 0,
          imageUrl: p.imageUrl,
        }))}
        categories={categories}
        gallery={gallery}
        reviews={reviews}
        faqs={faqs}
        todayStr={toDhakaDateString()}
      />
    </>
  );
}
