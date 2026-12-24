import { formatBdt } from "@/lib/money";

export function MoneyDisplay({
  paisa,
  showDecimals = false,
  className = "",
}: {
  paisa: number;
  showDecimals?: boolean;
  className?: string;
}) {
  return <span className={className}>{formatBdt(paisa, showDecimals)}</span>;
}
