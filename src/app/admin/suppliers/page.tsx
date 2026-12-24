import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { SuppliersClient } from "@/components/admin/SuppliersClient";

export const dynamic = "force-dynamic";

export default async function SuppliersPage() {
  await requireRole(["OWNER", "MANAGER"]);

  const [suppliers, parts, purchases] = await Promise.all([
    prisma.supplier.findMany({ orderBy: { name: "asc" } }),
    prisma.part.findMany({
      where: { isActive: true },
      select: { id: true, name: true, sku: true, costPricePaisa: true },
      orderBy: { name: "asc" },
    }),
    prisma.purchase.findMany({
      where: { isVoided: false },
      include: { supplier: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  return (
    <SuppliersClient
      suppliers={suppliers}
      parts={parts}
      purchases={purchases.map((p) => ({
        id: p.id,
        invoiceNo: p.invoiceNo,
        supplierName: p.supplier.name,
        totalPaisa: p.totalPaisa,
        paidPaisa: p.paidPaisa,
        duePaisa: p.duePaisa,
        createdAt: p.createdAt.toISOString(),
      }))}
    />
  );
}
