import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/rbac";
import { toDhakaDateString } from "@/lib/timezone";
import { CalendarClient } from "@/components/admin/CalendarClient";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  await requireUser();
  const todayStr = toDhakaDateString();

  const [reminders, bookings, customers, staff] = await Promise.all([
    prisma.reminder.findMany({
      include: { customer: { select: { name: true } } },
      orderBy: { remindAt: "asc" },
      take: 200,
    }),
    prisma.booking.findMany({
      where: { status: { in: ["PENDING", "CONFIRMED"] } },
      orderBy: { preferredDate: "asc" },
      take: 100,
    }),
    prisma.customer.findMany({
      select: { id: true, name: true, phone: true, birthDate: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: { isActive: true, birthDate: { not: null } },
      select: { id: true, name: true, phone: true, birthDate: true },
    }),
  ]);

  const birthdays = [
    ...customers
      .filter((c) => c.birthDate)
      .map((c) => {
        const dStr = toDhakaDateString(c.birthDate!);
        const [, m, d] = dStr.split("-").map(Number);
        return {
          id: c.id,
          kind: "CUSTOMER" as const,
          name: c.name,
          phone: c.phone,
          month: m,
          day: d,
        };
      }),
    ...staff
      .filter((s) => s.birthDate)
      .map((s) => {
        const dStr = toDhakaDateString(s.birthDate!);
        const [, m, d] = dStr.split("-").map(Number);
        return {
          id: s.id,
          kind: "STAFF" as const,
          name: s.name,
          phone: s.phone,
          month: m,
          day: d,
        };
      }),
  ];

  return (
    <CalendarClient
      todayStr={todayStr}
      reminders={reminders.map((r) => ({
        id: r.id,
        title: r.title,
        notes: r.notes,
        remindDate: toDhakaDateString(r.remindAt),
        type: r.type,
        customerName: r.customer?.name ?? null,
        isCompleted: r.isCompleted,
      }))}
      bookings={bookings.map((b) => ({
        id: b.id,
        name: b.name,
        bikeModel: b.bikeModel,
        dateStr: toDhakaDateString(b.preferredDate),
        status: b.status,
      }))}
      birthdays={birthdays}
      customers={customers.map((c) => ({ id: c.id, name: c.name, phone: c.phone }))}
    />
  );
}
