"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/rbac";
import { writeAuditLog } from "@/lib/audit";
import {
  createJobSchema,
  addJobPartSchema,
  jobPaymentSchema,
  dueCollectionSchema,
} from "@/lib/validations/jobs";
import { voidReasonSchema } from "@/lib/validations/common";
import type { JobStatus } from "@/generated/prisma/client";

export async function createServiceJob(input: unknown) {
  const user = await requireApiRole(["OWNER", "MANAGER", "STAFF"]);
  const parsed = createJobSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid job data" };
  }

  const d = parsed.data;
  const regUpper = d.registrationNo.toUpperCase();

  try {
    const job = await prisma.$transaction(async (tx) => {
      const customer = await tx.customer.upsert({
        where: { phone: d.customerPhone },
        update: { name: d.customerName },
        create: { name: d.customerName, phone: d.customerPhone },
      });

      const bike = await tx.bike.upsert({
        where: { registrationNo: regUpper },
        update: { model: d.bikeModel, customerId: customer.id },
        create: {
          customerId: customer.id,
          registrationNo: regUpper,
          model: d.bikeModel,
        },
      });

      const jobNo = `JOB-${Date.now().toString().slice(-7)}`;
      const created = await tx.serviceJob.create({
        data: {
          jobNo,
          customerId: customer.id,
          bikeId: bike.id,
          mileage: d.mileage ?? null,
          problem: d.problem,
          assignedMechanicId: d.assignedMechanicId || null,
          labourChargePaisa: d.labourChargeBdt,
          totalPaisa: d.labourChargeBdt,
          duePaisa: d.labourChargeBdt,
          createdById: user.id,
        },
      });

      if (d.bookingId) {
        await tx.booking.update({
          where: { id: d.bookingId },
          data: { status: "CONVERTED", convertedJobId: created.id },
        });
      }

      await writeAuditLog({
        tx,
        userId: user.id,
        action: "JOB_CREATED",
        entityType: "ServiceJob",
        entityId: created.id,
        details: { jobNo, registrationNo: regUpper },
      });

      return created;
    });

    revalidatePath("/admin/jobs");
    revalidatePath("/admin/daily-service");
    revalidatePath("/admin");
    return { success: true, jobId: job.id };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to create job" };
  }
}

export async function addPartToJob(input: unknown) {
  const user = await requireApiRole(["OWNER", "MANAGER", "STAFF"]);
  const parsed = addJobPartSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid input" };
  }

  const { jobId, partId, quantity } = parsed.data;

  try {
    await prisma.$transaction(async (tx) => {
      const job = await tx.serviceJob.findUniqueOrThrow({ where: { id: jobId } });
      if (job.isVoided) throw new Error("Cannot modify a voided job");

      const dec = await tx.part.updateMany({
        where: { id: partId, isActive: true, quantity: { gte: quantity } },
        data: { quantity: { decrement: quantity } },
      });

      const part = await tx.part.findUniqueOrThrow({ where: { id: partId } });
      if (dec.count === 0) {
        throw new Error(`Insufficient stock for "${part.name}" (available: ${part.quantity})`);
      }

      const lineTotal = quantity * part.sellingPricePaisa;

      await tx.serviceJobPart.create({
        data: {
          jobId,
          partId,
          quantity,
          unitPricePaisa: part.sellingPricePaisa,
          unitCostPaisa: part.costPricePaisa,
          totalPaisa: lineTotal,
        },
      });

      await tx.stockMovement.create({
        data: {
          partId,
          type: "JOB_OUT",
          quantityDelta: -quantity,
          balanceAfter: part.quantity,
          referenceType: "ServiceJob",
          referenceId: jobId,
          reason: `Used in ${job.jobNo}`,
          createdById: user.id,
        },
      });

      const partsTotalPaisa = job.partsTotalPaisa + lineTotal;
      const totalPaisa = Math.max(
        0,
        partsTotalPaisa + job.labourChargePaisa - job.discountPaisa
      );
      const duePaisa = Math.max(0, totalPaisa - job.paidPaisa);

      await tx.serviceJob.update({
        where: { id: jobId },
        data: { partsTotalPaisa, totalPaisa, duePaisa },
      });
    });

    revalidatePath(`/admin/jobs/${jobId}`);
    revalidatePath("/admin/inventory");
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to add part" };
  }
}

