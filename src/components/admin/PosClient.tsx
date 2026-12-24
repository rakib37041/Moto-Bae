"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Printer,
  RotateCcw,
  Ban,
  FileSpreadsheet,
} from "lucide-react";
import { downloadExcelFile } from "@/lib/export-excel-client";
import { toast } from "sonner";
import { createPosSale, processSaleReturn, voidSale } from "@/actions/pos";
import { formatBdt } from "@/lib/money";
import { formatDhakaDateTime } from "@/lib/timezone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";

interface PosPart {
  id: string;
  name: string;
  sku: string;
  barcode: string | null;
  sellingPricePaisa: number;
  quantity: number;
  imageUrl?: string | null;
}

interface CartItem {
  part: PosPart;
  quantity: number;
}

interface RecentSale {
  id: string;
  invoiceNo: string;
  customerName: string | null;
  subtotalPaisa: number;
  discountPaisa: number;
  totalPaisa: number;
  paidPaisa: number;
  duePaisa: number;
  status: string;
  isVoided: boolean;
  createdAt: string;
  items: {
    id: string;
    partName: string;
    sku: string;
    quantity: number;
    returnedQty: number;
    unitPricePaisa: number;
    totalPaisa: number;
  }[];
}

interface InvoiceData {
  invoiceNo: string;
  createdAt: string;
  customer: { name: string; phone: string } | null;
  subtotalPaisa: number;
  discountPaisa: number;
  totalPaisa: number;
  paidPaisa: number;
  duePaisa: number;
  items: {
    name: string;
    sku: string;
    quantity: number;
    unitPricePaisa: number;
    totalPaisa: number;
  }[];
}

