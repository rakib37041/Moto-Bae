import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { getDhakaDayRange } from "@/lib/timezone";
import { ClosingClient } from "@/components/admin/ClosingClient";

export const dynamic = "force-dynamic";

export default async function DailyClosingPage() {
  await requireRole(["OWNER", "MANAGER"]);
  const { start, end, dateStr } = getDhakaDayRange();

  const [
    cashInAgg,
    cashExpensesAgg,
    cashStaffAgg,
    cashSupplierAgg,
    lastClosing,
    history,
  ] = await Promise.all([
    prisma.payment.aggregate({
      where: { isVoided: false, method: "CASH", createdAt: { gte: start, lt: end } },
      _sum: { amountPaisa: true },
    }),
    prisma.expense.aggregate({
      where: { isVoided: false, method: "CASH", expenseDate: { gte: start, lt: end } },
      _sum: { amountPaisa: true },
    }),
    prisma.staffPayment.aggregate({
      where: { isVoided: false, method: "CASH", paymentDate: { gte: start, lt: end } },
      _sum: { amountPaisa: true },
    }),
    prisma.supplierPayment.aggregate({
      where: { isVoided: false, method: "CASH", createdAt: { gte: start, lt: end } },
      _sum: { amountPaisa: true },
    }),
    prisma.dailyClosing.findFirst({ orderBy: { closingDate: "desc" } }),
    prisma.dailyClosing.findMany({
      include: { closedBy: { select: { name: true } } },
      orderBy: { closingDate: "desc" },
      take: 30,
    }),
  ]);

  const cashInPaisa = cashInAgg._sum.amountPaisa ?? 0;
  const cashOutPaisa =
    (cashExpensesAgg._sum.amountPaisa ?? 0) +
    (cashStaffAgg._sum.amountPaisa ?? 0) +
    (cashSupplierAgg._sum.amountPaisa ?? 0);

  return (
    <ClosingClient
      todayDate={dateStr}
      defaultOpeningPaisa={lastClosing?.countedCashPaisa ?? 0}
      cashInPaisa={cashInPaisa}
      cashOutPaisa={cashOutPaisa}
      history={history.map((h) => ({
        id: h.id,
        closingDate: h.closingDate,
        openingCashPaisa: h.openingCashPaisa,
        cashInPaisa: h.cashInPaisa,
        cashOutPaisa: h.cashOutPaisa,
        expectedCashPaisa: h.expectedCashPaisa,
        countedCashPaisa: h.countedCashPaisa,
        differencePaisa: h.differencePaisa,
        closedByName: h.closedBy.name,
      }))}
    />
  );
}
