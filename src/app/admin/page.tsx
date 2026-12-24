import Link from "next/link";
import {
  ShoppingCart,
  Wrench,
  Receipt,
  AlertTriangle,
  Clock,
  TrendingUp,
  Wallet,
  Banknote,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser, ROLE_PERMISSIONS } from "@/lib/rbac";
import { getDhakaDayRange } from "@/lib/timezone";
import { calculateProfitSummary, formatBdt } from "@/lib/money";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { RevertApprovalActions } from "@/components/admin/RevertApprovalActions";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const user = await requireUser();
  const perms = ROLE_PERMISSIONS[user.role];
  const { start, end, dateStr } = getDhakaDayRange();

  const [
    salesToday,
    jobsToday,
    pendingJobs,
    lowStockParts,
    cashPaymentsToday,
    allPaymentsToday,
    expensesToday,
    staffPaymentsToday,
    cashSupplierToday,
    pendingReverts,
  ] = await Promise.all([
    prisma.sale.findMany({
      where: { isVoided: false, createdAt: { gte: start, lt: end } },
      include: { items: true, returns: true },
    }),
    prisma.serviceJob.findMany({
      where: {
        isVoided: false,
        status: "DELIVERED",
        deliveredAt: { gte: start, lt: end },
      },
      include: { parts: true },
    }),
    prisma.serviceJob.findMany({
      where: {
        isVoided: false,
        status: { in: ["WAITING", "IN_PROGRESS", "READY"] },
      },
      include: { customer: true, bike: true },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    perms.canManageInventory
      ? prisma.part.findMany({
          where: { isActive: true },
          orderBy: { quantity: "asc" },
          take: 50,
        })
      : Promise.resolve([]),
    prisma.payment.aggregate({
      where: {
        isVoided: false,
        method: "CASH",
        createdAt: { gte: start, lt: end },
      },
      _sum: { amountPaisa: true },
    }),
    prisma.payment.aggregate({
      where: {
        isVoided: false,
        createdAt: { gte: start, lt: end },
      },
      _sum: { amountPaisa: true },
    }),
    perms.canManageExpenses
      ? prisma.expense.findMany({
          where: { isVoided: false, expenseDate: { gte: start, lt: end } },
        })
      : Promise.resolve([]),
    perms.canViewCostAndProfit
      ? prisma.staffPayment.findMany({
          where: { isVoided: false, paymentDate: { gte: start, lt: end } },
        })
      : Promise.resolve([]),
    perms.canManageExpenses
      ? prisma.supplierPayment.aggregate({
          where: {
            isVoided: false,
            method: "CASH",
            createdAt: { gte: start, lt: end },
          },
          _sum: { amountPaisa: true },
        })
      : Promise.resolve({ _sum: { amountPaisa: 0 } }),
    user.role === "OWNER"
      ? prisma.jobRevertRequest.findMany({
          where: { status: "PENDING" },
          include: {
            job: { select: { id: true, jobNo: true } },
            requestedBy: { select: { name: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 5,
        })
      : Promise.resolve([]),
  ]);

  const partsSalesPaisa = salesToday.reduce((sum, s) => sum + s.subtotalPaisa, 0);
  const saleDiscountsPaisa = salesToday.reduce((sum, s) => sum + s.discountPaisa, 0);
  const saleReturnsPaisa = salesToday.reduce(
    (sum, s) => sum + s.returns.reduce((rs, r) => rs + r.refundPaisa, 0),
    0
  );

  const jobPartsPaisa = jobsToday.reduce((sum, j) => sum + j.partsTotalPaisa, 0);
  const serviceChargesPaisa = jobsToday.reduce((sum, j) => sum + j.labourChargePaisa, 0);
  const jobDiscountsPaisa = jobsToday.reduce((sum, j) => sum + j.discountPaisa, 0);

  const totalSalesRevenue = partsSalesPaisa - saleDiscountsPaisa - saleReturnsPaisa;
  const totalServiceIncome = serviceChargesPaisa + jobPartsPaisa - jobDiscountsPaisa;

  const saleCogsPaisa = salesToday.reduce(
    (sum, s) =>
      sum +
      s.items.reduce(
        (is, item) => is + (item.quantity - item.returnedQty) * item.unitCostPaisa,
        0
      ),
    0
  );
  const jobCogsPaisa = jobsToday.reduce(
    (sum, j) =>
      sum + j.parts.reduce((ps, p) => ps + p.quantity * p.unitCostPaisa, 0),
    0
  );

  const operatingExpensesPaisa = expensesToday.reduce((sum, e) => sum + e.amountPaisa, 0);
  const staffSalariesPaisa = staffPaymentsToday.reduce((sum, p) => sum + p.amountPaisa, 0);
  const totalExpensesPaisa = operatingExpensesPaisa + staffSalariesPaisa;

  const profit = calculateProfitSummary({
    partsSalesPaisa: partsSalesPaisa + jobPartsPaisa,
    serviceChargesPaisa,
    discountsPaisa: saleDiscountsPaisa + jobDiscountsPaisa,
    returnsPaisa: saleReturnsPaisa,
    cogsPaisa: saleCogsPaisa + jobCogsPaisa,
    expensesPaisa: totalExpensesPaisa,
  });

  const cashOutToday =
    expensesToday
      .filter((e) => e.method === "CASH")
      .reduce((sum, e) => sum + e.amountPaisa, 0) +
    staffPaymentsToday
      .filter((p) => p.method === "CASH")
      .reduce((sum, p) => sum + p.amountPaisa, 0) +
    (cashSupplierToday._sum.amountPaisa ?? 0);

  const cashInHandToday = (cashPaymentsToday._sum.amountPaisa ?? 0) - cashOutToday;
  const totalReceivedToday = allPaymentsToday._sum.amountPaisa ?? 0;
  const alerts = lowStockParts.filter((p) => p.quantity <= p.minStockLevel);

  return (
    <div className="space-y-6">
      {/* Header & Quick Buttons */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Dashboard
          </h1>
          <p className="text-sm text-zinc-400">
            Today ({dateStr}) • Welcome back, {user.name}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/admin/pos">
            <Button size="lg" className="gap-2">
              <ShoppingCart className="h-5 w-5" />
              New Sale
            </Button>
          </Link>
          <Link href="/admin/jobs/new">
            <Button size="lg" variant="secondary" className="gap-2">
              <Wrench className="h-5 w-5" />
              New Job
            </Button>
          </Link>
          {perms.canManageExpenses && (
            <Link href="/admin/expenses">
              <Button size="lg" variant="outline" className="gap-2">
                <Receipt className="h-5 w-5" />
                Add Expense
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Pending Revert Requests (Owner Only) */}
      {pendingReverts.length > 0 && (
        <Card className="border-amber-300 bg-amber-50/70">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-amber-900 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Status Revert Approvals Needed ({pendingReverts.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {pendingReverts.map((r) => (
              <div
                key={r.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-amber-200 bg-white px-3.5 py-2.5 text-sm"
              >
                <Link href={`/admin/jobs/${r.job.id}`} className="min-w-0 hover:underline">
                  <span className="font-semibold text-zinc-950">{r.job.jobNo}</span>
                  <span className="text-zinc-600">
                    {" "}• {r.fromStatus.replace("_", " ")} → {r.toStatus.replace("_", " ")} (by {r.requestedBy.name})
                  </span>
                  {r.note && <p className="text-xs text-zinc-500">Note: &ldquo;{r.note}&rdquo;</p>}
                </Link>
                <RevertApprovalActions requestId={r.id} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">
              Today&apos;s Parts Sales
            </CardTitle>
            <ShoppingCart className="h-4 w-4 text-orange-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {formatBdt(totalSalesRevenue)}
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              {salesToday.length} invoice(s)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">
              Service Income
            </CardTitle>
            <Wrench className="h-4 w-4 text-sky-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {formatBdt(totalServiceIncome)}
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              {jobsToday.length} delivered today
            </p>
          </CardContent>
        </Card>

        {perms.canManageExpenses && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-zinc-400">
                Today&apos;s Expenses
              </CardTitle>
              <Wallet className="h-4 w-4 text-red-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-400">
                {formatBdt(totalExpensesPaisa)}
              </div>
              <p className="text-xs text-zinc-500 mt-1">
                Bills/Snacks: {formatBdt(operatingExpensesPaisa)} • Salaries: {formatBdt(staffSalariesPaisa)}
              </p>
            </CardContent>
          </Card>
        )}

        {perms.canViewCostAndProfit && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-zinc-400">
                Today&apos;s Net Profit
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-emerald-400" />
            </CardHeader>
            <CardContent>
              <div
                className={`text-2xl font-bold ${
                  profit.netProfitPaisa >= 0 ? "text-emerald-400" : "text-red-400"
                }`}
              >
                {formatBdt(profit.netProfitPaisa)}
              </div>
              <p className="text-xs text-zinc-500 mt-1">
                Earned: {formatBdt(profit.revenuePaisa)} • Gross: {formatBdt(profit.grossProfitPaisa)}
              </p>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400">
              Cash in Hand (Today)
            </CardTitle>
            <Banknote className="h-4 w-4 text-amber-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {formatBdt(cashInHandToday)}
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              Total received (all methods): {formatBdt(totalReceivedToday)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Pending Jobs & Low Stock Alerts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-orange-400" />
              <CardTitle>Active Service Jobs ({pendingJobs.length})</CardTitle>
            </div>
            <Link href="/admin/jobs" className="text-xs text-orange-400 hover:underline">
              View All
            </Link>
          </CardHeader>
          <CardContent>
            {pendingJobs.length === 0 ? (
              <p className="text-sm text-zinc-500 py-6 text-center">
                No active jobs right now.
              </p>
            ) : (
              <div className="space-y-2.5">
                {pendingJobs.map((job) => (
                  <Link
                    key={job.id}
                    href={`/admin/jobs/${job.id}`}
                    className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950/60 p-3 hover:border-zinc-700"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-white truncate">
                        {job.jobNo} • {job.bike.model} ({job.bike.registrationNo})
                      </p>
                      <p className="text-xs text-zinc-400 truncate">
                        {job.customer.name} ({job.customer.phone})
                      </p>
                    </div>
                    <StatusBadge status={job.status} />
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {perms.canManageInventory && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-400" />
                <CardTitle>Low Stock Alerts ({alerts.length})</CardTitle>
              </div>
              <Link
                href="/admin/inventory"
                className="text-xs text-orange-400 hover:underline"
              >
                Manage Inventory
              </Link>
            </CardHeader>
            <CardContent>
              {alerts.length === 0 ? (
                <p className="text-sm text-zinc-500 py-6 text-center">
                  All parts are well stocked!
                </p>
              ) : (
                <div className="space-y-2.5">
                  {alerts.slice(0, 8).map((part) => (
                    <Link
                      key={part.id}
                      href={`/admin/inventory/${part.id}`}
                      className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950/60 p-3 hover:border-zinc-700"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-sm text-white truncate">
                          {part.name}
                        </p>
                        <p className="text-xs text-zinc-400">SKU: {part.sku}</p>
                      </div>
                      <span
                        className={`text-sm font-bold ${
                          part.quantity === 0 ? "text-red-400" : "text-amber-400"
                        }`}
                      >
                        {part.quantity} left (min {part.minStockLevel})
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
