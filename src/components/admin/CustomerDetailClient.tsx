"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Banknote } from "lucide-react";
import { toast } from "sonner";
import { collectCustomerDue } from "@/actions/jobs";
import { formatBdt } from "@/lib/money";
import { formatDhakaDateTime } from "@/lib/timezone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PrintButton } from "@/components/shared/PrintButton";

interface DueTarget {
  type: "SALE" | "JOB";
  id: string;
  refNo: string;
  duePaisa: number;
}

export function CustomerDetailClient({
  customer,
  jobs,
  sales,
}: {
  customer: { id: string; name: string; phone: string; address: string | null };
  jobs: {
    id: string;
    jobNo: string;
    bikeModel: string;
    registrationNo: string;
    status: string;
    totalPaisa: number;
    duePaisa: number;
    createdAt: string;
  }[];
  sales: {
    id: string;
    invoiceNo: string;
    status: string;
    totalPaisa: number;
    duePaisa: number;
    createdAt: string;
  }[];
}) {
  const router = useRouter();
  const [target, setTarget] = useState<DueTarget | null>(null);
  const [amountBdt, setAmountBdt] = useState("");
  const [method, setMethod] = useState<"CASH" | "BKASH" | "NAGAD" | "CARD">("CASH");
  const [saving, setSaving] = useState(false);

  const totalDue =
    jobs.reduce((s, j) => s + j.duePaisa, 0) +
    sales.reduce((s, x) => s + x.duePaisa, 0);

  async function handleCollect(e: React.FormEvent) {
    e.preventDefault();
    if (!target) return;
    setSaving(true);
    const res = await collectCustomerDue({
      customerId: customer.id,
      targetType: target.type,
      targetId: target.id,
      amountBdt,
      method,
    });
    setSaving(false);
    if (res.error) return toast.error(res.error);
    toast.success("Due payment collected!");
    setTarget(null);
    setAmountBdt("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/admin/customers">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white">{customer.name}</h1>
            <p className="text-xs text-zinc-400">
              {customer.phone} {customer.address ? `• ${customer.address}` : ""}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <PrintButton
            label="Print Statement"
            excel={{
              filename: `customer-${customer.phone}.xlsx`,
              sheets: [
                {
                  name: "Service Jobs",
                  columns: ["Job #", "Bike", "Reg No", "Status", "Total (BDT)", "Due (BDT)", "Date"],
                  rows: jobs.map((j) => [
                    j.jobNo,
                    j.bikeModel,
                    j.registrationNo,
                    j.status,
                    j.totalPaisa / 100,
                    j.duePaisa / 100,
                    formatDhakaDateTime(j.createdAt),
                  ]),
                },
                {
                  name: "Parts Purchases",
                  columns: ["Invoice #", "Status", "Total (BDT)", "Due (BDT)", "Date"],
                  rows: sales.map((s) => [
                    s.invoiceNo,
                    s.status,
                    s.totalPaisa / 100,
                    s.duePaisa / 100,
                    formatDhakaDateTime(s.createdAt),
                  ]),
                },
              ],
            }}
          />
          <div className="text-right">
            <p className="text-xs text-zinc-400">Total Due</p>
            <p className={`text-xl font-bold ${totalDue > 0 ? "text-amber-400" : "text-emerald-400"}`}>
              {formatBdt(totalDue)}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Service History ({jobs.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {jobs.length === 0 ? (
              <p className="text-sm text-zinc-500">No service jobs.</p>
            ) : (
              jobs.map((j) => (
                <div
                  key={j.id}
                  className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3 flex items-center justify-between gap-2"
                >
                  <div>
                    <Link href={`/admin/jobs/${j.id}`} className="font-medium text-white hover:text-orange-400">
                      {j.jobNo} • {j.bikeModel}
                    </Link>
                    <p className="text-xs text-zinc-400">
                      {formatDhakaDateTime(j.createdAt)} • Total: {formatBdt(j.totalPaisa)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={j.status} />
                    {j.duePaisa > 0 && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setTarget({ type: "JOB", id: j.id, refNo: j.jobNo, duePaisa: j.duePaisa });
                          setAmountBdt(String(j.duePaisa / 100));
                        }}
                      >
                        <Banknote className="h-3.5 w-3.5" />
                        Collect {formatBdt(j.duePaisa)}
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Parts Purchases ({sales.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {sales.length === 0 ? (
              <p className="text-sm text-zinc-500">No parts purchases.</p>
            ) : (
              sales.map((s) => (
                <div
                  key={s.id}
                  className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-medium text-white">{s.invoiceNo}</p>
                    <p className="text-xs text-zinc-400">
                      {formatDhakaDateTime(s.createdAt)} • Total: {formatBdt(s.totalPaisa)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={s.status} />
                    {s.duePaisa > 0 && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setTarget({ type: "SALE", id: s.id, refNo: s.invoiceNo, duePaisa: s.duePaisa });
                          setAmountBdt(String(s.duePaisa / 100));
                        }}
                      >
                        <Banknote className="h-3.5 w-3.5" />
                        Collect {formatBdt(s.duePaisa)}
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {target && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900 p-6">
            <h2 className="text-lg font-bold text-white mb-2">
              Collect Due — {target.refNo}
            </h2>
            <p className="text-xs text-zinc-400 mb-4">
              Outstanding due: {formatBdt(target.duePaisa)}
            </p>
            <form onSubmit={handleCollect} className="space-y-4">
              <Input
                type="number"
                step="0.01"
                min="1"
                value={amountBdt}
                onChange={(e) => setAmountBdt(e.target.value)}
                required
              />
              <Select
                value={method}
                onChange={(e) => setMethod(e.target.value as typeof method)}
              >
                <option value="CASH">Cash</option>
                <option value="BKASH">bKash</option>
                <option value="NAGAD">Nagad</option>
                <option value="CARD">Card</option>
              </Select>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setTarget(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Record Payment"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
