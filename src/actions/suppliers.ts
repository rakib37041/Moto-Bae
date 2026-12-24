"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/rbac";
import { writeAuditLog } from "@/lib/audit";
import {
  supplierSchema,
  purchaseSchema,
  supplierPaymentSchema,
} from "@/lib/validations/inventory";

export async function createSupplier(input: unknown) {
  const user = await requireApiRole(["OWNER", "MANAGER"]);
  const parsed = supplierSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid supplier" };
  }

  const supplier = await prisma.supplier.create({
    data: {
      name: parsed.data.name,
      phone: parsed.data.phone || null,
      address: parsed.data.address || null,
      notes: parsed.data.notes || null,
    },
  });

  await writeAuditLog({
    userId: user.id,
    action: "SUPPLIER_CREATED",
    entityType: "Supplier",
    entityId: supplier.id,
    details: { name: supplier.name },
  });

  revalidatePath("/admin/suppliers");
  return { success: true, supplier };
}

export async function recordSupplierPurchase(input: unknown) {
  const user = await requireApiRole(["OWNER", "MANAGER"]);
  const parsed = purchaseSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid purchase data" };
  }

  const { supplierId, invoiceNo, paidBdt, notes, items } = parsed.data;
  const totalPaisa = items.reduce(
    (sum, item) => sum + item.quantity * item.unitCostBdt,
    0
  );
  const paidPaisa = Math.min(paidBdt, totalPaisa);
  const duePaisa = totalPaisa - paidPaisa;

  try {
    const purchase = await prisma.$transaction(async (tx) => {
      const p = await tx.purchase.create({
        data: {
          invoiceNo,
          supplierId,
          totalPaisa,
          paidPaisa,
          duePaisa,
          notes: notes || null,
          createdById: user.id,
          items: {
            create: items.map((i) => ({
              partId: i.partId,
              quantity: i.quantity,
              unitCostPaisa: i.unitCostBdt,
              totalPaisa: i.quantity * i.unitCostBdt,
            })),
          },
        },
      });

      for (const item of items) {
        const updatedPart = await tx.part.update({
          where: { id: item.partId },
          data: {
            quantity: { increment: item.quantity },
            costPricePaisa: item.unitCostBdt,
          },
        });

        await tx.stockMovement.create({
          data: {
            partId: item.partId,
            type: "PURCHASE_IN",
            quantityDelta: item.quantity,
            balanceAfter: updatedPart.quantity,
            referenceType: "Purchase",
            referenceId: p.id,
            reason: `Stock-in Invoice #${invoiceNo}`,
            createdById: user.id,
          },
        });
      }

      if (duePaisa > 0) {
        await tx.supplier.update({
          where: { id: supplierId },
          data: { balanceDuePaisa: { increment: duePaisa } },
        });
      }

      if (paidPaisa > 0) {
        await tx.supplierPayment.create({
          data: {
            supplierId,
            purchaseId: p.id,
            amountPaisa: paidPaisa,
            method: "CASH",
            notes: `Initial payment for #${invoiceNo}`,
            createdById: user.id,
          },
        });
      }

      await writeAuditLog({
        tx,
        userId: user.id,
        action: "PURCHASE_RECORDED",
        entityType: "Purchase",
        entityId: p.id,
        details: { invoiceNo, totalPaisa, paidPaisa, duePaisa },
      });

      return p;
    });

    revalidatePath("/admin/suppliers");
    revalidatePath("/admin/inventory");
    return { success: true, purchaseId: purchase.id };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Purchase failed";
    if (msg.includes("Unique constraint")) {
      return { error: "Purchase invoice number already exists" };
    }
    return { error: msg };
  }
}

export async function paySupplier(input: unknown) {
  const user = await requireApiRole(["OWNER", "MANAGER"]);
  const parsed = supplierPaymentSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid payment" };
  }

  const { supplierId, amountBdt, method, notes } = parsed.data;

  try {
    await prisma.$transaction(async (tx) => {
      const supplier = await tx.supplier.findUniqueOrThrow({
        where: { id: supplierId },
      });
      const newBalance = Math.max(0, supplier.balanceDuePaisa - amountBdt);

      await tx.supplier.update({
        where: { id: supplierId },
        data: { balanceDuePaisa: newBalance },
      });

      const payment = await tx.supplierPayment.create({
        data: {
          supplierId,
          amountPaisa: amountBdt,
          method,
          notes: notes || null,
          createdById: user.id,
        },
      });

      await writeAuditLog({
        tx,
        userId: user.id,
        action: "SUPPLIER_PAYMENT",
        entityType: "SupplierPayment",
        entityId: payment.id,
        details: { supplierId, amountPaisa: amountBdt, method },
      });
    });

    revalidatePath("/admin/suppliers");
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Payment failed" };
  }
}
