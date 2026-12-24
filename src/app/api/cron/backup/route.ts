import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [parts, customers, sales, jobs, expenses, staffPayments, dailyClosings] =
    await Promise.all([
      prisma.part.findMany(),
      prisma.customer.findMany({ include: { bikes: true } }),
      prisma.sale.findMany({ include: { items: true, returns: true } }),
      prisma.serviceJob.findMany({ include: { parts: true } }),
      prisma.expense.findMany(),
      prisma.staffPayment.findMany(),
      prisma.dailyClosing.findMany(),
    ]);

  const snapshot = {
    generatedAt: new Date().toISOString(),
    counts: {
      parts: parts.length,
      customers: customers.length,
      sales: sales.length,
      jobs: jobs.length,
      expenses: expenses.length,
      staffPayments: staffPayments.length,
      dailyClosings: dailyClosings.length,
    },
    data: {
      parts,
      customers,
      sales,
      jobs,
      expenses,
      staffPayments,
      dailyClosings,
    },
  };

  return NextResponse.json({
    ok: true,
    generatedAt: snapshot.generatedAt,
    counts: snapshot.counts,
  });
}
