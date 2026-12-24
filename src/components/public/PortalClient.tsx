"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bike,
  Wrench,
  CalendarCheck,
  ShoppingBag,
  LogOut,
  Phone,
  ArrowLeft,
} from "lucide-react";
import { toast } from "sonner";
import { signOut } from "@/lib/auth-client";
import { updateCustomerPhone } from "@/actions/portal";
import { useLang } from "@/lib/i18n";
import { LangToggle } from "@/components/shared/LangToggle";
import { formatBdt } from "@/lib/money";
import { formatDhakaDate, formatDhakaDateTime } from "@/lib/timezone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";

interface PortalProps {
  garageName: string;
  user: { name: string; email: string; phone: string | null };
  bikes: { id: string; model: string; registrationNo: string }[];
  jobs: {
    id: string;
    jobNo: string;
    bikeModel: string;
    registrationNo: string;
    problem: string;
    status: string;
    totalPaisa: number;
    paidPaisa: number;
    duePaisa: number;
    createdAt: string;
  }[];
  sales: {
    id: string;
    invoiceNo: string;
    totalPaisa: number;
    duePaisa: number;
    status: string;
    createdAt: string;
  }[];
  bookings: {
    id: string;
    bikeModel: string;
    problem: string;
    preferredDate: string;
    status: string;
  }[];
}

export function PortalClient({
  garageName,
  user,
  bikes,
  jobs,
  sales,
  bookings,
}: PortalProps) {
  const router = useRouter();
  const { t } = useLang();
  const [phone, setPhone] = useState(user.phone || "");
  const [saving, setSaving] = useState(false);

  const totalDue =
    jobs.reduce((s, j) => s + j.duePaisa, 0) +
    sales.reduce((s, x) => s + x.duePaisa, 0);

  async function handleSavePhone(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await updateCustomerPhone(phone);
    setSaving(false);
    if (res.error) return toast.error(res.error);
    toast.success("Phone linked! Your garage history is updated.");
    router.refresh();
  }

  async function handleSignOut() {
    await signOut();
    toast.success("Signed out");
    router.push("/");
    router.refresh();
  }

  return (
    <div className="admin-light min-h-screen bg-zinc-50 text-zinc-950">
      <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-950 text-white">
              <Bike className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold text-sm text-zinc-950">{garageName}</p>
              <p className="text-[11px] text-zinc-500">Customer Portal</p>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <LangToggle />
            <Link href="/#book">
              <Button size="sm">{t("Book Service", "বুক করুন")}</Button>
            </Link>
            <Button size="sm" variant="outline" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">{t("Sign Out", "সাইন আউট")}</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-4 md:p-6 space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">
              Welcome, {user.name}
            </h1>
            <p className="text-sm text-zinc-400">{user.email}</p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Website
          </Link>
        </div>

        {/* Link Phone for History */}
        <Card>
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-white flex items-center gap-2">
                <Phone className="h-4 w-4 text-orange-400" />
                Linked Phone Number
              </p>
              <p className="text-xs text-zinc-400">
                Use the same phone number you give at the garage to see your bikes, service jobs, and bookings.
              </p>
            </div>
            <form onSubmit={handleSavePhone} className="flex gap-2">
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01711-000000"
                className="w-44"
                required
              />
              <Button type="submit" variant="secondary" disabled={saving}>
                {saving ? "Saving..." : "Update"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-zinc-400">My Bikes</p>
              <p className="text-2xl font-bold text-white mt-1">{bikes.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-zinc-400">Service Jobs</p>
              <p className="text-2xl font-bold text-white mt-1">{jobs.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-zinc-400">Bookings</p>
              <p className="text-2xl font-bold text-white mt-1">{bookings.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-zinc-400">Outstanding Due</p>
              <p className={`text-2xl font-bold mt-1 ${totalDue > 0 ? "text-amber-400" : "text-emerald-400"}`}>
                {formatBdt(totalDue)}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Service Jobs */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wrench className="h-5 w-5 text-orange-400" />
              My Service Jobs
            </CardTitle>
          </CardHeader>
          <CardContent>
            {jobs.length === 0 ? (
              <p className="text-sm text-zinc-500">No service jobs found for your phone number yet.</p>
            ) : (
              <div className="space-y-3">
                {jobs.map((j) => (
                  <div
                    key={j.id}
                    className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{j.jobNo}</span>
                        <StatusBadge status={j.status} />
                      </div>
                      <p className="text-sm text-zinc-300">
                        {j.bikeModel} ({j.registrationNo}) — {j.problem}
                      </p>
                      <p className="text-xs text-zinc-500">{formatDhakaDateTime(j.createdAt)}</p>
                    </div>
                    <div className="text-left sm:text-right text-sm">
                      <p className="font-bold text-white">Total: {formatBdt(j.totalPaisa)}</p>
                      {j.duePaisa > 0 ? (
                        <p className="text-xs text-amber-400 font-semibold">Due: {formatBdt(j.duePaisa)}</p>
                      ) : (
                        <p className="text-xs text-emerald-400">Paid</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Online Bookings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarCheck className="h-5 w-5 text-sky-400" />
                My Online Bookings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {bookings.length === 0 ? (
                <p className="text-sm text-zinc-500">No bookings yet.</p>
              ) : (
                bookings.map((b) => (
                  <div key={b.id} className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3 space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-white">{b.bikeModel}</span>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="text-xs text-zinc-400">{b.problem}</p>
                    <p className="text-xs text-orange-400">
                      Date: {formatDhakaDate(b.preferredDate)}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Parts Purchases */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-emerald-400" />
                My Parts Purchases
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {sales.length === 0 ? (
                <p className="text-sm text-zinc-500">No parts purchases found.</p>
              ) : (
                sales.map((s) => (
                  <div key={s.id} className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3 flex justify-between items-center">
                    <div>
                      <p className="font-medium text-white">{s.invoiceNo}</p>
                      <p className="text-xs text-zinc-400">{formatDhakaDateTime(s.createdAt)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-white">{formatBdt(s.totalPaisa)}</p>
                      <StatusBadge status={s.status} />
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