export async function removePartFromJob(jobPartId: string) {
  const user = await requireApiRole(["OWNER", "MANAGER", "STAFF"]);

  try {
    const jobId = await prisma.$transaction(async (tx) => {
      const jp = await tx.serviceJobPart.findUniqueOrThrow({
        where: { id: jobPartId },
        include: { job: true },
      });

      if (jp.job.isVoided) throw new Error("Cannot modify a voided job");

      await tx.serviceJobPart.delete({ where: { id: jobPartId } });

      const updatedPart = await tx.part.update({
        where: { id: jp.partId },
        data: { quantity: { increment: jp.quantity } },
      });

      await tx.stockMovement.create({
        data: {
          partId: jp.partId,
          type: "JOB_RETURN",
          quantityDelta: jp.quantity,
          balanceAfter: updatedPart.quantity,
          referenceType: "ServiceJob",
          referenceId: jp.jobId,
          reason: `Removed from ${jp.job.jobNo}`,
          createdById: user.id,
        },
      });

      const partsTotalPaisa = Math.max(0, jp.job.partsTotalPaisa - jp.totalPaisa);
      const totalPaisa = Math.max(
        0,
        partsTotalPaisa + jp.job.labourChargePaisa - jp.job.discountPaisa
      );
      const duePaisa = Math.max(0, totalPaisa - jp.job.paidPaisa);

      await tx.serviceJob.update({
        where: { id: jp.jobId },
        data: { partsTotalPaisa, totalPaisa, duePaisa },
      });

      return jp.jobId;
    });

    revalidatePath(`/admin/jobs/${jobId}`);
    revalidatePath("/admin/inventory");
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to remove part" };
  }
}

const JOB_STATUS_ORDER: Record<string, number> = {
  WAITING: 0,
  IN_PROGRESS: 1,
  READY: 2,
  DELIVERED: 3,
};

export async function updateJobDetails(params: {
  jobId: string;
  status?: JobStatus;
  assignedMechanicId?: string | null;
  labourChargeBdt?: string | number;
  discountBdt?: string | number;
  notes?: string;
  revertNote?: string;
}) {
  const user = await requireApiRole(["OWNER", "MANAGER", "STAFF"]);

  try {
    await prisma.$transaction(async (tx) => {
      const job = await tx.serviceJob.findUniqueOrThrow({
        where: { id: params.jobId },
      });
      if (job.isVoided) throw new Error("Job is voided");

      if (params.status && params.status !== job.status) {
        const currIdx = JOB_STATUS_ORDER[job.status] ?? 0;
        const nextIdx = JOB_STATUS_ORDER[params.status] ?? 0;
        if (nextIdx < currIdx && user.role !== "OWNER") {
          throw new Error(
            "Only the Owner can revert to a previous status. Please submit a revert request."
          );
        }
      }

      const labourChargePaisa =
        params.labourChargeBdt !== undefined
          ? Math.round(Number(params.labourChargeBdt) * 100)
          : job.labourChargePaisa;
      const discountPaisa =
        params.discountBdt !== undefined
          ? Math.round(Number(params.discountBdt) * 100)
          : job.discountPaisa;

      const totalPaisa = Math.max(
        0,
        job.partsTotalPaisa + labourChargePaisa - discountPaisa
      );
      const duePaisa = Math.max(0, totalPaisa - job.paidPaisa);

      const newStatus = params.status ?? job.status;
      const deliveredAt =
        newStatus === "DELIVERED" && !job.deliveredAt
          ? new Date()
          : job.deliveredAt;

      await tx.serviceJob.update({
        where: { id: job.id },
        data: {
          status: newStatus,
          assignedMechanicId:
            params.assignedMechanicId !== undefined
              ? params.assignedMechanicId || null
              : job.assignedMechanicId,
          labourChargePaisa,
          discountPaisa,
          totalPaisa,
          duePaisa,
          notes: params.notes !== undefined ? params.notes : job.notes,
          deliveredAt,
        },
      });

      await writeAuditLog({
        tx,
        userId: user.id,
        action: "JOB_UPDATED",
        entityType: "ServiceJob",
        entityId: job.id,
        details: {
          fromStatus: job.status,
          status: newStatus,
          labourChargePaisa,
          discountPaisa,
          ...(params.revertNote ? { revertNote: params.revertNote } : {}),
        },
      });
    });

    revalidatePath(`/admin/jobs/${params.jobId}`);
    revalidatePath("/admin/jobs");
    revalidatePath("/admin/daily-service");
    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to update job" };
  }
}

