"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserCog, Banknote, Wrench } from "lucide-react";
import { toast } from "sonner";
import { recordStaffPayment } from "@/actions/operations";
import { formatBdt } from "@/lib/money";
import { formatDhakaDateTime } from "@/lib/timezone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PrintButton } from "@/components/shared/PrintButton";

interface StaffMember {
  id: string;
  name: string;
  role: string;
  phone: string | null;
  baseSalaryPaisa: number;
  jobsCompleted: number;
}

interface StaffPayRow {
  id: string;
  staffName: string;
  type: string;
  amountPaisa: number;
  method: string;
  notes: string | null;
  paymentDate: string;
}

export function StaffClient({
  staff,
  payments,
}: {
  staff: StaffMember[];
  payments: StaffPayRow[];
}) {
  const router = useRouter();
  const [userId, setUserId] = useState(staff[0]?.id || "");
  const [type, setType] = useState<"SALARY" | "ADVANCE" | "BONUS">("SALARY");
  const [amountBdt, setAmountBdt] = useState("");
  const [method, setMethod] = useState<"CASH" | "BKASH" | "NAGAD" | "CARD">("CASH");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await recordStaffPayment({ userId, type, amountBdt, method, notes });
    setSaving(false);
    if (res.error) return toast.error(res.error);
    toast.success("Staff payment recorded");
    setAmountBdt("");
    setNotes("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Staff &amp; Salaries</h1>
          <p className="text-sm text-zinc-400">
            Pay salaries/advances and track jobs completed per mechanic
          </p>
        </div>
        <PrintButton
          label="Print Staff Report"
          excel={{
            filename: "moto-bae-staff.xlsx",
            sheets: [
              {
                name: "Staff",
                columns: ["Name", "Role", "Phone", "Base Salary (BDT)", "Jobs Completed"],
                rows: staff.map((s) => [
                  s.name,
                  s.role,
                  s.phone || "",
                  s.baseSalaryPaisa / 100,
                  s.jobsCompleted,
                ]),
              },
              {
                name: "Payments",
                columns: ["Date", "Staff", "Type", "Method", "Amount (BDT)", "Notes"],
                rows: payments.map((p) => [
                  formatDhakaDateTime(p.paymentDate),
                  p.staffName,
                  p.type,
                  p.method,
                  p.amountPaisa / 100,
                  p.notes || "",
                ]),
              },
            ],
          }}
        />
      </div>

      {/* Staff Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {staff.map((s) => (
          <Card key={s.id}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-white flex items-center gap-2">
                    <UserCog className="h-4 w-4 text-orange-400" />
                    {s.name}
                  </p>
                  <p className="text-xs text-zinc-400">{s.phone || "No phone"}</p>
                </div>
                <Badge variant="secondary">{s.role}</Badge>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-zinc-800 text-xs">
                <span className="text-zinc-400 flex items-center gap-1">
                  <Wrench className="h-3.5 w-3.5 text-sky-400" />
                  {s.jobsCompleted} jobs completed
                </span>
                <span className="font-medium text-emerald-400">
                  Base: {formatBdt(s.baseSalaryPaisa)}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Banknote className="h-5 w-5 text-emerald-400" />
              Pay Salary / Advance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <Label>Staff Member</Label>
                <Select value={userId} onChange={(e) => setUserId(e.target.value)} required>
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label>Type</Label>
                  <Select value={type} onChange={(e) => setType(e.target.value as typeof type)}>
                    <option value="SALARY">Salary</option>
                    <option value="ADVANCE">Advance</option>
                    <option value="BONUS">Bonus</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Method</Label>
                  <Select value={method} onChange={(e) => setMethod(e.target.value as typeof method)}>
                    <option value="CASH">Cash</option>
                    <option value="BKASH">bKash</option>
                    <option value="NAGAD">Nagad</option>
                    <option value="CARD">Card</option>
                  </Select>
                </div>
              </div>
              <div className="space-y-1">
                <Label>Amount (৳) *</Label>
                <Input
                  type="number"
                  min="1"
                  step="0.01"
                  value={amountBdt}
                  onChange={(e) => setAmountBdt(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Notes</Label>
                <Input
                  placeholder="e.g. December salary"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={saving}>
                {saving ? "Saving..." : "Record Payment"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Payment History</CardTitle>
          </CardHeader>
          <CardContent>
            {payments.length === 0 ? (
              <p className="text-sm text-zinc-500">No staff payments yet.</p>
            ) : (
              <div className="divide-y divide-zinc-800">
                {payments.map((p) => (
                  <div key={p.id} className="py-3 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-medium text-white">
                        {p.staffName} <Badge variant="secondary">{p.type}</Badge>
                      </p>
                      <p className="text-xs text-zinc-400">
                        {formatDhakaDateTime(p.paymentDate)} • {p.method}
                        {p.notes ? ` • ${p.notes}` : ""}
                      </p>
                    </div>
                    <span className="font-bold text-orange-400">
                      {formatBdt(p.amountPaisa)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
