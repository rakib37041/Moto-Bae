import { redirect } from "next/navigation";
import { requireUser, ROLE_PERMISSIONS } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  if (user.role === "CUSTOMER") {
    redirect("/portal");
  }

  const perms = ROLE_PERMISSIONS[user.role];

  const [settings, pendingReverts, pendingBookings, lowStockRaw] =
    await Promise.all([
      prisma.garageSettings.findUnique({
        where: { id: "default" },
        select: { name: true },
      }),
      user.role === "OWNER"
        ? prisma.jobRevertRequest.findMany({
            where: { status: "PENDING" },
            include: {
              job: { select: { id: true, jobNo: true } },
              requestedBy: { select: { name: true } },
            },
            orderBy: { createdAt: "desc" },
            take: 10,
          })
        : Promise.resolve([]),
      prisma.booking.findMany({
        where: { status: "PENDING" },
        select: { id: true, name: true, bikeModel: true, preferredDate: true },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
      perms.canManageInventory
        ? prisma.part.findMany({
            where: { isActive: true },
            select: { id: true, name: true, quantity: true, minStockLevel: true },
            orderBy: { quantity: "asc" },
            take: 50,
          })
        : Promise.resolve([]),
    ]);

  const lowStock = lowStockRaw
    .filter((p) => p.quantity <= p.minStockLevel)
    .slice(0, 8);

  return (
    <AdminShell
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      }}
      garageName={settings?.name || "Moto Bae Garage"}
      notifications={{
        reverts: pendingReverts.map((r) => ({
          id: r.id,
          jobId: r.job.id,
          jobNo: r.job.jobNo,
          fromStatus: r.fromStatus,
          toStatus: r.toStatus,
          note: r.note,
          requestedByName: r.requestedBy.name,
        })),
        bookings: pendingBookings.map((b) => ({
          id: b.id,
          name: b.name,
          bikeModel: b.bikeModel,
        })),
        lowStock: lowStock.map((p) => ({
          id: p.id,
          name: p.name,
          quantity: p.quantity,
        })),
      }}
    >
      {children}
    </AdminShell>
  );
}
