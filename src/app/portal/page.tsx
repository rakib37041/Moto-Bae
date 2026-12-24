import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/rbac";
import { PortalClient } from "@/components/public/PortalClient";

export const dynamic = "force-dynamic";

export default async function CustomerPortalPage() {
  const sessionUser = await requireUser();
  if (sessionUser.role !== "CUSTOMER") {
    redirect("/admin");
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: { name: true, email: true, phone: true },
  });

  const phone = dbUser?.phone?.trim() || null;

  const [settings, customer, bookings] = await Promise.all([
    prisma.garageSettings.findUnique({
      where: { id: "default" },
      select: { name: true },
    }),
    phone
      ? prisma.customer.findUnique({
          where: { phone },
          include: {
            bikes: { select: { id: true, model: true, registrationNo: true } },
            jobs: {
              where: { isVoided: false },
              include: { bike: { select: { model: true, registrationNo: true } } },
              orderBy: { createdAt: "desc" },
            },
            sales: {
              where: { isVoided: false },
              orderBy: { createdAt: "desc" },
            },
          },
        })
      : Promise.resolve(null),
    phone
      ? prisma.booking.findMany({
          where: { phone },
          orderBy: { createdAt: "desc" },
          take: 20,
        })
      : Promise.resolve([]),
  ]);

  return (
    <PortalClient
      garageName={settings?.name || "Moto Bae Garage"}
      user={{
        name: dbUser?.name || sessionUser.name,
        email: dbUser?.email || sessionUser.email,
        phone,
      }}
      bikes={customer?.bikes || []}
      jobs={
        customer?.jobs.map((j) => ({
          id: j.id,
          jobNo: j.jobNo,
          bikeModel: j.bike.model,
          registrationNo: j.bike.registrationNo,
          problem: j.problem,
          status: j.status,
          totalPaisa: j.totalPaisa,
          paidPaisa: j.paidPaisa,
          duePaisa: j.duePaisa,
          createdAt: j.createdAt.toISOString(),
        })) || []
      }
      sales={
        customer?.sales.map((s) => ({
          id: s.id,
          invoiceNo: s.invoiceNo,
          totalPaisa: s.totalPaisa,
          duePaisa: s.duePaisa,
          status: s.status,
          createdAt: s.createdAt.toISOString(),
        })) || []
      }
      bookings={bookings.map((b) => ({
        id: b.id,
        bikeModel: b.bikeModel,
        problem: b.problem,
        preferredDate: b.preferredDate.toISOString(),
        status: b.status,
      }))}
    />
  );
}
