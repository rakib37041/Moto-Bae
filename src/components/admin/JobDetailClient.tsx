"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Printer,
  Ban,
  CheckCircle2,
  Banknote,
  FileSpreadsheet,
  RotateCcw,
  Lock,
} from "lucide-react";
import { downloadExcelFile } from "@/lib/export-excel-client";
import { toast } from "sonner";
import {
  addPartToJob,
  removePartFromJob,
  updateJobDetails,
  recordJobPayment,
  voidServiceJob,
  requestJobStatusRevert,
  reviewJobRevertRequest,
} from "@/actions/jobs";
import { formatBdt } from "@/lib/money";
import { formatDhakaDateTime } from "@/lib/timezone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";

interface JobData {
  id: string;
  jobNo: string;
  status: string;
  isVoided: boolean;
  problem: string;
  mileage: number | null;
  notes: string | null;
  assignedMechanicId: string | null;
  labourChargePaisa: number;
  partsTotalPaisa: number;
  discountPaisa: number;
  totalPaisa: number;
  paidPaisa: number;
  duePaisa: number;
  createdAt: string;
  customer: { id: string; name: string; phone: string };
  bike: { registrationNo: string; model: string };
  parts: {
    id: string;
    partName: string;
    sku: string;
    quantity: number;
    unitPricePaisa: number;
    totalPaisa: number;
  }[];
  payments: {
    id: string;
    amountPaisa: number;
    method: string;
    createdAt: string;
  }[];
}

