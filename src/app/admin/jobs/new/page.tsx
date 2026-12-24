import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/rbac";
import { NewJobForm } from "@/components/admin/NewJobForm";

export const dynamic = "force-dynamic";

export default async function NewJobPage({
  searchParams,
}: {
  searchParams: Promise<{ bookingId?: string }>;
}) {
  await requireUser();
  const { bookingId } = await searchParams;

  const [mechanics, booking] = await Promise.all([
    prisma.user.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    bookingId
      ? prisma.booking.findUnique({ where: { id: bookingId } })
      : Promise.resolve(null),
  ]);

  return (
    <div className="space-y-6">
      <NewJobForm
        mechanics={mechanics}
        initialBooking={
          booking
            ? {
                id: booking.id,
                name: booking.name,
                phone: booking.phone,
                bikeModel: booking.bikeModel,
                problem: booking.problem,
              }
            : null
        }
      />
    </div>
  );
}
