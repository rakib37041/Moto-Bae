import { prisma } from "@/lib/prisma";
import { requireUser, ROLE_PERMISSIONS } from "@/lib/rbac";
import { PosClient } from "@/components/admin/PosClient";

export const dynamic = "force-dynamic";

export default async function PosPage() {
  const user = await requireUser();
  const perms = ROLE_PERMISSIONS[user.role];

  // Note: Never select costPricePaisa for POS / STAFF
  const [parts, customers, recentSales, settings] = await Promise.all([
    prisma.part.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        sku: true,
        barcode: true,
        sellingPricePaisa: true,
        quantity: true,
        imageUrl: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.customer.findMany({
      select: { id: true, name: true, phone: true },
      orderBy: { name: "asc" },
    }),
    prisma.sale.findMany({
      include: {
        customer: { select: { name: true } },
        items: {
          include: { part: { select: { name: true, sku: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.garageSettings.findUnique({ where: { id: "default" } }),
  ]);

  return (
    <PosClient
      parts={parts}
      customers={customers}
      recentSales={recentSales.map((s) => ({
        id: s.id,
        invoiceNo: s.invoiceNo,
        customerName: s.customer?.name ?? null,
        subtotalPaisa: s.subtotalPaisa,
        discountPaisa: s.discountPaisa,
        totalPaisa: s.totalPaisa,
        paidPaisa: s.paidPaisa,
        duePaisa: s.duePaisa,
        status: s.status,
        isVoided: s.isVoided,
        createdAt: s.createdAt.toISOString(),
        items: s.items.map((i) => ({
          id: i.id,
          partName: i.part.name,
          sku: i.part.sku,
          quantity: i.quantity,
          returnedQty: i.returnedQty,
          unitPricePaisa: i.unitPricePaisa,
          totalPaisa: i.totalPaisa,
        })),
      }))}
      garageInfo={{
        name: settings?.name || "Moto Bae Garage",
        address: settings?.address || "Dhaka, Bangladesh",
        phone: settings?.phone || "+880 1700-000000",
        header: settings?.invoiceHeader || "",
        footer: settings?.invoiceFooter || "",
      }}
      canVoid={perms.canVoidFinancials}
    />
  );
}
