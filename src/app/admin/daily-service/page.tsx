import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/rbac";
import { getDhakaDayRange } from "@/lib/timezone";
import { DailyServiceClient } from "@/components/admin/DailyServiceClient";

export const dynamic = "force-dynamic";

export default async function DailyServicePage() {
  await requireUser();
  const { start, end } = getDhakaDayRange();

  const [jobs, bookings] = await Promise.all([
    prisma.serviceJob.findMany({
      where: {
        isVoided: false,
        OR: [
          { status: { in: ["WAITING", "IN_PROGRESS", "READY"] } },
          { createdAt: { gte: start, lt: end } },
        ],
      },
      include: {
        customer: { select: { name: true, phone: true } },
        bike: { select: { model: true, registrationNo: true } },
        assignedMechanic: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.booking.findMany({
      where: { status: { in: ["PENDING", "CONFIRMED"] } },
      orderBy: { preferredDate: "asc" },
    }),
  ]);

  return (
    <DailyServiceClient
      jobs={jobs.map((j) => ({
        id: j.id,
        jobNo: j.jobNo,
        status: j.status,
        customerName: j.customer.name,
        customerPhone: j.customer.phone,
        bikeModel: j.bike.model,
        registrationNo: j.bike.registrationNo,
        mechanicName: j.assignedMechanic?.name ?? null,
        totalPaisa: j.totalPaisa,
        createdAt: j.createdAt.toISOString(),
      }))}
      bookings={bookings.map((b) => ({
        id: b.id,
        name: b.name,
        phone: b.phone,
        bikeModel: b.bikeModel,
        problem: b.problem,
        preferredDate: b.preferredDate.toISOString(),
        status: b.status,
      }))}
    />
  );
}