export function PosClient({
  parts,
  customers,
  recentSales,
  garageInfo,
  canVoid,
}: {
  parts: PosPart[];
  customers: { id: string; name: string; phone: string }[];
  recentSales: RecentSale[];
  garageInfo: { name: string; address: string; phone: string; header: string; footer: string };
  canVoid: boolean;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [discountBdt, setDiscountBdt] = useState("0");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "BKASH" | "NAGAD" | "CARD">("CASH");
  const [paidBdt, setPaidBdt] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Invoice print modal
  const [invoice, setInvoice] = useState<InvoiceData | null>(null);

  // Void / Return dialogs
  const [voidTarget, setVoidTarget] = useState<RecentSale | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [returnTarget, setReturnTarget] = useState<RecentSale | null>(null);
  const [returnReason, setReturnReason] = useState("");
  const [returnQtyMap, setReturnQtyMap] = useState<Record<string, number>>({});

  const filteredParts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return parts.slice(0, 24);
    return parts
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.barcode && p.barcode.toLowerCase().includes(q))
      )
      .slice(0, 24);
  }, [parts, search]);

  const subtotalPaisa = cart.reduce(
    (sum, c) => sum + c.quantity * c.part.sellingPricePaisa,
    0
  );
  const discountPaisa = Math.min(
    Math.round((parseFloat(discountBdt) || 0) * 100),
    subtotalPaisa
  );
  const totalPaisa = subtotalPaisa - discountPaisa;

  function addToCart(part: PosPart) {
    if (part.quantity <= 0) {
      toast.error(`${part.name} is out of stock`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.part.id === part.id);
      if (existing) {
        if (existing.quantity >= part.quantity) {
          toast.error(`Only ${part.quantity} in stock`);
          return prev;
        }
        return prev.map((c) =>
          c.part.id === part.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { part, quantity: 1 }];
    });
  }

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && search.trim()) {
      const exact = parts.find(
        (p) =>
          p.barcode?.toLowerCase() === search.trim().toLowerCase() ||
          p.sku.toLowerCase() === search.trim().toLowerCase()
      );
      if (exact) {
        e.preventDefault();
        addToCart(exact);
        setSearch("");
      }
    }
  }

  async function handleCheckout() {
    if (cart.length === 0) return toast.error("Add items to cart first");
    setSubmitting(true);
    const effectivePaidBdt = paidBdt.trim() === "" ? String(totalPaisa / 100) : paidBdt;

    const res = await createPosSale({
      customerId,
      customerName,
      customerPhone,
      discountBdt: discountBdt || "0",
      paidBdt: effectivePaidBdt,
      paymentMethod,
      items: cart.map((c) => ({ partId: c.part.id, quantity: c.quantity })),
    });
    setSubmitting(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success(`Sale ${res.sale?.invoiceNo} completed!`);
    setCart([]);
    setDiscountBdt("0");
    setPaidBdt("");
    setCustomerId("");
    setCustomerName("");
    setCustomerPhone("");
    if (res.sale) {
      setInvoice(res.sale);
    }
    router.refresh();
  }

  async function handleVoidConfirm() {
    if (!voidTarget) return;
    setSubmitting(true);
    const res = await voidSale(voidTarget.id, voidReason);
    setSubmitting(false);
    if (res.error) return toast.error(res.error);
    toast.success(`Sale ${voidTarget.invoiceNo} voided & stock restored`);
    setVoidTarget(null);
    setVoidReason("");
    router.refresh();
  }

  async function handleReturnSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!returnTarget) return;
    const items = Object.entries(returnQtyMap)
      .filter(([, qty]) => qty > 0)
      .map(([saleItemId, quantity]) => ({ saleItemId, quantity }));

    if (items.length === 0) return toast.error("Select at least 1 item to return");
    setSubmitting(true);
    const res = await processSaleReturn({
      saleId: returnTarget.id,
      reason: returnReason,
      items,
    });
    setSubmitting(false);
    if (res.error) return toast.error(res.error);
    toast.success("Return processed & stock restored");
    setReturnTarget(null);
    setReturnReason("");
    setReturnQtyMap({});
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="no-print">
        <h1 className="text-2xl font-bold text-white">Parts Sales (POS)</h1>
        <p className="text-sm text-zinc-400">
          Scan barcode or search by name/SKU to add parts to cart
        </p>
      </div>

      {/* POS Grid */}
      <div className="no-print grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Parts Search & Grid */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-3.5 h-4 w-4 text-zinc-500" />
            <Input
              placeholder="Search part name, SKU, or scan barcode (Enter)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              className="pl-9 h-12 text-base"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredParts.map((part) => (
              <button
                key={part.id}
                type="button"
                onClick={() => addToCart(part)}
                disabled={part.quantity <= 0}
                className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900 p-4 text-left hover:border-orange-500/60 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  {part.imageUrl && (
                    <img
                      src={part.imageUrl}
                      alt={part.name}
                      className="h-10 w-10 rounded-lg object-cover border border-zinc-200 shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-white text-sm line-clamp-2">
                      {part.name}
                    </p>
                    <p className="text-xs text-zinc-400 mt-0.5">SKU: {part.sku}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-base font-bold text-orange-400">
                    {formatBdt(part.sellingPricePaisa)}
                  </span>
                  <Badge variant={part.quantity > 0 ? "secondary" : "destructive"}>
                    {part.quantity} left
                  </Badge>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Cart & Checkout */}
        <div className="lg:col-span-5">
          <Card className="sticky top-4">
            <CardHeader className="border-b border-zinc-800">
              <CardTitle className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-orange-400" />
                Current Bill ({cart.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              {cart.length === 0 ? (
                <p className="text-sm text-zinc-500 py-8 text-center">
                  Tap a part on the left to add it to the bill.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {cart.map((c) => (
                    <div
                      key={c.part.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-zinc-950 p-2.5 border border-zinc-800"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-white truncate">
                          {c.part.name}
                        </p>
                        <p className="text-xs text-zinc-400">
                          {formatBdt(c.part.sellingPricePaisa)} each
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                          size="icon"
                          variant="outline"
                          className="h-8 w-8"
                          onClick={() =>
                            setCart((prev) =>
                              prev
                                .map((x) =>
                                  x.part.id === c.part.id
                                    ? { ...x, quantity: x.quantity - 1 }
                                    : x
                                )
                                .filter((x) => x.quantity > 0)
                            )
                          }
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-7 text-center text-sm font-bold">
                          {c.quantity}
                        </span>
                        <Button
                          size="icon"
                          variant="outline"
                          className="h-8 w-8"
                          onClick={() => addToCart(c.part)}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-red-400"
                          onClick={() =>
                            setCart((prev) =>
                              prev.filter((x) => x.part.id !== c.part.id)
                            )
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Customer & Payment */}
              <div className="space-y-3 pt-2 border-t border-zinc-800">
                <div className="space-y-1">
                  <Label className="text-xs">Customer (Required for Due)</Label>
                  <Select
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                  >
                    <option value="">Walk-in Customer</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone})
                      </option>
                    ))}
                  </Select>
                </div>

                {!customerId && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <Input
                      placeholder="New customer name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                    />
                    <Input
                      placeholder="Phone (017...)"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Discount (৳)</Label>
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      value={discountBdt}
                      onChange={(e) => setDiscountBdt(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Method</Label>
                    <Select
                      value={paymentMethod}
                      onChange={(e) =>
                        setPaymentMethod(e.target.value as typeof paymentMethod)
                      }
                    >
                      <option value="CASH">Cash</option>
                      <option value="BKASH">bKash</option>
                      <option value="NAGAD">Nagad</option>
                      <option value="CARD">Card</option>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">
                    Paid Amount (৳) — leave blank for full ({formatBdt(totalPaisa)})
                  </Label>
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    placeholder={String(totalPaisa / 100)}
                    value={paidBdt}
                    onChange={(e) => setPaidBdt(e.target.value)}
                  />
                </div>
              </div>

              {/* Totals */}
              <div className="rounded-lg bg-zinc-950 p-3 space-y-1 text-sm border border-zinc-800">
                <div className="flex justify-between text-zinc-400">
                  <span>Subtotal</span>
                  <span>{formatBdt(subtotalPaisa)}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Discount</span>
                  <span>-{formatBdt(discountPaisa)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-white pt-1 border-t border-zinc-800">
                  <span>Total</span>
                  <span className="text-orange-400">{formatBdt(totalPaisa)}</span>
                </div>
              </div>

              <Button
                size="lg"
                className="w-full text-base"
                disabled={cart.length === 0 || submitting}
                onClick={handleCheckout}
              >
                {submitting ? "Processing..." : `Complete Sale • ${formatBdt(totalPaisa)}`}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Sales */}
      <Card className="no-print">
        <CardHeader>
          <CardTitle>Recent Sales</CardTitle>
        </CardHeader>
        <CardContent>
          {recentSales.length === 0 ? (
            <p className="text-sm text-zinc-500">No sales yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-zinc-800 text-xs text-zinc-400 uppercase">
                  <tr>
                    <th className="py-2 pr-4">Invoice</th>
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">Customer</th>
                    <th className="py-2 pr-4">Total</th>
                    <th className="py-2 pr-4">Due</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {recentSales.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2.5 pr-4 font-medium text-white">{s.invoiceNo}</td>
                      <td className="py-2.5 pr-4 text-zinc-400 whitespace-nowrap">
                        {formatDhakaDateTime(s.createdAt)}
                      </td>
                      <td className="py-2.5 pr-4 text-zinc-300">
                        {s.customerName || "Walk-in"}
                      </td>
                      <td className="py-2.5 pr-4 font-medium">{formatBdt(s.totalPaisa)}</td>
                      <td className="py-2.5 pr-4 text-amber-400">
                        {s.duePaisa > 0 ? formatBdt(s.duePaisa) : "—"}
                      </td>
                      <td className="py-2.5 pr-4">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="py-2.5 text-right space-x-1 whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setInvoice({
                              invoiceNo: s.invoiceNo,
                              createdAt: s.createdAt,
                              customer: s.customerName
                                ? { name: s.customerName, phone: "" }
                                : null,
                              subtotalPaisa: s.subtotalPaisa,
                              discountPaisa: s.discountPaisa,
                              totalPaisa: s.totalPaisa,
                              paidPaisa: s.paidPaisa,
                              duePaisa: s.duePaisa,
                              items: s.items.map((i) => ({
                                name: i.partName,
                                sku: i.sku,
                                quantity: i.quantity,
                                unitPricePaisa: i.unitPricePaisa,
                                totalPaisa: i.totalPaisa,
                              })),
                            })
                          }
                        >
                          <Printer className="h-4 w-4" />
                        </Button>
                        {!s.isVoided && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setReturnTarget(s);
                              setReturnQtyMap({});
                            }}
                          >
                            <RotateCcw className="h-4 w-4 text-amber-400" />
                          </Button>
                        )}
                        {!s.isVoided && canVoid && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setVoidTarget(s)}
                          >
                            <Ban className="h-4 w-4 text-red-400" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Printable Invoice Modal */}
      {invoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 overflow-y-auto">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-white text-black p-6 shadow-2xl">
            <div className="text-center border-b border-gray-300 pb-3">
              <h2 className="text-xl font-bold">{garageInfo.name}</h2>
              <p className="text-xs text-gray-600">{garageInfo.address}</p>
              <p className="text-xs text-gray-600">{garageInfo.phone}</p>
              <p className="text-xs mt-1 font-medium">{garageInfo.header}</p>
            </div>

            <div className="py-3 text-xs flex justify-between border-b border-gray-200">
              <div>
                <p><strong>Invoice:</strong> {invoice.invoiceNo}</p>
                <p><strong>Customer:</strong> {invoice.customer?.name || "Walk-in"}</p>
              </div>
              <div className="text-right">
                <p>{formatDhakaDateTime(invoice.createdAt)}</p>
              </div>
            </div>

            <table className="w-full text-xs my-3">
              <thead>
                <tr className="border-b border-gray-300 text-left">
                  <th className="py-1">Item</th>
                  <th className="py-1 text-right">Qty</th>
                  <th className="py-1 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, idx) => (
                  <tr key={idx} className="border-b border-gray-100">
                    <td className="py-1.5">{item.name}</td>
                    <td className="py-1.5 text-right">{item.quantity}</td>
                    <td className="py-1.5 text-right">{formatBdt(item.totalPaisa)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="border-t border-gray-300 pt-2 text-xs space-y-1">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatBdt(invoice.subtotalPaisa)}</span>
              </div>
              {invoice.discountPaisa > 0 && (
                <div className="flex justify-between">
                  <span>Discount</span>
                  <span>-{formatBdt(invoice.discountPaisa)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-sm">
                <span>Total</span>
                <span>{formatBdt(invoice.totalPaisa)}</span>
              </div>
              <div className="flex justify-between">
                <span>Paid</span>
                <span>{formatBdt(invoice.paidPaisa)}</span>
              </div>
              {invoice.duePaisa > 0 && (
                <div className="flex justify-between font-bold text-red-600">
                  <span>Due</span>
                  <span>{formatBdt(invoice.duePaisa)}</span>
                </div>
              )}
            </div>

            <p className="text-[11px] text-center text-gray-500 mt-4 pt-3 border-t border-gray-200">
              {garageInfo.footer}
            </p>

            <div className="no-print flex gap-2 mt-5">
              <Button
                className="flex-1"
                onClick={() => window.print()}
              >
                <Printer className="h-4 w-4" />
                Print Invoice
              </Button>
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() =>
                  downloadExcelFile(`invoice-${invoice.invoiceNo}.xlsx`, [
                    {
                      name: "Invoice",
                      columns: ["Item", "SKU", "Qty", "Unit Price (BDT)", "Total (BDT)"],
                      rows: [
                        ...invoice.items.map((i) => [
                          i.name,
                          i.sku,
                          i.quantity,
                          i.unitPricePaisa / 100,
                          i.totalPaisa / 100,
                        ]),
                        ["Subtotal", "", "", "", invoice.subtotalPaisa / 100],
                        ["Discount", "", "", "", -invoice.discountPaisa / 100],
                        ["Total", "", "", "", invoice.totalPaisa / 100],
                        ["Paid", "", "", "", invoice.paidPaisa / 100],
                        ["Due", "", "", "", invoice.duePaisa / 100],
                      ],
                    },
                  ])
                }
              >
                <FileSpreadsheet className="h-4 w-4" />
                Excel
              </Button>
              <Button
                variant="outline"
                className="flex-1 text-black border-gray-300 hover:bg-gray-100"
                onClick={() => setInvoice(null)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Void Sale Dialog */}
      <ConfirmDialog
        open={Boolean(voidTarget)}
        title={`Void Sale ${voidTarget?.invoiceNo}?`}
        description="This will mark the invoice as VOIDED, void its payments, and restore all remaining items back to stock."
        confirmLabel="Void Sale"
        loading={submitting}
        onCancel={() => setVoidTarget(null)}
        onConfirm={handleVoidConfirm}
      >
        <div className="space-y-1.5">
          <Label>Reason for voiding *</Label>
          <Input
            value={voidReason}
            onChange={(e) => setVoidReason(e.target.value)}
            placeholder="e.g. Wrong item billed"
          />
        </div>
      </ConfirmDialog>

      {/* Return Items Modal */}
      {returnTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-lg rounded-xl border border-zinc-800 bg-zinc-900 p-6">
            <h2 className="text-lg font-bold text-white mb-4">
              Return Items — {returnTarget.invoiceNo}
            </h2>
            <form onSubmit={handleReturnSubmit} className="space-y-4">
              <div className="space-y-2">
                {returnTarget.items.map((item) => {
                  const maxQty = item.quantity - item.returnedQty;
                  if (maxQty <= 0) return null;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-lg bg-zinc-950 p-3 border border-zinc-800"
                    >
                      <div>
                        <p className="text-sm font-medium text-white">{item.partName}</p>
                        <p className="text-xs text-zinc-400">
                          Bought: {item.quantity} • Returnable: {maxQty}
                        </p>
                      </div>
                      <Input
                        type="number"
                        min="0"
                        max={maxQty}
                        className="w-20"
                        value={returnQtyMap[item.id] ?? 0}
                        onChange={(e) =>
                          setReturnQtyMap((prev) => ({
                            ...prev,
                            [item.id]: Math.min(maxQty, Math.max(0, Number(e.target.value))),
                          }))
                        }
                      />
                    </div>
                  );
                })}
              </div>
              <div className="space-y-1.5">
                <Label>Return Reason *</Label>
                <Input
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  placeholder="e.g. Wrong size / customer changed mind"
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setReturnTarget(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Processing..." : "Confirm Return"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
