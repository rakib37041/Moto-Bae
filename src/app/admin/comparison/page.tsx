import { requireRole } from "@/lib/rbac";
import {
  getDhakaDateRange,
  getMonthComparisonRanges,
  toDhakaDateString,
} from "@/lib/timezone";
import { getFinancialReport } from "@/lib/reports";
import { ComparisonClient } from "@/components/admin/ComparisonClient";

export const dynamic = "force-dynamic";

export default async function ComparisonPage({
  searchParams,
}: {
  searchParams: Promise<{
    fromA?: string;
    toA?: string;
    fromB?: string;
    toB?: string;
  }>;
}) {
  await requireRole(["OWNER"]);
  const sp = await searchParams;

  const isCustom = Boolean(sp.fromA && sp.toA && sp.fromB && sp.toB);

  let startA: Date;
  let endA: Date;
  let startB: Date;
  let endB: Date;
  let fromA: string;
  let toA: string;
  let fromB: string;
  let toB: string;
  let labelA: string;
  let labelB: string;

  if (isCustom) {
    fromA = sp.fromA!;
    toA = sp.toA!;
    fromB = sp.fromB!;
    toB = sp.toB!;
    ({ start: startA, end: endA } = getDhakaDateRange(fromA, toA));
    ({ start: startB, end: endB } = getDhakaDateRange(fromB, toB));
    labelA = `${fromA} to ${toA}`;
    labelB = `${fromB} to ${toB}`;
  } else {
    const comp = getMonthComparisonRanges();
    startA = comp.currentStart;
    endA = comp.currentEnd;
    startB = comp.previousStart;
    endB = comp.previousEnd;
    fromA = toDhakaDateString(startA);
    toA = toDhakaDateString(new Date(endA.getTime() - 1));
    fromB = toDhakaDateString(startB);
    toB = toDhakaDateString(new Date(endB.getTime() - 1));
    labelA = `This Month (First ${comp.daysElapsed} days)`;
    labelB = `Last Month (First ${comp.daysElapsed} days)`;
  }

  const [reportA, reportB] = await Promise.all([
    getFinancialReport(startA, endA),
    getFinancialReport(startB, endB),
  ]);

  return (
    <ComparisonClient
      labelA={labelA}
      labelB={labelB}
      fromA={fromA}
      toA={toA}
      fromB={fromB}
      toB={toB}
      reportA={reportA}
      reportB={reportB}
    />
  );
}
