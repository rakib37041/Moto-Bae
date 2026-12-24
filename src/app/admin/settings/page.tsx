import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { SettingsClient } from "@/components/admin/SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  await requireRole(["OWNER"]);

  const [settings, users] = await Promise.all([
    prisma.garageSettings.findUnique({ where: { id: "default" } }),
    prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true, email: true, role: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <SettingsClient
      settings={{
        name: settings?.name ?? "Moto Bae Garage",
        tagline: settings?.tagline ?? "Expert Motorcycle Service & Genuine Parts",
        address: settings?.address ?? "Dhaka, Bangladesh",
        phone: settings?.phone ?? "+880 1700-000000",
        whatsapp: settings?.whatsapp ?? "8801700000000",
        openingHours: settings?.openingHours ?? "Sat - Thu: 9:00 AM - 9:00 PM",
        accentColor: settings?.accentColor ?? "#F97316",
        invoiceHeader: settings?.invoiceHeader ?? "",
        invoiceFooter: settings?.invoiceFooter ?? "",
        aboutText: settings?.aboutText ?? "",
      }}
      users={users}
    />
  );
}
