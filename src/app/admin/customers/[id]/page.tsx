import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/rbac";
import { CustomerDetailClient } from "@/components/admin/CustomerDetailClient";

export const dynamic = "force-dynamic";

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const { id } = await params;

  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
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
  });

  if (!customer) notFound();

  return (
    <CustomerDetailClient
      customer={{
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        address: customer.address,
      }}
      jobs={customer.jobs.map((j) => ({
        id: j.id,
        jobNo: j.jobNo,
        bikeModel: j.bike.model,
        registrationNo: j.bike.registrationNo,
        status: j.status,
        totalPaisa: j.totalPaisa,
        duePaisa: j.duePaisa,
        createdAt: j.createdAt.toISOString(),
      }))}
      sales={customer.sales.map((s) => ({
        id: s.id,
        invoiceNo: s.invoiceNo,
        status: s.status,
        totalPaisa: s.totalPaisa,
        duePaisa: s.duePaisa,
        createdAt: s.createdAt.toISOString(),
      }))}
    />
  );
}
