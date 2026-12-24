"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Truck, PackagePlus, Banknote } from "lucide-react";
import { toast } from "sonner";
import {
  createSupplier,
  recordSupplierPurchase,
  paySupplier,
} from "@/actions/suppliers";
import { formatBdt } from "@/lib/money";
import { formatDhakaDateTime } from "@/lib/timezone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PrintButton } from "@/components/shared/PrintButton";

interface SupplierRow {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  balanceDuePaisa: number;
}

interface PartOption {
  id: string;
  name: string;
  sku: string;
  costPricePaisa: number;
}

interface PurchaseRow {
  id: string;
  invoiceNo: string;
  supplierName: string;
  totalPaisa: number;
  paidPaisa: number;
  duePaisa: number;
  createdAt: string;
}

export function SuppliersClient({
  suppliers,
  parts,
  purchases,
}: {
  suppliers: SupplierRow[];
  parts: PartOption[];
  purchases: PurchaseRow[];
}) {
  const router = useRouter();
  const [modal, setModal] = useState<"supplier" | "purchase" | "pay" | null>(null);
  const [saving, setSaving] = useState(false);

  // New supplier
  const [supName, setSupName] = useState("");
  const [supPhone, setSupPhone] = useState("");
  const [supAddress, setSupAddress] = useState("");

  // Purchase
  const [purchaseSupId, setPurchaseSupId] = useState(suppliers[0]?.id || "");
  const [invoiceNo, setInvoiceNo] = useState(`PUR-${Date.now().toString().slice(-6)}`);
  const [paidBdt, setPaidBdt] = useState("0");
  const [items, setItems] = useState<{ partId: string; quantity: string; unitCostBdt: string }[]>([
    {
      partId: parts[0]?.id || "",
      quantity: "1",
      unitCostBdt: parts[0] ? String(parts[0].costPricePaisa / 100) : "0",
    },
  ]);

  // Pay supplier
  const [paySupId, setPaySupId] = useState(suppliers[0]?.id || "");
  const [payAmountBdt, setPayAmountBdt] = useState("");
  const [payMethod, setPayMethod] = useState<"CASH" | "BKASH" | "NAGAD" | "CARD">("CASH");

  async function handleCreateSupplier(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await createSupplier({
      name: supName,
      phone: supPhone,
      address: supAddress,
    });
    setSaving(false);
    if (res.error) return toast.error(res.error);
    toast.success("Supplier added");
    setModal(null);
    setSupName("");
    setSupPhone("");
    setSupAddress("");
    router.refresh();
  }

  async function handleRecordPurchase(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await recordSupplierPurchase({
      supplierId: purchaseSupId,
      invoiceNo,
      paidBdt,
      items,
    });
    setSaving(false);
    if (res.error) return toast.error(res.error);
    toast.success("Stock-in purchase recorded");
    setModal(null);
    setInvoiceNo(`PUR-${Date.now().toString().slice(-6)}`);
    router.refresh();
  }

  async function handlePaySupplier(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await paySupplier({
      supplierId: paySupId,
      amountBdt: payAmountBdt,
      method: payMethod,
    });
    setSaving(false);
    if (res.error) return toast.error(res.error);
    toast.success("Supplier payment recorded");
    setModal(null);
    setPayAmountBdt("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Suppliers &amp; Purchases</h1>
          <p className="text-sm text-zinc-400">
            Total Payable: {formatBdt(suppliers.reduce((s, x) => s + x.balanceDuePaisa, 0))}
          </p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <PrintButton
            label="Print Report"
            excel={{
              filename: "moto-bae-suppliers.xlsx",
              sheets: [
                {
                  name: "Suppliers",
                  columns: ["Name", "Phone", "Address", "Balance Due (BDT)"],
                  rows: suppliers.map((s) => [
                    s.name,
                    s.phone || "",
                    s.address || "",
                    s.balanceDuePaisa / 100,
                  ]),
                },
                {
                  name: "Purchases",
                  columns: ["Date", "Invoice", "Supplier", "Total (BDT)", "Paid (BDT)", "Due (BDT)"],
                  rows: purchases.map((p) => [
                    formatDhakaDateTime(p.createdAt),
                    p.invoiceNo,
                    p.supplierName,
                    p.totalPaisa / 100,
                    p.paidPaisa / 100,
                    p.duePaisa / 100,
                  ]),
                },
              ],
            }}
          />
          <Button variant="outline" onClick={() => setModal("supplier")}>
            <Plus className="h-4 w-4" />
            Add Supplier
          </Button>
          <Button onClick={() => setModal("purchase")}>
            <PackagePlus className="h-4 w-4" />
            Stock-In Purchase
          </Button>
          <Button variant="secondary" onClick={() => setModal("pay")}>
            <Banknote className="h-4 w-4" />
            Pay Supplier
          </Button>
        </div>
      </div>

      {/* Suppliers Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {suppliers.map((s) => (
          <Card key={s.id}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-white flex items-center gap-2">
                    <Truck className="h-4 w-4 text-orange-400" />
                    {s.name}
                  </p>
                  <p className="text-xs text-zinc-400">{s.phone || "No phone"}</p>
                  {s.address && <p className="text-xs text-zinc-500">{s.address}</p>}
                </div>
                <Badge variant={s.balanceDuePaisa > 0 ? "warning" : "success"}>
                  Owe: {formatBdt(s.balanceDuePaisa)}
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Recent Purchases */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Stock-In Purchases</CardTitle>
        </CardHeader>
        <CardContent>
          {purchases.length === 0 ? (
            <p className="text-sm text-zinc-500">No purchases recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-zinc-800 text-xs text-zinc-400 uppercase">
                  <tr>
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">Invoice #</th>
                    <th className="py-2 pr-4">Supplier</th>
                    <th className="py-2 pr-4">Total</th>
                    <th className="py-2 pr-4">Paid</th>
                    <th className="py-2">Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {purchases.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-4 text-zinc-400">{formatDhakaDateTime(p.createdAt)}</td>
                      <td className="py-2.5 pr-4 font-medium text-white">{p.invoiceNo}</td>
                      <td className="py-2.5 pr-4 text-zinc-300">{p.supplierName}</td>
                      <td className="py-2.5 pr-4">{formatBdt(p.totalPaisa)}</td>
                      <td className="py-2.5 pr-4 text-emerald-400">{formatBdt(p.paidPaisa)}</td>
                      <td className="py-2.5 text-amber-400">{formatBdt(p.duePaisa)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modals */}
      {modal === "supplier" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900 p-6">
            <h2 className="text-lg font-bold text-white mb-4">Add Supplier</h2>
            <form onSubmit={handleCreateSupplier} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Supplier Name *</Label>
                <Input value={supName} onChange={(e) => setSupName(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input value={supPhone} onChange={(e) => setSupPhone(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Address</Label>
                <Input value={supAddress} onChange={(e) => setSupAddress(e.target.value)} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setModal(null)}>Cancel</Button>
                <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal === "purchase" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-xl border border-zinc-800 bg-zinc-900 p-6 my-8">
            <h2 className="text-lg font-bold text-white mb-4">Record Stock-In Purchase</h2>
            <form onSubmit={handleRecordPurchase} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label>Supplier</Label>
                  <Select value={purchaseSupId} onChange={(e) => setPurchaseSupId(e.target.value)} required>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Invoice #</Label>
                  <Input value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label>Paid Now (৳)</Label>
                  <Input type="number" step="0.01" min="0" value={paidBdt} onChange={(e) => setPaidBdt(e.target.value)} required />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Items</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setItems([
                        ...items,
                        {
                          partId: parts[0]?.id || "",
                          quantity: "1",
                          unitCostBdt: parts[0] ? String(parts[0].costPricePaisa / 100) : "0",
                        },
                      ])
                    }
                  >
                    + Add Line
                  </Button>
                </div>
                {items.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <div className="sm:col-span-6">
                      <Select
                        value={item.partId}
                        onChange={(e) => {
                          const p = parts.find((x) => x.id === e.target.value);
                          const next = [...items];
                          next[idx] = {
                            ...next[idx],
                            partId: e.target.value,
                            unitCostBdt: p ? String(p.costPricePaisa / 100) : next[idx].unitCostBdt,
                          };
                          setItems(next);
                        }}
                      >
                        {parts.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.sku})
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="sm:col-span-2">
                      <Input
                        type="number"
                        min="1"
                        placeholder="Qty"
                        value={item.quantity}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx].quantity = e.target.value;
                          setItems(next);
                        }}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="Unit Cost ৳"
                        value={item.unitCostBdt}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx].unitCostBdt = e.target.value;
                          setItems(next);
                        }}
                      />
                    </div>
                    <div className="sm:col-span-1 text-right">
                      {items.length > 1 && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setItems(items.filter((_, i) => i !== idx))}
                        >
                          ×
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
                <Button type="button" variant="outline" onClick={() => setModal(null)}>Cancel</Button>
                <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Stock-In"}</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal === "pay" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900 p-6">
            <h2 className="text-lg font-bold text-white mb-4">Pay Supplier</h2>
            <form onSubmit={handlePaySupplier} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Supplier</Label>
                <Select value={paySupId} onChange={(e) => setPaySupId(e.target.value)} required>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} (Owe {formatBdt(s.balanceDuePaisa)})
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Amount (৳)</Label>
                <Input type="number" step="0.01" min="1" value={payAmountBdt} onChange={(e) => setPayAmountBdt(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Method</Label>
                <Select value={payMethod} onChange={(e) => setPayMethod(e.target.value as typeof payMethod)}>
                  <option value="CASH">Cash</option>
                  <option value="BKASH">bKash</option>
                  <option value="NAGAD">Nagad</option>
                  <option value="CARD">Card</option>
                </Select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setModal(null)}>Cancel</Button>
                <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Record Payment"}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
