import { Badge } from "@/components/ui/badge";

const STATUS_MAP: Record<
  string,
  { label: string; variant: "default" | "success" | "warning" | "destructive" | "secondary" | "info" }
> = {
  WAITING: { label: "Waiting", variant: "warning" },
  IN_PROGRESS: { label: "In Progress", variant: "info" },
  READY: { label: "Ready", variant: "success" },
  DELIVERED: { label: "Delivered", variant: "secondary" },
  VOIDED: { label: "Voided", variant: "destructive" },
  COMPLETED: { label: "Completed", variant: "success" },
  PARTIAL_RETURN: { label: "Partial Return", variant: "warning" },
  PENDING: { label: "Pending", variant: "warning" },
  CONFIRMED: { label: "Confirmed", variant: "info" },
  CONVERTED: { label: "Converted", variant: "success" },
  CANCELLED: { label: "Cancelled", variant: "destructive" },
};

export function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_MAP[status] ?? { label: status, variant: "secondary" as const };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}
