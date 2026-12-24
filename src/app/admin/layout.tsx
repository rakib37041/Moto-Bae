import { redirect } from "next/navigation";
import { requireUser, ROLE_PERMISSIONS } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { getDhakaDayRange, toDhakaDateString } from "@/lib/timezone";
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
  const { end: todayEnd, dateStr: todayStr } = getDhakaDayRange();
  const [, todayMonth, todayDay] = todayStr.split("-").map(Number);

  const [
    settings,
    pendingReverts,
    pendingBookings,
    lowStockRaw,
    dueReminders,
    bdayCustomers,
    bdayStaff,
  ] = await Promise.all([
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
      prisma.reminder.findMany({
        where: { isCompleted: false, remindAt: { lt: todayEnd } },
        orderBy: { remindAt: "asc" },
        take: 15,
      }),
      prisma.customer.findMany({
        where: { birthDate: { not: null } },
        select: { id: true, name: true, phone: true, birthDate: true },
      }),
      prisma.user.findMany({
        where: { isActive: true, birthDate: { not: null } },
        select: { id: true, name: true, phone: true, birthDate: true },
      }),
    ]);

  const lowStock = lowStockRaw
    .filter((p) => p.quantity <= p.minStockLevel)
    .slice(0, 8);

  const todaysBirthdays = [
    ...bdayCustomers
      .filter((c) => {
        const [, m, d] = toDhakaDateString(c.birthDate!).split("-").map(Number);
        return m === todayMonth && d === todayDay;
      })
      .map((c) => ({ id: c.id, name: c.name, phone: c.phone, kind: "Customer" })),
    ...bdayStaff
      .filter((s) => {
        const [, m, d] = toDhakaDateString(s.birthDate!).split("-").map(Number);
        return m === todayMonth && d === todayDay;
      })
      .map((s) => ({ id: s.id, name: s.name, phone: s.phone, kind: "Staff" })),
  ];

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
        reminders: dueReminders.map((r) => ({
          id: r.id,
          title: r.title,
          remindDate: toDhakaDateString(r.remindAt),
        })),
        birthdays: todaysBirthdays,
      }}
    >
      {children}
    </AdminShell>
  );
}
