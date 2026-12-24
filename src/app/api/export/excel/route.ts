import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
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

  const wb = new ExcelJS.Workbook();
  const summarySheet = wb.addWorksheet("Financial Summary");
  summarySheet.columns = [
    { header: "Metric", key: "metric", width: 32 },
    { header: "Amount (BDT)", key: "amount", width: 20 },
  ];

  summarySheet.addRows([
    { metric: "Period", amount: `${from} to ${to}` },
    { metric: "Parts Sales", amount: paisaToBdtNumber(report.partsSalesPaisa) },
    { metric: "Service Charges", amount: paisaToBdtNumber(report.serviceChargesPaisa) },
    { metric: "Discounts", amount: paisaToBdtNumber(report.discountsPaisa) },
    { metric: "Returns", amount: paisaToBdtNumber(report.returnsPaisa) },
    { metric: "Net Revenue", amount: paisaToBdtNumber(report.revenuePaisa) },
    { metric: "Cost of Parts Sold", amount: paisaToBdtNumber(report.cogsPaisa) },
    { metric: "Gross Profit", amount: paisaToBdtNumber(report.grossProfitPaisa) },
    { metric: "Operating Expenses", amount: paisaToBdtNumber(report.operatingExpensesPaisa) },
    { metric: "Staff Salaries & Advances", amount: paisaToBdtNumber(report.staffSalariesPaisa) },
    { metric: "Net Profit", amount: paisaToBdtNumber(report.netProfitPaisa) },
    { metric: "Money Actually Received", amount: paisaToBdtNumber(report.moneyReceivedPaisa) },
    { metric: "Outstanding Dues", amount: paisaToBdtNumber(report.outstandingDuesPaisa) },
    { metric: "Stock Value (Cost)", amount: paisaToBdtNumber(report.stockCostValuePaisa) },
  ]);

  const partsSheet = wb.addWorksheet("Best Selling Parts");
  partsSheet.columns = [
    { header: "Part Name", key: "name", width: 35 },
    { header: "SKU", key: "sku", width: 18 },
    { header: "Qty Sold", key: "qty", width: 12 },
    { header: "Revenue (BDT)", key: "rev", width: 18 },
  ];
  partsSheet.addRows(
    report.bestSellingParts.map((p) => ({
      name: p.name,
      sku: p.sku,
      qty: p.qtySold,
      rev: paisaToBdtNumber(p.revenuePaisa),
    }))
  );

  const buffer = await wb.xlsx.writeBuffer();

  return new NextResponse(Buffer.from(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="moto-bae-report-${from}-to-${to}.xlsx"`,
    },
  });
}
