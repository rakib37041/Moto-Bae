"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";
import { formatBdt, paisaToBdtNumber } from "@/lib/money";
import type { FinancialReportData } from "@/lib/reports";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PrintButton } from "@/components/shared/PrintButton";

function pctChange(curr: number, prev: number): string {
  if (prev === 0) return curr === 0 ? "0%" : "+100%";
  const pct = ((curr - prev) / Math.abs(prev)) * 100;
  return `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`;
}

export function ComparisonClient({
  labelA,
  labelB,
  fromA,
  toA,
  fromB,
  toB,
  reportA,
  reportB,
}: {
  labelA: string;
  labelB: string;
  fromA: string;
  toA: string;
  fromB: string;
  toB: string;
  reportA: FinancialReportData;
  reportB: FinancialReportData;
}) {
  const router = useRouter();
  const [aFrom, setAFrom] = useState(fromA);
  const [aTo, setATo] = useState(toA);
  const [bFrom, setBFrom] = useState(fromB);
  const [bTo, setBTo] = useState(toB);

  const metrics = [
    { name: "Revenue", a: reportA.revenuePaisa, b: reportB.revenuePaisa, isMoney: true },
    { name: "Expenses", a: reportA.totalExpensesPaisa, b: reportB.totalExpensesPaisa, isMoney: true },
    { name: "Net Profit", a: reportA.netProfitPaisa, b: reportB.netProfitPaisa, isMoney: true },
    { name: "Jobs Completed", a: reportA.jobsCompletedCount, b: reportB.jobsCompletedCount, isMoney: false },
    { name: "Parts Sold", a: reportA.partsSoldCount, b: reportB.partsSoldCount, isMoney: false },
  ];

  const chartData = [
    {
      name: "Revenue",
      [labelA]: paisaToBdtNumber(reportA.revenuePaisa),
      [labelB]: paisaToBdtNumber(reportB.revenuePaisa),
    },
    {
      name: "Expenses",
      [labelA]: paisaToBdtNumber(reportA.totalExpensesPaisa),
      [labelB]: paisaToBdtNumber(reportB.totalExpensesPaisa),
    },
    {
      name: "Net Profit",
      [labelA]: paisaToBdtNumber(reportA.netProfitPaisa),
      [labelB]: paisaToBdtNumber(reportB.netProfitPaisa),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Period Comparison</h1>
          <p className="text-sm text-zinc-400">
            {labelA} vs {labelB} (same-day count for unfinished month)
          </p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <PrintButton
            label="Print / PDF"
            excel={{
              filename: `comparison-${fromA}-vs-${fromB}.xlsx`,
              sheets: [
                {
                  name: "Comparison",
                  columns: ["Metric", labelA, labelB, "Change"],
                  rows: metrics.map((m) => [
                    m.name,
                    m.isMoney ? paisaToBdtNumber(m.a) : m.a,
                    m.isMoney ? paisaToBdtNumber(m.b) : m.b,
                    m.isMoney ? paisaToBdtNumber(m.a - m.b) : m.a - m.b,
                  ]),
                },
              ],
            }}
          />
          <Button variant="outline" onClick={() => router.push("/admin/comparison")}>
            Reset to This Month vs Prev Month
          </Button>
        </div>
      </div>

      {/* Custom Range Picker */}
      <Card>
        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
          <div className="space-y-1">
            <Label className="text-xs">Current From</Label>
            <Input type="date" value={aFrom} onChange={(e) => setAFrom(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Current To</Label>
            <Input type="date" value={aTo} onChange={(e) => setATo(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Previous From</Label>
            <Input type="date" value={bFrom} onChange={(e) => setBFrom(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Previous To</Label>
            <Input type="date" value={bTo} onChange={(e) => setBTo(e.target.value)} />
          </div>
          <Button
            onClick={() =>
              router.push(
                `/admin/comparison?fromA=${aFrom}&toA=${aTo}&fromB=${bFrom}&toB=${bTo}`
              )
            }
          >
            Compare
          </Button>
        </CardContent>
      </Card>

      {/* Metrics Comparison Table */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {metrics.map((m) => {
          const diff = m.a - m.b;
          return (
            <Card key={m.name}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-zinc-400">{m.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="text-xl font-bold text-white">
                  {m.isMoney ? formatBdt(m.a) : m.a}
                </p>
                <p className="text-xs text-zinc-400">
                  Prev: {m.isMoney ? formatBdt(m.b) : m.b}
                </p>
                <p
                  className={`text-xs font-semibold ${
                    diff >= 0 ? "text-emerald-400" : "text-red-400"
                  }`}
                >
                  {diff >= 0 ? "+" : ""}
                  {m.isMoney ? formatBdt(diff) : diff} ({pctChange(m.a, m.b)})
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Recharts Bar Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Financial Comparison (BDT ৳)</CardTitle>
        </CardHeader>
        <CardContent className="h-64 sm:h-80 min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="name" stroke="#a1a1aa" />
              <YAxis stroke="#a1a1aa" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#18181b",
                  borderColor: "#3f3f46",
                  color: "#fff",
                }}
              />
              <Legend />
              <Bar dataKey={labelA} fill="#f97316" radius={[6, 6, 0, 0]} />
              <Bar dataKey={labelB} fill="#38bdf8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
