import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser, ROLE_PERMISSIONS } from "@/lib/rbac";
import { JobDetailClient } from "@/components/admin/JobDetailClient";

export const dynamic = "force-dynamic";

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const perms = ROLE_PERMISSIONS[user.role];
  const { id } = await params;

  const [job, parts, mechanics, settings, revertRequests] = await Promise.all([
    prisma.serviceJob.findUnique({
      where: { id },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        bike: { select: { registrationNo: true, model: true } },
        parts: { include: { part: { select: { name: true, sku: true } } } },
        payments: { where: { isVoided: false }, orderBy: { createdAt: "desc" } },
      },
    }),
    prisma.part.findMany({
      where: { isActive: true, quantity: { gt: 0 } },
      select: { id: true, name: true, sku: true, sellingPricePaisa: true, quantity: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.garageSettings.findUnique({ where: { id: "default" } }),
    prisma.jobRevertRequest.findMany({
      where: { jobId: id },
      include: {
        requestedBy: { select: { name: true } },
        reviewedBy: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  if (!job) notFound();

  return (
    <JobDetailClient
      job={{
        id: job.id,
        jobNo: job.jobNo,
        status: job.status,
        isVoided: job.isVoided,
        problem: job.problem,
        mileage: job.mileage,
        notes: job.notes,
        assignedMechanicId: job.assignedMechanicId,
        labourChargePaisa: job.labourChargePaisa,
        partsTotalPaisa: job.partsTotalPaisa,
        discountPaisa: job.discountPaisa,
        totalPaisa: job.totalPaisa,
        paidPaisa: job.paidPaisa,
        duePaisa: job.duePaisa,
        createdAt: job.createdAt.toISOString(),
        customer: job.customer,
        bike: job.bike,
        parts: job.parts.map((p) => ({
          id: p.id,
          partName: p.part.name,
          sku: p.part.sku,
          quantity: p.quantity,
          unitPricePaisa: p.unitPricePaisa,
          totalPaisa: p.totalPaisa,
        })),
        payments: job.payments.map((pay) => ({
          id: pay.id,
          amountPaisa: pay.amountPaisa,
          method: pay.method,
          createdAt: pay.createdAt.toISOString(),
        })),
      }}
      availableParts={parts}
      mechanics={mechanics}
      garageInfo={{
        name: settings?.name || "Moto Bae Garage",
        address: settings?.address || "Dhaka, Bangladesh",
        phone: settings?.phone || "+880 1700-000000",
        header: settings?.invoiceHeader || "",
        footer: settings?.invoiceFooter || "",
      }}
      canVoid={perms.canVoidFinancials}
      userRole={user.role}
      revertRequests={revertRequests.map((r) => ({
        id: r.id,
        fromStatus: r.fromStatus,
        toStatus: r.toStatus,
        note: r.note,
        status: r.status,
        requestedByName: r.requestedBy.name,
        reviewedByName: r.reviewedBy?.name ?? null,
        reviewNote: r.reviewNote,
        createdAt: r.createdAt.toISOString(),
      }))}
    />
  );
}
