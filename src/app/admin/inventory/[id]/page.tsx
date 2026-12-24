import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { PartDetailClient } from "@/components/admin/PartDetailClient";

export const dynamic = "force-dynamic";

export default async function PartDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(["OWNER", "MANAGER"]);
  const { id } = await params;

  const [part, categories, movements] = await Promise.all([
    prisma.part.findUnique({ where: { id } }),
    prisma.partCategory.findMany({ orderBy: { name: "asc" } }),
    prisma.stockMovement.findMany({
      where: { partId: id },
      include: { createdBy: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  if (!part) notFound();

  return (
    <PartDetailClient
      part={part}
      categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      movements={movements.map((m) => ({
        id: m.id,
        type: m.type,
        quantityDelta: m.quantityDelta,
        balanceAfter: m.balanceAfter,
        reason: m.reason,
        createdByName: m.createdBy.name,
        createdAt: m.createdAt.toISOString(),
      }))}
    />
  );
}
