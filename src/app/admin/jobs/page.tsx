import Link from "next/link";
import { Plus, Wrench } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/rbac";
import { formatBdt } from "@/lib/money";
import { formatDhakaDateTime } from "@/lib/timezone";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PrintButton } from "@/components/shared/PrintButton";

export const dynamic = "force-dynamic";

export default async function JobsListPage() {
  await requireUser();

  const jobs = await prisma.serviceJob.findMany({
    include: {
      customer: { select: { name: true, phone: true } },
      bike: { select: { registrationNo: true, model: true } },
      assignedMechanic: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 60,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Service Jobs</h1>
          <p className="text-sm text-zinc-400">
            Track bike servicing from Waiting → In Progress → Ready → Delivered
          </p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
          <PrintButton
            label="Print Jobs"
            excel={{
              filename: "moto-bae-service-jobs.xlsx",
              sheets: [
                {
                  name: "Service Jobs",
                  columns: ["Job #", "Bike", "Reg No", "Customer", "Phone", "Mechanic", "Status", "Total (BDT)", "Due (BDT)", "Date"],
                  rows: jobs.map((job) => [
                    job.jobNo,
                    job.bike.model,
                    job.bike.registrationNo,
                    job.customer.name,
                    job.customer.phone,
                    job.assignedMechanic?.name || "Unassigned",
                    job.status,
                    job.totalPaisa / 100,
                    job.duePaisa / 100,
                    formatDhakaDateTime(job.createdAt),
                  ]),
                },
              ],
            }}
          />
          <Link href="/admin/jobs/new">
            <Button>
              <Plus className="h-4 w-4" />
              New Service Job
            </Button>
          </Link>
        </div>
      </div>

      {jobs.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-zinc-500">
            <Wrench className="mx-auto h-10 w-10 mb-2 opacity-50" />
            No service jobs yet. Click &quot;New Service Job&quot; to start.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {jobs.map((job) => (
            <Link key={job.id} href={`/admin/jobs/${job.id}`}>
              <Card className="h-full hover:border-orange-500/50 transition-colors">
                <CardContent className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-white">
                        {job.jobNo} • {job.bike.model}
                      </p>
                      <p className="text-xs text-zinc-400">
                        Reg: {job.bike.registrationNo} • {job.customer.name} ({job.customer.phone})
                      </p>
                    </div>
                    <StatusBadge status={job.status} />
                  </div>
                  <p className="text-sm text-zinc-300 line-clamp-2">{job.problem}</p>
                  <div className="flex items-center justify-between pt-2 border-t border-zinc-800 text-xs text-zinc-400">
                    <span>
                      Mechanic: {job.assignedMechanic?.name || "Unassigned"} •{" "}
                      {formatDhakaDateTime(job.createdAt)}
                    </span>
                    <span className="font-bold text-sm text-orange-400">
                      {formatBdt(job.totalPaisa)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
