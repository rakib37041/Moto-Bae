import { NextRequest, NextResponse } from "next/server";
import { requireApiRole } from "@/lib/rbac";
import { getDhakaDateRange, toDhakaDateString } from "@/lib/timezone";
import { getFinancialReport } from "@/lib/reports";
import { paisaToBdtNumber } from "@/lib/money";

export async function GET(req: NextRequest) {
  try {
    await requireApiRole(["OWNER"]);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "UNAUTHORIZED";
    return NextResponse.json({ error: msg }, { status: msg === "FORBIDDEN" ? 403 : 401 });
  }

  const today = toDhakaDateString();
  const from = req.nextUrl.searchParams.get("from") || today;
  const to = req.nextUrl.searchParams.get("to") || today;
  const { start, end } = getDhakaDateRange(from, to);
  const report = await getFinancialReport(start, end);

  const rows = [
    ["Metric", "Amount (BDT)"],
    ["Period", `${from} to ${to}`],
    ["Parts Sales", String(paisaToBdtNumber(report.partsSalesPaisa))],
    ["Service Charges", String(paisaToBdtNumber(report.serviceChargesPaisa))],
    ["Discounts", String(paisaToBdtNumber(report.discountsPaisa))],
    ["Returns", String(paisaToBdtNumber(report.returnsPaisa))],
    ["Net Revenue", String(paisaToBdtNumber(report.revenuePaisa))],
    ["Cost of Parts Sold (COGS)", String(paisaToBdtNumber(report.cogsPaisa))],
    ["Gross Profit", String(paisaToBdtNumber(report.grossProfitPaisa))],
    ["Operating Expenses", String(paisaToBdtNumber(report.operatingExpensesPaisa))],
    ["Staff Salaries & Advances", String(paisaToBdtNumber(report.staffSalariesPaisa))],
    ["Net Profit", String(paisaToBdtNumber(report.netProfitPaisa))],
    ["Money Actually Received", String(paisaToBdtNumber(report.moneyReceivedPaisa))],
    ["Total Outstanding Dues", String(paisaToBdtNumber(report.outstandingDuesPaisa))],
    ["Stock Value (Cost)", String(paisaToBdtNumber(report.stockCostValuePaisa))],
    ["Stock Value (Selling)", String(paisaToBdtNumber(report.stockSellValuePaisa))],
    [],
    ["Best-Selling Parts", "Qty Sold", "Revenue (BDT)"],
    ...report.bestSellingParts.map((p) => [
      `${p.name} (${p.sku})`,
      String(p.qtySold),
      String(paisaToBdtNumber(p.revenuePaisa)),
    ]),
  ];

  const csv =
    "\uFEFF" +
    rows
      .map((r) =>
        r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      )
      .join("\r\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="moto-bae-report-${from}-to-${to}.csv"`,
    },
  });
}
