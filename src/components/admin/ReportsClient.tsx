"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileDown, FileSpreadsheet, Printer } from "lucide-react";
import { formatBdt } from "@/lib/money";
import type { FinancialReportData } from "@/lib/reports";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ReportsClient({
  from,
  to,
  todayStr,
  monthStartStr,
  report,
}: {
  from: string;
  to: string;
  todayStr: string;
  monthStartStr: string;
  report: FinancialReportData;
}) {
  const router = useRouter();
  const [fromDate, setFromDate] = useState(from);
  const [toDate, setToDate] = useState(to);

  function applyRange(f: string, t: string) {
    setFromDate(f);
    setToDate(t);
    router.push(`/admin/reports?from=${f}&to=${t}`);
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Financial Reports</h1>
          <p className="text-sm text-zinc-400">
            Showing {from} to {to} (Asia/Dhaka)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Save / Print PDF
          </Button>
          <a href={`/api/export/excel?from=${from}&to=${to}`}>
            <Button variant="secondary">
              <FileSpreadsheet className="h-4 w-4" />
              Excel (.xlsx)
            </Button>
          </a>
          <a href={`/api/export/csv?from=${from}&to=${to}`}>
            <Button variant="outline">
              <FileDown className="h-4 w-4" />
              CSV
            </Button>
          </a>
        </div>
      </div>

      {/* Date Range Controls */}
      <Card className="no-print">
        <CardContent className="p-4 flex flex-wrap items-end gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => applyRange(todayStr, todayStr)}
          >
            Today
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => applyRange(monthStartStr, todayStr)}
          >
            This Month
          </Button>
          <div className="space-y-1">
            <Label className="text-xs">From</Label>
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">To</Label>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
          <Button onClick={() => applyRange(fromDate, toDate)}>Apply</Button>
        </CardContent>
      </Card>

      {/* P&L Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-zinc-400">Net Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-white">{formatBdt(report.revenuePaisa)}</p>
            <p className="text-xs text-zinc-500 mt-1">
              Parts + Service − Discounts − Returns
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-zinc-400">Gross Profit</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-sky-400">{formatBdt(report.grossProfitPaisa)}</p>
            <p className="text-xs text-zinc-500 mt-1">
              COGS: {formatBdt(report.cogsPaisa)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-zinc-400">Net Profit</CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className={`text-2xl font-bold ${
                report.netProfitPaisa >= 0 ? "text-emerald-400" : "text-red-400"
              }`}
            >
              {formatBdt(report.netProfitPaisa)}
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              Expenses + Salaries: {formatBdt(report.totalExpensesPaisa)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-zinc-400">Money Actually Received</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-orange-400">
              {formatBdt(report.moneyReceivedPaisa)}
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              Total Outstanding Dues: {formatBdt(report.outstandingDuesPaisa)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Breakdown & Stock Value */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Profit &amp; Loss Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-zinc-400">Parts Sales (POS + Jobs)</span>
              <span>{formatBdt(report.partsSalesPaisa)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Service / Labour Charges</span>
              <span>{formatBdt(report.serviceChargesPaisa)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Discounts</span>
              <span className="text-red-400">-{formatBdt(report.discountsPaisa)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Returns</span>
              <span className="text-red-400">-{formatBdt(report.returnsPaisa)}</span>
            </div>
            <div className="flex justify-between font-bold pt-2 border-t border-zinc-800">
              <span>Net Revenue</span>
              <span>{formatBdt(report.revenuePaisa)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Cost of Parts Sold</span>
              <span className="text-red-400">-{formatBdt(report.cogsPaisa)}</span>
            </div>
            <div className="flex justify-between font-bold pt-2 border-t border-zinc-800">
              <span>Gross Profit</span>
              <span>{formatBdt(report.grossProfitPaisa)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Operating Expenses</span>
              <span className="text-red-400">-{formatBdt(report.operatingExpensesPaisa)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Staff Salaries &amp; Advances</span>
              <span className="text-red-400">-{formatBdt(report.staffSalariesPaisa)}</span>
            </div>
            <div className="flex justify-between font-bold text-base pt-2 border-t border-zinc-800">
              <span>Net Profit</span>
              <span className={report.netProfitPaisa >= 0 ? "text-emerald-400" : "text-red-400"}>
                {formatBdt(report.netProfitPaisa)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Best-Selling Parts &amp; Stock Value</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-lg bg-zinc-950 p-3 border border-zinc-800 text-sm">
              <div>
                <p className="text-xs text-zinc-400">Stock Value (Cost)</p>
                <p className="font-bold text-white">{formatBdt(report.stockCostValuePaisa)}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-400">Stock Value (Selling)</p>
                <p className="font-bold text-orange-400">{formatBdt(report.stockSellValuePaisa)}</p>
              </div>
            </div>

            {report.bestSellingParts.length === 0 ? (
              <p className="text-sm text-zinc-500">No parts sold in this period.</p>
            ) : (
              <div className="divide-y divide-zinc-800 text-sm">
                {report.bestSellingParts.map((p) => (
                  <div key={p.partId} className="py-2 flex justify-between items-center">
                    <div className="min-w-0">
                      <p className="font-medium text-white truncate">{p.name}</p>
                      <p className="text-xs text-zinc-400">{p.sku} • {p.qtySold} sold</p>
                    </div>
                    <span className="font-semibold text-orange-400">
                      {formatBdt(p.revenuePaisa)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
