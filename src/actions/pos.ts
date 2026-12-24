"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/rbac";
import { writeAuditLog } from "@/lib/audit";
import { createSaleSchema, saleReturnSchema } from "@/lib/validations/pos";
import { voidReasonSchema } from "@/lib/validations/common";

export async function createPosSale(input: unknown) {
  const user = await requireApiRole(["OWNER", "MANAGER", "STAFF"]);
  const parsed = createSaleSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid sale data" };
  }

  const data = parsed.data;

  try {
    const sale = await prisma.$transaction(async (tx) => {
      let customerId = data.customerId || null;

      if (!customerId && data.customerPhone && data.customerName) {
        const cust = await tx.customer.upsert({
          where: { phone: data.customerPhone },
          update: { name: data.customerName },
          create: {
            name: data.customerName,
            phone: data.customerPhone,
          },
        });
        customerId = cust.id;
      }

      let subtotalPaisa = 0;
      const lineItems: {
        partId: string;
        quantity: number;
        unitPricePaisa: number;
        unitCostPaisa: number;
        totalPaisa: number;
        balanceAfter: number;
      }[] = [];

      for (const item of data.items) {
        // Atomic conditional decrement prevents stock from ever going below 0
        const dec = await tx.part.updateMany({
          where: {
            id: item.partId,
            isActive: true,
            quantity: { gte: item.quantity },
          },
          data: {
            quantity: { decrement: item.quantity },
          },
        });

        const part = await tx.part.findUniqueOrThrow({
          where: { id: item.partId },
        });

        if (dec.count === 0) {
          throw new Error(
            `Insufficient stock for "${part.name}" (available: ${part.quantity})`
          );
        }

        const lineTotal = item.quantity * part.sellingPricePaisa;
        subtotalPaisa += lineTotal;

        lineItems.push({
          partId: part.id,
          quantity: item.quantity,
          unitPricePaisa: part.sellingPricePaisa,
          unitCostPaisa: part.costPricePaisa,
          totalPaisa: lineTotal,
          balanceAfter: part.quantity,
        });
      }

      const discountPaisa = Math.min(data.discountBdt, subtotalPaisa);
      const totalPaisa = subtotalPaisa - discountPaisa;
      const paidPaisa = Math.min(data.paidBdt, totalPaisa);
      const duePaisa = totalPaisa - paidPaisa;

      if (duePaisa > 0 && !customerId) {
        throw new Error("Customer name & phone are required for due sales");
      }

      const invoiceNo = `INV-${Date.now().toString().slice(-8)}`;

      const createdSale = await tx.sale.create({
        data: {
          invoiceNo,
          customerId,
          subtotalPaisa,
          discountPaisa,
          totalPaisa,
          paidPaisa,
          duePaisa,
          createdById: user.id,
          items: {
            create: lineItems.map((l) => ({
              partId: l.partId,
              quantity: l.quantity,
              unitPricePaisa: l.unitPricePaisa,
              unitCostPaisa: l.unitCostPaisa,
              totalPaisa: l.totalPaisa,
            })),
          },
        },
        include: {
          items: { include: { part: { select: { name: true, sku: true } } } },
          customer: { select: { name: true, phone: true } },
        },
      });

      for (const l of lineItems) {
        await tx.stockMovement.create({
          data: {
            partId: l.partId,
            type: "SALE_OUT",
            quantityDelta: -l.quantity,
            balanceAfter: l.balanceAfter,
            referenceType: "Sale",
            referenceId: createdSale.id,
            reason: `POS Sale ${invoiceNo}`,
            createdById: user.id,
          },
        });
      }

      if (paidPaisa > 0) {
        await tx.payment.create({
          data: {
            saleId: createdSale.id,
            customerId,
            amountPaisa: paidPaisa,
            method: data.paymentMethod,
            notes: `POS Sale ${invoiceNo}`,
            createdById: user.id,
          },
        });
      }

      await writeAuditLog({
        tx,
        userId: user.id,
        action: "SALE_CREATED",
        entityType: "Sale",
        entityId: createdSale.id,
        details: { invoiceNo, totalPaisa, paidPaisa, duePaisa },
      });

      return createdSale;
    });

    revalidatePath("/admin/pos");
    revalidatePath("/admin/inventory");
    revalidatePath("/admin");
    return {
      success: true,
      sale: {
        id: sale.id,
        invoiceNo: sale.invoiceNo,
        subtotalPaisa: sale.subtotalPaisa,
        discountPaisa: sale.discountPaisa,
        totalPaisa: sale.totalPaisa,
        paidPaisa: sale.paidPaisa,
        duePaisa: sale.duePaisa,
        createdAt: sale.createdAt.toISOString(),
        customer: sale.customer,
        items: sale.items.map((i) => ({
          name: i.part.name,
          sku: i.part.sku,
          quantity: i.quantity,
          unitPricePaisa: i.unitPricePaisa,
          totalPaisa: i.totalPaisa,
        })),
      },
    };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to complete sale" };
  }
}

