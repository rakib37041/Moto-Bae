import { requireRole } from "@/lib/rbac";
import { getDhakaDateRange, toDhakaDateString } from "@/lib/timezone";
import { getFinancialReport } from "@/lib/reports";
import { ReportsClient } from "@/components/admin/ReportsClient";

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  await requireRole(["OWNER"]);
  const sp = await searchParams;
  const todayStr = toDhakaDateString();
  const monthStartStr = `${todayStr.slice(0, 7)}-01`;

  const from = sp.from || monthStartStr;
  const to = sp.to || todayStr;
  const { start, end } = getDhakaDateRange(from, to);

  const report = await getFinancialReport(start, end);

  return (
    <ReportsClient
      from={from}
      to={to}
      todayStr={todayStr}
      monthStartStr={monthStartStr}
      report={report}
    />
  );
}