export async function recordJobPayment(input: unknown) {
  const user = await requireApiRole(["OWNER", "MANAGER", "STAFF"]);
  const parsed = jobPaymentSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid payment" };
  }

  const { jobId, amountBdt, method, notes } = parsed.data;

  try {
    await prisma.$transaction(async (tx) => {
      const job = await tx.serviceJob.findUniqueOrThrow({ where: { id: jobId } });
      if (job.isVoided) throw new Error("Job is voided");

      const paidPaisa = job.paidPaisa + amountBdt;
      const duePaisa = Math.max(0, job.totalPaisa - paidPaisa);

      await tx.serviceJob.update({
        where: { id: jobId },
        data: { paidPaisa, duePaisa },
      });

      const payment = await tx.payment.create({
        data: {
          jobId,
          customerId: job.customerId,
          amountPaisa: amountBdt,
          method,
          notes: notes || `Payment for ${job.jobNo}`,
          createdById: user.id,
        },
      });

      await writeAuditLog({
        tx,
        userId: user.id,
        action: "JOB_PAYMENT",
        entityType: "Payment",
        entityId: payment.id,
        details: { jobId, amountPaisa: amountBdt, method },
      });
    });

    revalidatePath(`/admin/jobs/${jobId}`);
    revalidatePath("/admin/customers");
    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Payment failed" };
  }
}

export async function voidServiceJob(jobId: string, reasonInput: string) {
  const user = await requireApiRole(["OWNER", "MANAGER"]);
  const parsed = voidReasonSchema.safeParse({ reason: reasonInput });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Reason required" };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const job = await tx.serviceJob.findUniqueOrThrow({
        where: { id: jobId },
        include: { parts: true },
      });
      if (job.isVoided) throw new Error("Already voided");

      for (const p of job.parts) {
        const updated = await tx.part.update({
          where: { id: p.partId },
          data: { quantity: { increment: p.quantity } },
        });
        await tx.stockMovement.create({
          data: {
            partId: p.partId,
            type: "JOB_RETURN",
            quantityDelta: p.quantity,
            balanceAfter: updated.quantity,
            referenceType: "ServiceJob",
            referenceId: job.id,
            reason: `Voided ${job.jobNo}: ${parsed.data.reason}`,
            createdById: user.id,
          },
        });
      }

      await tx.serviceJob.update({
        where: { id: job.id },
        data: {
          status: "VOIDED",
          isVoided: true,
          voidReason: parsed.data.reason,
          voidedAt: new Date(),
        },
      });

      await tx.payment.updateMany({
        where: { jobId: job.id },
        data: { isVoided: true, voidReason: `Job voided: ${parsed.data.reason}` },
      });

      await writeAuditLog({
        tx,
        userId: user.id,
        action: "JOB_VOIDED",
        entityType: "ServiceJob",
        entityId: job.id,
        details: { jobNo: job.jobNo, reason: parsed.data.reason },
      });
    });

    revalidatePath(`/admin/jobs/${jobId}`);
    revalidatePath("/admin/jobs");
    revalidatePath("/admin/inventory");
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to void job" };
  }
}

export async function collectCustomerDue(input: unknown) {
  const user = await requireApiRole(["OWNER", "MANAGER", "STAFF"]);
  const parsed = dueCollectionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid due collection" };
  }

  const { customerId, targetType, targetId, amountBdt, method, notes } = parsed.data;

  try {
    await prisma.$transaction(async (tx) => {
      if (targetType === "SALE") {
        const sale = await tx.sale.findUniqueOrThrow({ where: { id: targetId } });
        const paidPaisa = sale.paidPaisa + amountBdt;
        const duePaisa = Math.max(0, sale.totalPaisa - paidPaisa);
        await tx.sale.update({
          where: { id: targetId },
          data: { paidPaisa, duePaisa },
        });
        await tx.payment.create({
          data: {
            saleId: targetId,
            customerId,
            amountPaisa: amountBdt,
            method,
            notes: notes || `Due collection for ${sale.invoiceNo}`,
            createdById: user.id,
          },
        });
      } else {
        const job = await tx.serviceJob.findUniqueOrThrow({ where: { id: targetId } });
        const paidPaisa = job.paidPaisa + amountBdt;
        const duePaisa = Math.max(0, job.totalPaisa - paidPaisa);
        await tx.serviceJob.update({
          where: { id: targetId },
          data: { paidPaisa, duePaisa },
        });
        await tx.payment.create({
          data: {
            jobId: targetId,
            customerId,
            amountPaisa: amountBdt,
            method,
            notes: notes || `Due collection for ${job.jobNo}`,
            createdById: user.id,
          },
        });
      }

      await writeAuditLog({
        tx,
        userId: user.id,
        action: "DUE_COLLECTED",
        entityType: "Customer",
        entityId: customerId,
        details: { targetType, targetId, amountPaisa: amountBdt, method },
      });
    });

    revalidatePath(`/admin/customers/${customerId}`);
    revalidatePath("/admin/customers");
    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to collect due" };
  }
}

