"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, History, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { createOrUpdatePart, adjustPartStock } from "@/actions/inventory";
import { formatDhakaDateTime } from "@/lib/timezone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PrintButton } from "@/components/shared/PrintButton";

interface PartDetail {
  id: string;
  name: string;
  sku: string;
  barcode: string | null;
  categoryId: string;
  brand: string | null;
  compatibleModels: string[];
  costPricePaisa: number;
  sellingPricePaisa: number;
  quantity: number;
  minStockLevel: number;
  imageUrl: string | null;
}

interface MovementRow {
  id: string;
  type: string;
  quantityDelta: number;
  balanceAfter: number;
  reason: string | null;
  createdByName: string;
  createdAt: string;
}

export function PartDetailClient({
  part,
  categories,
  movements,
}: {
  part: PartDetail;
  categories: { id: string; name: string }[];
  movements: MovementRow[];
}) {
  const router = useRouter();
  const [name, setName] = useState(part.name);
  const [sku, setSku] = useState(part.sku);
  const [barcode, setBarcode] = useState(part.barcode || "");
  const [categoryId, setCategoryId] = useState(part.categoryId);
  const [brand, setBrand] = useState(part.brand || "");
  const [compatibleModels, setCompatibleModels] = useState(
    part.compatibleModels.join(", ")
  );
  const [costPriceBdt, setCostPriceBdt] = useState(
    String(part.costPricePaisa / 100)
  );
  const [sellingPriceBdt, setSellingPriceBdt] = useState(
    String(part.sellingPricePaisa / 100)
  );
  const [minStockLevel, setMinStockLevel] = useState(String(part.minStockLevel));
  const [saving, setSaving] = useState(false);

  // Stock adjustment
  const [delta, setDelta] = useState("");
  const [reason, setReason] = useState("");
  const [adjusting, setAdjusting] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await createOrUpdatePart({
      id: part.id,
      name,
      sku,
      barcode,
      categoryId,
      brand,
      compatibleModels,
      costPriceBdt,
      sellingPriceBdt,
      quantity: part.quantity,
      minStockLevel,
      imageUrl: part.imageUrl || "",
    });
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Part updated");
    router.refresh();
  }

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault();
    setAdjusting(true);
    const res = await adjustPartStock({
      partId: part.id,
      delta: Number(delta),
      reason,
    });
    setAdjusting(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Stock adjusted");
    setDelta("");
    setReason("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/admin/inventory">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white">{part.name}</h1>
            <p className="text-xs text-zinc-400">SKU: {part.sku}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <PrintButton
            label="Print History"
            excel={{
              filename: `stock-history-${part.sku}.xlsx`,
              sheets: [
                {
                  name: "Stock Movements",
                  columns: ["Date", "Type", "Change", "Balance", "Reason", "By"],
                  rows: movements.map((m) => [
                    formatDhakaDateTime(m.createdAt),
                    m.type,
                    m.quantityDelta,
                    m.balanceAfter,
                    m.reason || "",
                    m.createdByName,
                  ]),
                },
              ],
            }}
          />
          <Badge variant={part.quantity <= part.minStockLevel ? "warning" : "success"}>
            Current Stock: {part.quantity}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Edit Part */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Part Details &amp; Pricing</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <Label>Part Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>SKU</Label>
                <Input value={sku} onChange={(e) => setSku(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Barcode</Label>
                <Input value={barcode} onChange={(e) => setBarcode(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Brand</Label>
                <Input value={brand} onChange={(e) => setBrand(e.target.value)} />
              </div>
              <div className="sm:col-span-2 space-y-1.5">
                <Label>Compatible Bike Models</Label>
                <Input value={compatibleModels} onChange={(e) => setCompatibleModels(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Cost Price (৳)</Label>
                <Input type="number" step="0.01" min="0" value={costPriceBdt} onChange={(e) => setCostPriceBdt(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Selling Price (৳)</Label>
                <Input type="number" step="0.01" min="0" value={sellingPriceBdt} onChange={(e) => setSellingPriceBdt(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Min Stock Level</Label>
                <Input type="number" min="0" value={minStockLevel} onChange={(e) => setMinStockLevel(e.target.value)} required />
              </div>
              <div className="sm:col-span-2 flex justify-end pt-2">
                <Button type="submit" disabled={saving}>
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Stock Adjustment */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <SlidersHorizontal className="h-5 w-5 text-orange-400" />
              Stock Adjustment
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdjust} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Quantity Change (+ or -)</Label>
                <Input
                  type="number"
                  placeholder="e.g. 5 or -2"
                  value={delta}
                  onChange={(e) => setDelta(e.target.value)}
                  required
                />
                <p className="text-xs text-zinc-500">
                  Use positive to add stock, negative to remove damaged/lost stock.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label>Reason *</Label>
                <Input
                  placeholder="e.g. Damaged on shelf, Physical count correction"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={adjusting}>
                {adjusting ? "Updating..." : "Apply Adjustment"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Stock History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5 text-sky-400" />
            Stock Movement History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {movements.length === 0 ? (
            <p className="text-sm text-zinc-500 py-4">No movements recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-zinc-800 text-xs text-zinc-400 uppercase">
                  <tr>
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Type</th>
                    <th className="py-2.5 pr-4">Change</th>
                    <th className="py-2.5 pr-4">Balance</th>
                    <th className="py-2.5 pr-4">Reason / Ref</th>
                    <th className="py-2.5">By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {movements.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 pr-4 text-zinc-400 whitespace-nowrap">
                        {formatDhakaDateTime(m.createdAt)}
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge variant="secondary">{m.type}</Badge>
                      </td>
                      <td
                        className={`py-2.5 pr-4 font-bold ${
                          m.quantityDelta > 0 ? "text-emerald-400" : "text-red-400"
                        }`}
                      >
                        {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-white">
                        {m.balanceAfter}
                      </td>
                      <td className="py-2.5 pr-4 text-zinc-300">
                        {m.reason || "—"}
                      </td>
                      <td className="py-2.5 text-zinc-400">{m.createdByName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
