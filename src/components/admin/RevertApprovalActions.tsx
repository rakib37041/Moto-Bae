"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { reviewJobRevertRequest } from "@/actions/jobs";
import { Button } from "@/components/ui/button";

export function RevertApprovalActions({
  requestId,
  compact = false,
}: {
  requestId: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleReview(decision: "APPROVED" | "REJECTED") {
    setBusy(true);
    const res = await reviewJobRevertRequest({ requestId, decision });
    setBusy(false);
    if (res.error) return toast.error(res.error);
    toast.success(
      decision === "APPROVED" ? "Approved & status reverted" : "Revert request rejected"
    );
    router.refresh();
  }

  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <Button
        type="button"
        size="sm"
        disabled={busy}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          handleReview("APPROVED");
        }}
        className="h-8 px-2.5 text-xs gap-1"
      >
        <Check className="h-3.5 w-3.5" />
        {compact ? "Approve" : "Approve & Revert"}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={busy}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          handleReview("REJECTED");
        }}
        className="h-8 px-2.5 text-xs gap-1"
      >
        <X className="h-3.5 w-3.5" />
        Reject
      </Button>
    </div>
  );
}