export async function updateBookingStatus(
  bookingId: string,
  status: "CONFIRMED" | "CANCELLED"
) {
  await requireApiRole(["OWNER", "MANAGER", "STAFF"]);
  await prisma.booking.update({
    where: { id: bookingId },
    data: { status },
  });
  revalidatePath("/admin/daily-service");
  return { success: true };
}

export async function requestJobStatusRevert(params: {
  jobId: string;
  toStatus: "WAITING" | "IN_PROGRESS" | "READY";
  note?: string;
}) {
  const user = await requireApiRole(["OWNER", "MANAGER", "STAFF"]);

  try {
    const job = await prisma.serviceJob.findUniqueOrThrow({
      where: { id: params.jobId },
    });
    if (job.isVoided) return { error: "Job is voided" };

    const currIdx = JOB_STATUS_ORDER[job.status] ?? 0;
    const targetIdx = JOB_STATUS_ORDER[params.toStatus] ?? 0;
    if (targetIdx >= currIdx) {
      return { error: "Selected status is not a previous status" };
    }

    const existing = await prisma.jobRevertRequest.findFirst({
      where: { jobId: job.id, status: "PENDING" },
    });
    if (existing) {
      return { error: "A revert request is already pending Owner approval" };
    }

    const req = await prisma.jobRevertRequest.create({
      data: {
        jobId: job.id,
        fromStatus: job.status,
        toStatus: params.toStatus,
        note: params.note?.trim() || null,
        requestedById: user.id,
      },
    });

    await writeAuditLog({
      userId: user.id,
      action: "JOB_REVERT_REQUESTED",
      entityType: "JobRevertRequest",
      entityId: req.id,
      details: {
        jobNo: job.jobNo,
        fromStatus: job.status,
        toStatus: params.toStatus,
        note: params.note?.trim() || null,
      },
    });

    revalidatePath(`/admin/jobs/${job.id}`);
    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to submit request" };
  }
}

export async function reviewJobRevertRequest(params: {
  requestId: string;
  decision: "APPROVED" | "REJECTED";
  reviewNote?: string;
}) {
  const owner = await requireApiRole(["OWNER"]);

  try {
    const jobId = await prisma.$transaction(async (tx) => {
      const req = await tx.jobRevertRequest.findUniqueOrThrow({
        where: { id: params.requestId },
        include: { job: true },
      });
      if (req.status !== "PENDING") {
        throw new Error("This request has already been reviewed");
      }

      await tx.jobRevertRequest.update({
        where: { id: req.id },
        data: {
          status: params.decision,
          reviewedById: owner.id,
          reviewNote: params.reviewNote?.trim() || null,
          reviewedAt: new Date(),
        },
      });

      if (params.decision === "APPROVED") {
        await tx.serviceJob.update({
          where: { id: req.jobId },
          data: {
            status: req.toStatus,
            deliveredAt: req.toStatus === "DELIVERED" ? req.job.deliveredAt : null,
          },
        });
      }

      await writeAuditLog({
        tx,
        userId: owner.id,
        action: `JOB_REVERT_${params.decision}`,
        entityType: "JobRevertRequest",
        entityId: req.id,
        details: {
          jobNo: req.job.jobNo,
          fromStatus: req.fromStatus,
          toStatus: req.toStatus,
          reviewNote: params.reviewNote?.trim() || null,
        },
      });

      return req.jobId;
    });

    revalidatePath(`/admin/jobs/${jobId}`);
    revalidatePath("/admin/jobs");
    revalidatePath("/admin/daily-service");
    revalidatePath("/admin");
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to review request" };
  }
}
