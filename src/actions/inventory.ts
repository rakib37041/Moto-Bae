"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/rbac";
import { writeAuditLog } from "@/lib/audit";
import { partSchema, stockAdjustSchema } from "@/lib/validations/inventory";

export async function createOrUpdatePart(input: unknown) {
  const user = await requireApiRole(["OWNER", "MANAGER"]);
  const parsed = partSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid part data" };
  }

  const data = parsed.data;
  const models = data.compatibleModels
    ? data.compatibleModels
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean)
    : [];

  try {
    if (data.id) {
      const updated = await prisma.$transaction(async (tx) => {
        const part = await tx.part.update({
          where: { id: data.id },
          data: {
            name: data.name,
            sku: data.sku.toUpperCase(),
            barcode: data.barcode ? data.barcode.trim() : null,
            categoryId: data.categoryId,
            brand: data.brand || null,
            compatibleModels: models,
            costPricePaisa: data.costPriceBdt,
            sellingPricePaisa: data.sellingPriceBdt,
            minStockLevel: data.minStockLevel,
            imageUrl: data.imageUrl || null,
          },
        });
        await writeAuditLog({
          tx,
          userId: user.id,
          action: "PART_UPDATED",
          entityType: "Part",
          entityId: part.id,
          details: { sku: part.sku, name: part.name },
        });
        return part;
      });
      revalidatePath("/admin/inventory");
      revalidatePath(`/admin/inventory/${updated.id}`);
      return { success: true, partId: updated.id };
    } else {
      const created = await prisma.$transaction(async (tx) => {
        const part = await tx.part.create({
          data: {
            name: data.name,
            sku: data.sku.toUpperCase(),
            barcode: data.barcode ? data.barcode.trim() : null,
            categoryId: data.categoryId,
            brand: data.brand || null,
            compatibleModels: models,
            costPricePaisa: data.costPriceBdt,
            sellingPricePaisa: data.sellingPriceBdt,
            quantity: data.quantity,
            minStockLevel: data.minStockLevel,
            imageUrl: data.imageUrl || null,
          },
        });

        if (data.quantity > 0) {
          await tx.stockMovement.create({
            data: {
              partId: part.id,
              type: "ADJUSTMENT",
              quantityDelta: data.quantity,
              balanceAfter: data.quantity,
              reason: "Initial stock",
              createdById: user.id,
            },
          });
        }

        await writeAuditLog({
          tx,
          userId: user.id,
          action: "PART_CREATED",
          entityType: "Part",
          entityId: part.id,
          details: { sku: part.sku, name: part.name, initialQty: data.quantity },
        });
        return part;
      });
      revalidatePath("/admin/inventory");
      return { success: true, partId: created.id };
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to save part";
    if (msg.includes("Unique constraint")) {
      return { error: "A part with this SKU or Barcode already exists" };
    }
    return { error: msg };
  }
}

export async function adjustPartStock(input: unknown) {
  const user = await requireApiRole(["OWNER", "MANAGER"]);
  const parsed = stockAdjustSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid adjustment" };
  }

  const { partId, delta, reason } = parsed.data;

  try {
    await prisma.$transaction(async (tx) => {
      if (delta < 0) {
        const res = await tx.part.updateMany({
          where: { id: partId, quantity: { gte: Math.abs(delta) } },
          data: { quantity: { increment: delta } },
        });
        if (res.count === 0) {
          throw new Error("Insufficient stock for this adjustment");
        }
      } else {
        await tx.part.update({
          where: { id: partId },
          data: { quantity: { increment: delta } },
        });
      }

      const updated = await tx.part.findUniqueOrThrow({ where: { id: partId } });

      await tx.stockMovement.create({
        data: {
          partId,
          type: "ADJUSTMENT",
          quantityDelta: delta,
          balanceAfter: updated.quantity,
          reason,
          createdById: user.id,
        },
      });

      await writeAuditLog({
        tx,
        userId: user.id,
        action: "STOCK_ADJUSTED",
        entityType: "Part",
        entityId: partId,
        details: { delta, balanceAfter: updated.quantity, reason },
      });
    });

    revalidatePath("/admin/inventory");
    revalidatePath(`/admin/inventory/${partId}`);
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Stock adjustment failed" };
  }
}

export async function createPartCategory(name: string) {
  const user = await requireApiRole(["OWNER", "MANAGER"]);
  const clean = name.trim();
  if (clean.length < 2) return { error: "Category name too short" };
  const slug = clean
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  try {
    const cat = await prisma.partCategory.create({
      data: { name: clean, slug: slug || `cat-${Date.now()}` },
    });
    await writeAuditLog({
      userId: user.id,
      action: "CATEGORY_CREATED",
      entityType: "PartCategory",
      entityId: cat.id,
      details: { name: cat.name },
    });
    revalidatePath("/admin/inventory");
    return { success: true, category: cat };
  } catch {
    return { error: "Category already exists" };
  }
}
