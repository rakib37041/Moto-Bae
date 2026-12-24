"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Search, AlertTriangle, Package, Upload } from "lucide-react";
import { toast } from "sonner";
import { createOrUpdatePart, createPartCategory } from "@/actions/inventory";
import { formatBdt } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { PrintButton } from "@/components/shared/PrintButton";

interface Category {
  id: string;
  name: string;
}

interface PartRow {
  id: string;
  name: string;
  sku: string;
  barcode: string | null;
  categoryId: string;
  categoryName: string;
  brand: string | null;
  compatibleModels: string[];
  costPricePaisa: number;
  sellingPricePaisa: number;
  quantity: number;
  minStockLevel: number;
  imageUrl: string | null;
}

export function InventoryClient({
  parts,
  categories,
}: {
  parts: PartRow[];
  categories: Category[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("ALL");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // New part form
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [brand, setBrand] = useState("");
  const [compatibleModels, setCompatibleModels] = useState("");
  const [costPriceBdt, setCostPriceBdt] = useState("");
  const [sellingPriceBdt, setSellingPriceBdt] = useState("");
  const [quantity, setQuantity] = useState("0");
  const [minStockLevel, setMinStockLevel] = useState("3");
  const [imageUrl, setImageUrl] = useState("");
  const [newCatName, setNewCatName] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return parts.filter((p) => {
      if (catFilter !== "ALL" && p.categoryId !== catFilter) return false;
      if (lowStockOnly && p.quantity > p.minStockLevel) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q)) ||
        (p.brand && p.brand.toLowerCase().includes(q)) ||
        p.compatibleModels.some((m) => m.toLowerCase().includes(q))
      );
    });
  }, [parts, search, catFilter, lowStockOnly]);

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Upload failed");
      } else {
        setImageUrl(data.url);
        toast.success("Image uploaded");
      }
    } catch {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function handleAddCategory() {
    if (!newCatName.trim()) return;
    const res = await createPartCategory(newCatName);
    if (res.error) {
      toast.error(res.error);
    } else if (res.category) {
      toast.success(`Category "${res.category.name}" added`);
      setCategoryId(res.category.id);
      setNewCatName("");
      router.refresh();
    }
  }

  async function handleCreatePart(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await createOrUpdatePart({
      name,
      sku,
      barcode,
      categoryId,
      brand,
      compatibleModels,
      costPriceBdt,
      sellingPriceBdt,
      quantity,
      minStockLevel,
      imageUrl,
    });
    setSaving(false);
    if (res.error) {
      toast.error(res.error);
      return;
    }
    toast.success("Part added to inventory");
    setShowModal(false);
    setName("");
    setSku("");
    setBarcode("");
    setBrand("");
    setCompatibleModels("");
    setCostPriceBdt("");
    setSellingPriceBdt("");
    setQuantity("0");
    setImageUrl("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Parts Inventory</h1>
          <p className="text-sm text-zinc-400">
            {parts.length} parts • {parts.filter((p) => p.quantity <= p.minStockLevel).length} low stock
          </p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
          <PrintButton
            label="Print Inventory"
            excel={{
              filename: "moto-bae-inventory.xlsx",
              sheets: [
                {
                  name: "Inventory",
                  columns: [
                    "Part Name",
                    "SKU",
                    "Category",
                    "Brand",
                    "Cost (BDT)",
                    "Sell (BDT)",
                    "Quantity",
                    "Min Stock",
                  ],
                  rows: filtered.map((p) => [
                    p.name,
                    p.sku,
                    p.categoryName,
                    p.brand || "",
                    p.costPricePaisa / 100,
                    p.sellingPricePaisa / 100,
                    p.quantity,
                    p.minStockLevel,
                  ]),
                },
              ],
            }}
          />
          <Button onClick={() => setShowModal(true)}>
            <Plus className="h-4 w-4" />
            Add New Part
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
          <Input
            placeholder="Search by name, SKU, barcode, brand, or bike model..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="md:w-52"
        >
          <option value="ALL">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Button
          variant={lowStockOnly ? "default" : "outline"}
          onClick={() => setLowStockOnly(!lowStockOnly)}
          className="gap-2"
        >
          <AlertTriangle className="h-4 w-4" />
          Low Stock Only
        </Button>
      </div>

      {/* Parts List */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-zinc-500">
            <Package className="mx-auto h-10 w-10 mb-2 opacity-50" />
            No parts match your search.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((part) => {
            const isLow = part.quantity <= part.minStockLevel;
            return (
              <Link key={part.id} href={`/admin/inventory/${part.id}`}>
                <Card className="h-full hover:border-orange-500/50 transition-colors">
                  <CardContent className="p-4 flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-11 w-11 rounded-lg border border-zinc-200 bg-zinc-100 overflow-hidden shrink-0 flex items-center justify-center">
                          {part.imageUrl ? (
                            <img
                              src={part.imageUrl}
                              alt={part.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Package className="h-5 w-5 text-zinc-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">
                            {part.name}
                          </p>
                          <p className="text-xs text-zinc-400">
                            {part.categoryName} • SKU: {part.sku}
                          </p>
                        </div>
                      </div>
                      <Badge variant={part.quantity === 0 ? "destructive" : isLow ? "warning" : "success"}>
                        {part.quantity} in stock
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between text-sm pt-2 border-t border-zinc-200">
                      <div>
                        <span className="text-zinc-500 text-xs">Cost: </span>
                        <span className="text-zinc-700 font-medium">
                          {formatBdt(part.costPricePaisa)}
                        </span>
                      </div>
                      <div>
                        <span className="text-zinc-500 text-xs">Sell: </span>
                        <span className="text-orange-600 font-bold">
                          {formatBdt(part.sellingPricePaisa)}
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      {/* Add Part Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-xl border border-zinc-800 bg-zinc-900 p-6 my-8">
            <h2 className="text-lg font-bold text-white mb-4">Add New Part</h2>
            <form onSubmit={handleCreatePart} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <Label>Part Name *</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label>SKU *</Label>
                  <Input value={sku} onChange={(e) => setSku(e.target.value)} required placeholder="OIL-MOT-7100" />
                </div>
                <div className="space-y-1.5">
                  <Label>Barcode</Label>
                  <Input value={barcode} onChange={(e) => setBarcode(e.target.value)} placeholder="Optional" />
                </div>
                <div className="space-y-1.5">
                  <Label>Category *</Label>
                  <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Quick New Category</Label>
                  <div className="flex gap-2">
                    <Input
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="New category..."
                    />
                    <Button type="button" variant="secondary" onClick={handleAddCategory}>
                      Add
                    </Button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Brand</Label>
                  <Input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Motul, NGK..." />
                </div>
                <div className="space-y-1.5">
                  <Label>Compatible Models (comma separated)</Label>
                  <Input value={compatibleModels} onChange={(e) => setCompatibleModels(e.target.value)} placeholder="R15 V3, FZS V3" />
                </div>
                <div className="space-y-1.5">
                  <Label>Cost Price (৳) *</Label>
                  <Input type="number" step="0.01" min="0" value={costPriceBdt} onChange={(e) => setCostPriceBdt(e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label>Selling Price (৳) *</Label>
                  <Input type="number" step="0.01" min="0" value={sellingPriceBdt} onChange={(e) => setSellingPriceBdt(e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label>Opening Quantity</Label>
                  <Input type="number" min="0" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label>Min Stock Alert Level</Label>
                  <Input type="number" min="0" value={minStockLevel} onChange={(e) => setMinStockLevel(e.target.value)} required />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <Label>Part Image</Label>
                  <div className="flex items-center gap-3">
                    <Input
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="Image URL or upload..."
                    />
                    <label className="h-11 inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-zinc-100 px-3.5 text-xs font-medium text-zinc-900 cursor-pointer hover:bg-zinc-200 shrink-0">
                      <Upload className="h-4 w-4" />
                      {uploading ? "Uploading..." : "Upload"}
                      <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploading} />
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-800">
                <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save Part"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
