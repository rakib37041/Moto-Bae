import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { StaffClient } from "@/components/admin/StaffClient";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  await requireRole(["OWNER"]);

  const [users, payments] = await Promise.all([
    prisma.user.findMany({
      where: { isActive: true },
      include: {
        assignedJobs: {
          where: { isVoided: false, status: "DELIVERED" },
          select: { id: true },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.staffPayment.findMany({
      where: { isVoided: false },
      include: { user: { select: { name: true } } },
      orderBy: { paymentDate: "desc" },
      take: 50,
    }),
  ]);

  return (
    <StaffClient
      staff={users.map((u) => ({
        id: u.id,
        name: u.name,
        role: u.role,
        phone: u.phone,
        baseSalaryPaisa: u.baseSalaryPaisa,
        jobsCompleted: u.assignedJobs.length,
      }))}
      payments={payments.map((p) => ({
        id: p.id,
        staffName: p.user.name,
        type: p.type,
        amountPaisa: p.amountPaisa,
        method: p.method,
        notes: p.notes,
        paymentDate: p.paymentDate.toISOString(),
      }))}
    />
  );
}
