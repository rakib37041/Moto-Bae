"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calculator } from "lucide-react";
import { toast } from "sonner";
import { submitDailyClosing } from "@/actions/operations";
import { formatBdt } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PrintButton } from "@/components/shared/PrintButton";

interface ClosingHistoryRow {
  id: string;
  closingDate: string;
  openingCashPaisa: number;
  cashInPaisa: number;
  cashOutPaisa: number;
  expectedCashPaisa: number;
  countedCashPaisa: number;
  differencePaisa: number;
  closedByName: string;
}

export function ClosingClient({
  todayDate,
  defaultOpeningPaisa,
  cashInPaisa,
  cashOutPaisa,
  history,
}: {
  todayDate: string;
  defaultOpeningPaisa: number;
  cashInPaisa: number;
  cashOutPaisa: number;
  history: ClosingHistoryRow[];
}) {
  const router = useRouter();
  const [openingCashBdt, setOpeningCashBdt] = useState(
    String(defaultOpeningPaisa / 100)
  );
  const [countedCashBdt, setCountedCashBdt] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const openingPaisa = Math.round((parseFloat(openingCashBdt) || 0) * 100);
  const expectedPaisa = openingPaisa + cashInPaisa - cashOutPaisa;
  const countedPaisa = Math.round((parseFloat(countedCashBdt) || 0) * 100);
  const diffPaisa = countedCashBdt ? countedPaisa - expectedPaisa : 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await submitDailyClosing({
      closingDate: todayDate,
      openingCashBdt,
      cashInPaisa,
      cashOutPaisa,
      countedCashBdt,
      notes,
    });
    setSaving(false);
    if (res.error) return toast.error(res.error);
    toast.success(`Daily closing saved for ${todayDate}`);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Daily Cash Closing</h1>
          <p className="text-sm text-zinc-400">
            Reconcile cash drawer for {todayDate}
          </p>
        </div>
        <PrintButton
          label="Print Closing"
          excel={{
            filename: `daily-closing-${todayDate}.xlsx`,
            sheets: [
              {
                name: "Closing History",
                columns: [
                  "Date",
                  "Opening (BDT)",
                  "Cash In (BDT)",
                  "Cash Out (BDT)",
                  "Expected (BDT)",
                  "Counted (BDT)",
                  "Diff (BDT)",
                  "Closed By",
                ],
                rows: history.map((h) => [
                  h.closingDate,
                  h.openingCashPaisa / 100,
                  h.cashInPaisa / 100,
                  h.cashOutPaisa / 100,
                  h.expectedCashPaisa / 100,
                  h.countedCashPaisa / 100,
                  h.differencePaisa / 100,
                  h.closedByName,
                ]),
              },
            ],
          }}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="h-5 w-5 text-orange-400" />
              Close Drawer ({todayDate})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Opening Cash (৳)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={openingCashBdt}
                  onChange={(e) => setOpeningCashBdt(e.target.value)}
                  required
                />
              </div>

              <div className="rounded-lg bg-zinc-950 p-4 border border-zinc-800 space-y-2 text-sm">
                <div className="flex justify-between text-zinc-400">
                  <span>Cash In (Sales + Jobs + Dues)</span>
                  <span className="text-emerald-400 font-medium">
                    +{formatBdt(cashInPaisa)}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Cash Out (Expenses + Staff + Suppliers)</span>
                  <span className="text-red-400 font-medium">
                    -{formatBdt(cashOutPaisa)}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-base text-white pt-2 border-t border-zinc-800">
                  <span>Expected Cash in Drawer</span>
                  <span className="text-orange-400">{formatBdt(expectedPaisa)}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Actual Counted Cash (৳) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Count notes & coins in drawer..."
                  value={countedCashBdt}
                  onChange={(e) => setCountedCashBdt(e.target.value)}
                  required
                />
              </div>

              {countedCashBdt && (
                <div
                  className={`rounded-lg p-3 text-sm font-semibold ${
                    diffPaisa === 0
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "bg-amber-500/15 text-amber-400"
                  }`}
                >
                  Difference: {formatBdt(diffPaisa)}{" "}
                  {diffPaisa === 0 ? "(Exact Match!)" : diffPaisa > 0 ? "(Surplus)" : "(Short)"}
                </div>
              )}

              <div className="space-y-1.5">
                <Label>Notes</Label>
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional remarks..."
                />
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={saving}>
                {saving ? "Saving..." : "Save Daily Closing"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Closing History</CardTitle>
          </CardHeader>
          <CardContent>
            {history.length === 0 ? (
              <p className="text-sm text-zinc-500">No closings recorded yet.</p>
            ) : (
              <div className="divide-y divide-zinc-800">
                {history.map((h) => (
                  <div key={h.id} className="py-3 space-y-1 text-sm">
                    <div className="flex justify-between font-semibold text-white">
                      <span>{h.closingDate}</span>
                      <span
                        className={
                          h.differencePaisa === 0
                            ? "text-emerald-400"
                            : "text-amber-400"
                        }
                      >
                        Diff: {formatBdt(h.differencePaisa)}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400">
                      Expected: {formatBdt(h.expectedCashPaisa)} • Counted:{" "}
                      {formatBdt(h.countedCashPaisa)} • By {h.closedByName}
                    </p>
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
