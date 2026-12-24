"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Receipt, Upload, Ban } from "lucide-react";
import { toast } from "sonner";
import {
  createExpense,
  createExpenseCategory,
  voidExpense,
} from "@/actions/operations";
import { formatBdt } from "@/lib/money";
import { formatDhakaDateTime } from "@/lib/timezone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PrintButton } from "@/components/shared/PrintButton";

interface ExpenseRow {
  id: string;
  title: string;
  categoryName: string;
  amountPaisa: number;
  method: string;
  receiptUrl: string | null;
  expenseDate: string;
  isVoided: boolean;
}

export function ExpensesClient({
  expenses,
  categories,
}: {
  expenses: ExpenseRow[];
  categories: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [title, setTitle] = useState("");
  const [amountBdt, setAmountBdt] = useState("");
  const [method, setMethod] = useState<"CASH" | "BKASH" | "NAGAD" | "CARD">("CASH");
  const [receiptUrl, setReceiptUrl] = useState("");
  const [newCat, setNewCat] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [voidTarget, setVoidTarget] = useState<ExpenseRow | null>(null);
  const [voidReason, setVoidReason] = useState("");

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) toast.error(data.error || "Upload failed");
      else {
        setReceiptUrl(data.url);
        toast.success("Receipt uploaded");
      }
    } catch {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleAddCat() {
    if (!newCat.trim()) return;
    const res = await createExpenseCategory(newCat);
    if (res.error) return toast.error(res.error);
    if (res.category) {
      setCategoryId(res.category.id);
      setNewCat("");
      toast.success("Category added");
      router.refresh();
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await createExpense({
      categoryId,
      title,
      amountBdt,
      method,
      receiptUrl,
    });
    setSaving(false);
    if (res.error) return toast.error(res.error);
    toast.success("Expense recorded");
    setTitle("");
    setAmountBdt("");
    setReceiptUrl("");
    router.refresh();
  }

  async function handleVoid() {
    if (!voidTarget) return;
    setSaving(true);
    const res = await voidExpense(voidTarget.id, voidReason);
    setSaving(false);
    if (res.error) return toast.error(res.error);
    toast.success("Expense voided");
    setVoidTarget(null);
    setVoidReason("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Daily Expenses</h1>
          <p className="text-sm text-zinc-400">
            Record bills, snacks, rent, electricity, transport &amp; receipt photos
          </p>
        </div>
        <PrintButton
          label="Print Expenses"
          excel={{
            filename: "moto-bae-expenses.xlsx",
            sheets: [
              {
                name: "Expenses",
                columns: ["Date", "Title", "Category", "Method", "Amount (BDT)", "Voided"],
                rows: expenses.map((ex) => [
                  formatDhakaDateTime(ex.expenseDate),
                  ex.title,
                  ex.categoryName,
                  ex.method,
                  ex.amountPaisa / 100,
                  ex.isVoided ? "Yes" : "No",
                ]),
              },
            ],
          }}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-orange-400" />
              Add Expense
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <Label>Category</Label>
                <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </Select>
              </div>
              <div className="flex gap-2">
                <Input
                  placeholder="Custom category..."
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value)}
                />
                <Button type="button" variant="secondary" onClick={handleAddCat}>
                  Add
                </Button>
              </div>
              <div className="space-y-1">
                <Label>Description *</Label>
                <Input
                  placeholder="e.g. Evening tea & snacks"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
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
                <Label>Receipt Photo (Optional)</Label>
                <div className="flex gap-2 items-center">
                  <Input
                    value={receiptUrl}
                    onChange={(e) => setReceiptUrl(e.target.value)}
                    placeholder="Photo URL or upload"
                  />
                  <label className="h-11 inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-zinc-100 px-3.5 text-xs font-medium text-zinc-900 cursor-pointer hover:bg-zinc-200 shrink-0">
                    <Upload className="h-4 w-4" />
                    {uploading ? "..." : "Upload"}
                    <input type="file" accept="image/*" className="hidden" onChange={handleUpload} />
                  </label>
                </div>
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={saving}>
                {saving ? "Saving..." : "Save Expense"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-red-400" />
              Recent Expenses
            </CardTitle>
          </CardHeader>
          <CardContent>
            {expenses.length === 0 ? (
              <p className="text-sm text-zinc-500">No expenses recorded yet.</p>
            ) : (
              <div className="divide-y divide-zinc-800">
                {expenses.map((ex) => (
                  <div key={ex.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className={`font-medium ${ex.isVoided ? "line-through text-zinc-500" : "text-white"}`}>
                          {ex.title}
                        </p>
                        <Badge variant="secondary">{ex.categoryName}</Badge>
                        {ex.isVoided && <Badge variant="destructive">Voided</Badge>}
                      </div>
                      <p className="text-xs text-zinc-400">
                        {formatDhakaDateTime(ex.expenseDate)} • {ex.method}
                        {ex.receiptUrl && (
                          <>
                            {" "}•{" "}
                            <a href={ex.receiptUrl} target="_blank" className="text-orange-400 underline">
                              View Receipt
                            </a>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-red-400">
                        {formatBdt(ex.amountPaisa)}
                      </span>
                      {!ex.isVoided && (
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => setVoidTarget(ex)}
                        >
                          <Ban className="h-4 w-4 text-zinc-400 hover:text-red-400" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(voidTarget)}
        title={`Void Expense "${voidTarget?.title}"?`}
        description="Financial records are never deleted; this will mark it as voided."
        confirmLabel="Void Expense"
        loading={saving}
        onCancel={() => setVoidTarget(null)}
        onConfirm={handleVoid}
      >
        <Input
          placeholder="Reason for voiding *"
          value={voidReason}
          onChange={(e) => setVoidReason(e.target.value)}
        />
      </ConfirmDialog>
    </div>
  );
}
