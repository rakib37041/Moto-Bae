import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { InventoryClient } from "@/components/admin/InventoryClient";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  await requireRole(["OWNER", "MANAGER"]);

  const [parts, categories] = await Promise.all([
    prisma.part.findMany({
      where: { isActive: true },
      include: { category: true },
      orderBy: { name: "asc" },
    }),
    prisma.partCategory.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <InventoryClient
      parts={parts.map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        barcode: p.barcode,
        categoryId: p.categoryId,
        categoryName: p.category.name,
        brand: p.brand,
        compatibleModels: p.compatibleModels,
        costPricePaisa: p.costPricePaisa,
        sellingPricePaisa: p.sellingPricePaisa,
        quantity: p.quantity,
        minStockLevel: p.minStockLevel,
        imageUrl: p.imageUrl,
      }))}
      categories={categories.map((c) => ({ id: c.id, name: c.name }))}
    />
  );
}
