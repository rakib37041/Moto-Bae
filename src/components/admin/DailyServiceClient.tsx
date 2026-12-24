"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Wrench, CalendarCheck, ArrowRight, XCircle } from "lucide-react";
import { toast } from "sonner";
import { updateBookingStatus } from "@/actions/jobs";
import { formatDhakaDate, formatDhakaDateTime } from "@/lib/timezone";
import { formatBdt } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PrintButton } from "@/components/shared/PrintButton";

interface DailyJob {
  id: string;
  jobNo: string;
  status: string;
  customerName: string;
  customerPhone: string;
  bikeModel: string;
  registrationNo: string;
  mechanicName: string | null;
  totalPaisa: number;
  createdAt: string;
}

interface BookingItem {
  id: string;
  name: string;
  phone: string;
  bikeModel: string;
  problem: string;
  preferredDate: string;
  status: string;
}

export function DailyServiceClient({
  jobs,
  bookings,
}: {
  jobs: DailyJob[];
  bookings: BookingItem[];
}) {
  const router = useRouter();

  async function handleCancelBooking(id: string) {
    await updateBookingStatus(id, "CANCELLED");
    toast.success("Booking cancelled");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Daily Service</h1>
          <p className="text-sm text-zinc-400">
            Today&apos;s active jobs and incoming online bookings in one place
          </p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
          <PrintButton
            label="Print Daily Sheet"
            excel={{
              filename: "moto-bae-daily-service.xlsx",
              sheets: [
                {
                  name: "Active Jobs",
                  columns: ["Job #", "Status", "Customer", "Phone", "Bike", "Reg No", "Mechanic", "Total (BDT)"],
                  rows: jobs.map((j) => [
                    j.jobNo,
                    j.status,
                    j.customerName,
                    j.customerPhone,
                    j.bikeModel,
                    j.registrationNo,
                    j.mechanicName || "Unassigned",
                    j.totalPaisa / 100,
                  ]),
                },
                {
                  name: "Online Bookings",
                  columns: ["Name", "Phone", "Bike Model", "Preferred Date", "Status", "Problem"],
                  rows: bookings.map((b) => [
                    b.name,
                    b.phone,
                    b.bikeModel,
                    formatDhakaDate(b.preferredDate),
                    b.status,
                    b.problem,
                  ]),
                },
              ],
            }}
          />
          <Link href="/admin/jobs/new">
            <Button>New Service Job</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Today's / Active Jobs */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wrench className="h-5 w-5 text-orange-400" />
              Active &amp; Today&apos;s Jobs ({jobs.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {jobs.length === 0 ? (
              <p className="text-sm text-zinc-500 py-6 text-center">
                No active jobs today.
              </p>
            ) : (
              jobs.map((j) => (
                <Link
                  key={j.id}
                  href={`/admin/jobs/${j.id}`}
                  className="block rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5 hover:border-orange-500/50"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-white">
                        {j.jobNo} • {j.bikeModel} ({j.registrationNo})
                      </p>
                      <p className="text-xs text-zinc-400">
                        {j.customerName} ({j.customerPhone}) • Mechanic:{" "}
                        {j.mechanicName || "Unassigned"}
                      </p>
                    </div>
                    <StatusBadge status={j.status} />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
                    <span>{formatDhakaDateTime(j.createdAt)}</span>
                    <span className="font-bold text-orange-400 text-sm">
                      {formatBdt(j.totalPaisa)}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        {/* Online Bookings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarCheck className="h-5 w-5 text-sky-400" />
              Online Bookings ({bookings.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {bookings.length === 0 ? (
              <p className="text-sm text-zinc-500 py-6 text-center">
                No pending online bookings.
              </p>
            ) : (
              bookings.map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-white">
                        {b.name} ({b.phone})
                      </p>
                      <p className="text-xs text-orange-400 font-medium">
                        {b.bikeModel} • Preferred: {formatDhakaDate(b.preferredDate)}
                      </p>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="text-sm text-zinc-300">{b.problem}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link href={`/admin/jobs/new?bookingId=${b.id}`}>
                      <Button size="sm" className="gap-1.5">
                        Convert to Job
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleCancelBooking(b.id)}
                    >
                      <XCircle className="h-3.5 w-3.5 text-red-400" />
                      Cancel
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