export async function processSaleReturn(input: unknown) {
  const user = await requireApiRole(["OWNER", "MANAGER", "STAFF"]);
  const parsed = saleReturnSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid return data" };
  }

  const { saleId, reason, items } = parsed.data;

  try {
    await prisma.$transaction(async (tx) => {
      const sale = await tx.sale.findUniqueOrThrow({
        where: { id: saleId },
        include: { items: true },
      });

      if (sale.isVoided) {
        throw new Error("Cannot return items from a voided sale");
      }

      let refundPaisa = 0;
      const returnLines: {
        saleItemId: string;
        partId: string;
        quantity: number;
        refundPaisa: number;
      }[] = [];

      for (const reqItem of items) {
        const saleItem = sale.items.find((si) => si.id === reqItem.saleItemId);
        if (!saleItem) throw new Error("Sale item not found");

        const returnable = saleItem.quantity - saleItem.returnedQty;
        if (reqItem.quantity > returnable) {
          throw new Error(`Cannot return more than ${returnable} unit(s)`);
        }

        const lineRefund = reqItem.quantity * saleItem.unitPricePaisa;
        refundPaisa += lineRefund;

        await tx.saleItem.update({
          where: { id: saleItem.id },
          data: { returnedQty: { increment: reqItem.quantity } },
        });

        const updatedPart = await tx.part.update({
          where: { id: saleItem.partId },
          data: { quantity: { increment: reqItem.quantity } },
        });

        await tx.stockMovement.create({
          data: {
            partId: saleItem.partId,
            type: "SALE_RETURN",
            quantityDelta: reqItem.quantity,
            balanceAfter: updatedPart.quantity,
            referenceType: "Sale",
            referenceId: sale.id,
            reason: `Return on ${sale.invoiceNo}: ${reason}`,
            createdById: user.id,
          },
        });

        returnLines.push({
          saleItemId: saleItem.id,
          partId: saleItem.partId,
          quantity: reqItem.quantity,
          refundPaisa: lineRefund,
        });
      }

      const saleReturn = await tx.saleReturn.create({
        data: {
          saleId: sale.id,
          reason,
          refundPaisa,
          createdById: user.id,
          items: { create: returnLines },
        },
      });

      await tx.sale.update({
        where: { id: sale.id },
        data: { status: "PARTIAL_RETURN" },
      });

      await writeAuditLog({
        tx,
        userId: user.id,
        action: "SALE_RETURN",
        entityType: "SaleReturn",
        entityId: saleReturn.id,
        details: { saleId: sale.id, refundPaisa, reason },
      });
    });

    revalidatePath("/admin/pos");
    revalidatePath("/admin/inventory");
    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Return failed" };
  }
}

export async function voidSale(saleId: string, reasonInput: string) {
  const user = await requireApiRole(["OWNER", "MANAGER"]);
  const parsed = voidReasonSchema.safeParse({ reason: reasonInput });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Reason required" };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const sale = await tx.sale.findUniqueOrThrow({
        where: { id: saleId },
        include: { items: true },
      });

      if (sale.isVoided) {
        throw new Error("Sale is already voided");
      }

      for (const item of sale.items) {
        const remainingQty = item.quantity - item.returnedQty;
        if (remainingQty > 0) {
          const updatedPart = await tx.part.update({
            where: { id: item.partId },
            data: { quantity: { increment: remainingQty } },
          });

          await tx.stockMovement.create({
            data: {
              partId: item.partId,
              type: "SALE_RETURN",
              quantityDelta: remainingQty,
              balanceAfter: updatedPart.quantity,
              referenceType: "Sale",
              referenceId: sale.id,
              reason: `Voided ${sale.invoiceNo}: ${parsed.data.reason}`,
              createdById: user.id,
            },
          });
        }
      }

      await tx.sale.update({
        where: { id: sale.id },
        data: {
          status: "VOIDED",
          isVoided: true,
          voidReason: parsed.data.reason,
          voidedAt: new Date(),
        },
      });

      await tx.payment.updateMany({
        where: { saleId: sale.id },
        data: { isVoided: true, voidReason: `Sale voided: ${parsed.data.reason}` },
      });

      await writeAuditLog({
        tx,
        userId: user.id,
        action: "SALE_VOIDED",
        entityType: "Sale",
        entityId: sale.id,
        details: { invoiceNo: sale.invoiceNo, reason: parsed.data.reason },
      });
    });

    revalidatePath("/admin/pos");
    revalidatePath("/admin/inventory");
    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to void sale" };
  }
}