export function JobDetailClient({
  job,
  availableParts,
  mechanics,
  garageInfo,
  canVoid,
  userRole,
  revertRequests,
}: {
  job: JobData;
  availableParts: { id: string; name: string; sku: string; sellingPricePaisa: number; quantity: number }[];
  mechanics: { id: string; name: string }[];
  garageInfo: { name: string; address: string; phone: string; header: string; footer: string };
  canVoid: boolean;
  userRole: string;
  revertRequests: {
    id: string;
    fromStatus: string;
    toStatus: string;
    note: string | null;
    status: string;
    requestedByName: string;
    reviewedByName: string | null;
    reviewNote: string | null;
    createdAt: string;
  }[];
}) {
  const router = useRouter();
  const [partId, setPartId] = useState(availableParts[0]?.id || "");
  const [partQty, setPartQty] = useState("1");
  const [labourBdt, setLabourBdt] = useState(String(job.labourChargePaisa / 100));
  const [discountBdt, setDiscountBdt] = useState(String(job.discountPaisa / 100));
  const [mechanicId, setMechanicId] = useState(job.assignedMechanicId || "");
  const [payAmountBdt, setPayAmountBdt] = useState(
    job.duePaisa > 0 ? String(job.duePaisa / 100) : ""
  );
  const [payMethod, setPayMethod] = useState<"CASH" | "BKASH" | "NAGAD" | "CARD">("CASH");
  const [busy, setBusy] = useState(false);
  const [showPrint, setShowPrint] = useState(false);
  const [showVoid, setShowVoid] = useState(false);
  const [voidReason, setVoidReason] = useState("");
  const [showRevertModal, setShowRevertModal] = useState(false);
  const [revertTargetStatus, setRevertTargetStatus] = useState<"WAITING" | "IN_PROGRESS" | "READY">("WAITING");
  const [revertNote, setRevertNote] = useState("");

  const statuses: ("WAITING" | "IN_PROGRESS" | "READY" | "DELIVERED")[] = [
    "WAITING",
    "IN_PROGRESS",
    "READY",
    "DELIVERED",
  ];
  const currIdx = statuses.indexOf(job.status as typeof statuses[number]);
  const prevStatuses = statuses.slice(0, Math.max(0, currIdx)) as ("WAITING" | "IN_PROGRESS" | "READY")[];
  const pendingRevert = revertRequests.find((r) => r.status === "PENDING");
  const isOwner = userRole === "OWNER";

  async function handleStatusChange(nextStatus: "WAITING" | "IN_PROGRESS" | "READY" | "DELIVERED") {
    setBusy(true);
    const res = await updateJobDetails({ jobId: job.id, status: nextStatus });
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success(`Job marked as ${nextStatus.replace("_", " ")}`);
    router.refresh();
  }

  async function handleRevertSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    if (isOwner) {
      const res = await updateJobDetails({
        jobId: job.id,
        status: revertTargetStatus,
        revertNote,
      });
      setBusy(false);
      if (res.error) return toast.error(res.error);
      toast.success(`Status reverted to ${revertTargetStatus.replace("_", " ")}`);
    } else {
      const res = await requestJobStatusRevert({
        jobId: job.id,
        toStatus: revertTargetStatus,
        note: revertNote,
      });
      setBusy(false);
      if (res.error) return toast.error(res.error);
      toast.success("Revert request sent to Owner for approval");
    }
    setShowRevertModal(false);
    setRevertNote("");
    router.refresh();
  }

  async function handleReviewRevert(requestId: string, decision: "APPROVED" | "REJECTED") {
    setBusy(true);
    const res = await reviewJobRevertRequest({ requestId, decision });
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success(decision === "APPROVED" ? "Status reverted!" : "Revert request rejected");
    router.refresh();
  }

  async function handleAddPart(e: React.FormEvent) {
    e.preventDefault();
    if (!partId) return;
    setBusy(true);
    const res = await addPartToJob({
      jobId: job.id,
      partId,
      quantity: Number(partQty),
    });
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success("Part added to job");
    setPartQty("1");
    router.refresh();
  }

  async function handleRemovePart(jobPartId: string) {
    setBusy(true);
    const res = await removePartFromJob(jobPartId);
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success("Part removed & stock restored");
    router.refresh();
  }

  async function handleSaveCharges(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await updateJobDetails({
      jobId: job.id,
      assignedMechanicId: mechanicId || null,
      labourChargeBdt: labourBdt || "0",
      discountBdt: discountBdt || "0",
    });
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success("Job charges updated");
    router.refresh();
  }

  async function handlePayment(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await recordJobPayment({
      jobId: job.id,
      amountBdt: payAmountBdt,
      method: payMethod,
    });
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success("Payment recorded");
    setPayAmountBdt("");
    router.refresh();
  }

  async function handleVoidConfirm() {
    setBusy(true);
    const res = await voidServiceJob(job.id, voidReason);
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success("Job voided & parts returned to stock");
    setShowVoid(false);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link href="/admin/jobs">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-white">{job.jobNo}</h1>
              <StatusBadge status={job.status} />
            </div>
            <p className="text-xs text-zinc-400">
              {job.bike.model} ({job.bike.registrationNo}) • {job.customer.name} ({job.customer.phone})
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setShowPrint(true)}>
            <Printer className="h-4 w-4" />
            Job Invoice
          </Button>
          {canVoid && !job.isVoided && (
            <Button variant="destructive" onClick={() => setShowVoid(true)}>
              <Ban className="h-4 w-4" />
              Void Job
            </Button>
          )}
        </div>
      </div>

      {/* Status Stepper */}
      {!job.isVoided && (
        <Card className="no-print">
          <CardContent className="p-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              {statuses.map((st, idx) => {
                const isCurrent = job.status === st;
                const isPrevious = idx < currIdx;
                return (
                  <Button
                    key={st}
                    size="lg"
                    variant={isCurrent ? "default" : "outline"}
                    disabled={busy || isCurrent || isPrevious}
                    onClick={() => handleStatusChange(st)}
                    className={`flex-1 min-w-[120px] ${
                      isPrevious ? "opacity-45 cursor-not-allowed" : ""
                    }`}
                  >
                    {isCurrent && <CheckCircle2 className="h-4 w-4" />}
                    {isPrevious && <Lock className="h-3.5 w-3.5" />}
                    {st.replace("_", " ")}
                  </Button>
                );
              })}
            </div>

            {prevStatuses.length > 0 && !pendingRevert && (
              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="text-xs text-zinc-600 hover:text-zinc-950 gap-1.5"
                  onClick={() => {
                    setRevertTargetStatus(prevStatuses[prevStatuses.length - 1]);
                    setShowRevertModal(true);
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {isOwner ? "Revert to Previous Status" : "Request Revert (Needs Owner Approval)"}
                </Button>
              </div>
            )}

            {pendingRevert && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5 text-sm">
                  <p className="font-semibold text-amber-900">
                    Revert Request: {pendingRevert.fromStatus.replace("_", " ")} →{" "}
                    {pendingRevert.toStatus.replace("_", " ")}
                  </p>
                  <p className="text-xs text-amber-800">
                    Requested by {pendingRevert.requestedByName}
                    {pendingRevert.note ? ` • Note: "${pendingRevert.note}"` : ""}
                  </p>
                </div>
                {isOwner ? (
                  <div className="flex gap-2 shrink-0">
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() => handleReviewRevert(pendingRevert.id, "APPROVED")}
                    >
                      Approve &amp; Revert
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => handleReviewRevert(pendingRevert.id, "REJECTED")}
                    >
                      Reject
                    </Button>
                  </div>
                ) : (
                  <span className="text-xs font-semibold text-amber-700 shrink-0">
                    Awaiting Owner Approval
                  </span>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="no-print grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 cols: Problem & Parts Used */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Bike &amp; Problem</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="text-zinc-300">{job.problem}</p>
              {job.mileage && (
                <p className="text-xs text-zinc-400">Mileage: {job.mileage.toLocaleString()} km</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Parts Used</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!job.isVoided && (
                <form onSubmit={handleAddPart} className="flex flex-col sm:flex-row gap-2">
                  <Select
                    value={partId}
                    onChange={(e) => setPartId(e.target.value)}
                    className="flex-1"
                  >
                    {availableParts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sku}) — {formatBdt(p.sellingPricePaisa)} ({p.quantity} left)
                      </option>
                    ))}
                  </Select>
                  <Input
                    type="number"
                    min="1"
                    className="sm:w-24"
                    value={partQty}
                    onChange={(e) => setPartQty(e.target.value)}
                    required
                  />
                  <Button type="submit" disabled={busy}>
                    <Plus className="h-4 w-4" />
                    Add Part
                  </Button>
                </form>
              )}

              {job.parts.length === 0 ? (
                <p className="text-sm text-zinc-500">No parts added to this job yet.</p>
              ) : (
                <div className="divide-y divide-zinc-800">
                  {job.parts.map((p) => (
                    <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-white">{p.partName}</p>
                        <p className="text-xs text-zinc-400">
                          {p.quantity} × {formatBdt(p.unitPricePaisa)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-white">
                          {formatBdt(p.totalPaisa)}
                        </span>
                        {!job.isVoided && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-red-400"
                            onClick={() => handleRemovePart(p.id)}
                            disabled={busy}
                          >
                            <Trash2 className="h-4 w-4" />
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

        {/* Right col: Charges & Payment */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Mechanic &amp; Charges</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveCharges} className="space-y-3">
                <div className="space-y-1">
                  <Label className="text-xs">Assigned Mechanic</Label>
                  <Select value={mechanicId} onChange={(e) => setMechanicId(e.target.value)} disabled={job.isVoided}>
                    <option value="">Unassigned</option>
                    {mechanics.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Labour Charge (৳)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    value={labourBdt}
                    onChange={(e) => setLabourBdt(e.target.value)}
                    disabled={job.isVoided}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Discount (৳)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    value={discountBdt}
                    onChange={(e) => setDiscountBdt(e.target.value)}
                    disabled={job.isVoided}
                  />
                </div>
                {!job.isVoided && (
                  <Button type="submit" variant="secondary" className="w-full" disabled={busy}>
                    Save Charges
                  </Button>
                )}
              </form>

              <div className="mt-4 pt-4 border-t border-zinc-800 space-y-1.5 text-sm">
                <div className="flex justify-between text-zinc-400">
                  <span>Parts Total</span>
                  <span>{formatBdt(job.partsTotalPaisa)}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Labour</span>
                  <span>{formatBdt(job.labourChargePaisa)}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Discount</span>
                  <span>-{formatBdt(job.discountPaisa)}</span>
                </div>
                <div className="flex justify-between font-bold text-base text-white pt-1 border-t border-zinc-800">
                  <span>Total</span>
                  <span className="text-orange-400">{formatBdt(job.totalPaisa)}</span>
                </div>
                <div className="flex justify-between text-emerald-400">
                  <span>Paid</span>
                  <span>{formatBdt(job.paidPaisa)}</span>
                </div>
                <div className="flex justify-between font-bold text-amber-400">
                  <span>Due</span>
                  <span>{formatBdt(job.duePaisa)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {!job.isVoided && job.duePaisa > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Banknote className="h-4 w-4 text-emerald-400" />
                  Collect Payment
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePayment} className="space-y-3">
                  <Input
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder="Amount (৳)"
                    value={payAmountBdt}
                    onChange={(e) => setPayAmountBdt(e.target.value)}
                    required
                  />
                  <Select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as typeof payMethod)}
                  >
                    <option value="CASH">Cash</option>
                    <option value="BKASH">bKash</option>
                    <option value="NAGAD">Nagad</option>
                    <option value="CARD">Card</option>
                  </Select>
                  <Button type="submit" className="w-full" disabled={busy}>
                    Record Payment
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Printable Job Invoice */}
      {showPrint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 overflow-y-auto">
          <div className="w-full max-w-md rounded-xl bg-white text-black p-6 shadow-2xl">
            <div className="text-center border-b border-gray-300 pb-3">
              <h2 className="text-xl font-bold">{garageInfo.name}</h2>
              <p className="text-xs text-gray-600">{garageInfo.address}</p>
              <p className="text-xs text-gray-600">{garageInfo.phone}</p>
            </div>
            <div className="py-3 text-xs space-y-1 border-b border-gray-200">
              <p><strong>Job #:</strong> {job.jobNo}</p>
              <p><strong>Customer:</strong> {job.customer.name} ({job.customer.phone})</p>
              <p><strong>Bike:</strong> {job.bike.model} • {job.bike.registrationNo}</p>
              <p><strong>Date:</strong> {formatDhakaDateTime(job.createdAt)}</p>
            </div>
            <table className="w-full text-xs my-3">
              <thead>
                <tr className="border-b border-gray-300 text-left">
                  <th className="py-1">Description</th>
                  <th className="py-1 text-right">Qty</th>
                  <th className="py-1 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {job.parts.map((p) => (
                  <tr key={p.id} className="border-b border-gray-100">
                    <td className="py-1">{p.partName}</td>
                    <td className="py-1 text-right">{p.quantity}</td>
                    <td className="py-1 text-right">{formatBdt(p.totalPaisa)}</td>
                  </tr>
                ))}
                <tr className="border-b border-gray-100">
                  <td className="py-1">Service / Labour Charge</td>
                  <td className="py-1 text-right">1</td>
                  <td className="py-1 text-right">{formatBdt(job.labourChargePaisa)}</td>
                </tr>
              </tbody>
            </table>
            <div className="border-t border-gray-300 pt-2 text-xs space-y-1">
              {job.discountPaisa > 0 && (
                <div className="flex justify-between">
                  <span>Discount</span>
                  <span>-{formatBdt(job.discountPaisa)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-sm">
                <span>Total</span>
                <span>{formatBdt(job.totalPaisa)}</span>
              </div>
              <div className="flex justify-between">
                <span>Paid</span>
                <span>{formatBdt(job.paidPaisa)}</span>
              </div>
              {job.duePaisa > 0 && (
                <div className="flex justify-between font-bold text-red-600">
                  <span>Due</span>
                  <span>{formatBdt(job.duePaisa)}</span>
                </div>
              )}
            </div>
            <p className="text-[11px] text-center text-gray-500 mt-4 pt-2 border-t border-gray-200">
              {garageInfo.footer}
            </p>
            <div className="no-print flex gap-2 mt-4">
              <Button className="flex-1" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Print
              </Button>
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() =>
                  downloadExcelFile(`job-${job.jobNo}.xlsx`, [
                    {
                      name: "Job Invoice",
                      columns: ["Description", "Qty", "Unit Price (BDT)", "Total (BDT)"],
                      rows: [
                        ...job.parts.map((p) => [
                          p.partName,
                          p.quantity,
                          p.unitPricePaisa / 100,
                          p.totalPaisa / 100,
                        ]),
                        ["Service / Labour Charge", 1, job.labourChargePaisa / 100, job.labourChargePaisa / 100],
                        ["Discount", "", "", -job.discountPaisa / 100],
                        ["Total", "", "", job.totalPaisa / 100],
                        ["Paid", "", "", job.paidPaisa / 100],
                        ["Due", "", "", job.duePaisa / 100],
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
                onClick={() => setShowPrint(false)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={showVoid}
        title={`Void Job ${job.jobNo}?`}
        description="This will mark the job as VOIDED and return all used parts back to stock."
        confirmLabel="Void Job"
        loading={busy}
        onCancel={() => setShowVoid(false)}
        onConfirm={handleVoidConfirm}
      >
        <div className="space-y-1">
          <Label>Reason *</Label>
          <Input
            value={voidReason}
            onChange={(e) => setVoidReason(e.target.value)}
            placeholder="e.g. Customer cancelled before work started"
          />
        </div>
      </ConfirmDialog>

      {showRevertModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-zinc-950 mb-1">
              {isOwner ? "Revert Job Status" : "Request Status Revert"}
            </h2>
            <p className="text-xs text-zinc-500 mb-4">
              {isOwner
                ? "Select the previous status to revert this job to."
                : "Moving a job backward requires Owner approval. You can include an optional note."}
            </p>
            <form onSubmit={handleRevertSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Target Previous Status</Label>
                <Select
                  value={revertTargetStatus}
                  onChange={(e) =>
                    setRevertTargetStatus(e.target.value as typeof revertTargetStatus)
                  }
                >
                  {prevStatuses.map((st) => (
                    <option key={st} value={st}>
                      {st.replace("_", " ")}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Note (Optional)</Label>
                <Input
                  value={revertNote}
                  onChange={(e) => setRevertNote(e.target.value)}
                  placeholder="e.g. Customer asked for an extra check..."
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowRevertModal(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={busy}>
                  {busy
                    ? "Sending..."
                    : isOwner
                    ? "Revert Status"
                    : "Send Request to Owner"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
