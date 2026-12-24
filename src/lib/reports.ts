import { prisma } from "@/lib/prisma";
import { calculateProfitSummary } from "@/lib/money";

export interface FinancialReportData {
  partsSalesPaisa: number;
  serviceChargesPaisa: number;
  discountsPaisa: number;
  returnsPaisa: number;
  revenuePaisa: number;
  cogsPaisa: number;
  grossProfitPaisa: number;
  operatingExpensesPaisa: number;
  staffSalariesPaisa: number;
  totalExpensesPaisa: number;
  netProfitPaisa: number;
  moneyReceivedPaisa: number;
  outstandingDuesPaisa: number;
  stockCostValuePaisa: number;
  stockSellValuePaisa: number;
  jobsCompletedCount: number;
  partsSoldCount: number;
  bestSellingParts: {
    partId: string;
    name: string;
    sku: string;
    qtySold: number;
    revenuePaisa: number;
  }[];
}

export async function getFinancialReport(
  start: Date,
  end: Date
): Promise<FinancialReportData> {
  const [
    sales,
    jobs,
    paymentsAgg,
    expensesAgg,
    staffAgg,
    allParts,
    allSalesDue,
    allJobsDue,
  ] = await Promise.all([
    prisma.sale.findMany({
      where: { isVoided: false, createdAt: { gte: start, lt: end } },
      include: {
        items: { include: { part: { select: { name: true, sku: true } } } },
        returns: true,
      },
    }),
    prisma.serviceJob.findMany({
      where: {
        isVoided: false,
        status: "DELIVERED",
        deliveredAt: { gte: start, lt: end },
      },
      include: {
        parts: { include: { part: { select: { name: true, sku: true } } } },
      },
    }),
    prisma.payment.aggregate({
      where: { isVoided: false, createdAt: { gte: start, lt: end } },
      _sum: { amountPaisa: true },
    }),
    prisma.expense.aggregate({
      where: { isVoided: false, expenseDate: { gte: start, lt: end } },
      _sum: { amountPaisa: true },
    }),
    prisma.staffPayment.aggregate({
      where: { isVoided: false, paymentDate: { gte: start, lt: end } },
      _sum: { amountPaisa: true },
    }),
    prisma.part.findMany({
      where: { isActive: true },
      select: { quantity: true, costPricePaisa: true, sellingPricePaisa: true },
    }),
    prisma.sale.aggregate({
      where: { isVoided: false, duePaisa: { gt: 0 } },
      _sum: { duePaisa: true },
    }),
    prisma.serviceJob.aggregate({
      where: { isVoided: false, duePaisa: { gt: 0 } },
      _sum: { duePaisa: true },
    }),
  ]);

  let posPartsPaisa = 0;
  let saleDiscountsPaisa = 0;
  let returnsPaisa = 0;
  let saleCogsPaisa = 0;
  let partsSoldCount = 0;

  const partMap = new Map<
    string,
    { partId: string; name: string; sku: string; qtySold: number; revenuePaisa: number }
  >();

  for (const s of sales) {
    posPartsPaisa += s.subtotalPaisa;
    saleDiscountsPaisa += s.discountPaisa;
    for (const r of s.returns) {
      returnsPaisa += r.refundPaisa;
    }
    for (const item of s.items) {
      const netQty = item.quantity - item.returnedQty;
      if (netQty <= 0) continue;
      partsSoldCount += netQty;
      saleCogsPaisa += netQty * item.unitCostPaisa;
      const rev = netQty * item.unitPricePaisa;

      const existing = partMap.get(item.partId);
      if (existing) {
        existing.qtySold += netQty;
        existing.revenuePaisa += rev;
      } else {
        partMap.set(item.partId, {
          partId: item.partId,
          name: item.part.name,
          sku: item.part.sku,
          qtySold: netQty,
          revenuePaisa: rev,
        });
      }
    }
  }

  let jobPartsPaisa = 0;
  let serviceChargesPaisa = 0;
  let jobDiscountsPaisa = 0;
  let jobCogsPaisa = 0;

  for (const j of jobs) {
    jobPartsPaisa += j.partsTotalPaisa;
    serviceChargesPaisa += j.labourChargePaisa;
    jobDiscountsPaisa += j.discountPaisa;
    for (const jp of j.parts) {
      partsSoldCount += jp.quantity;
      jobCogsPaisa += jp.quantity * jp.unitCostPaisa;

      const existing = partMap.get(jp.partId);
      if (existing) {
        existing.qtySold += jp.quantity;
        existing.revenuePaisa += jp.totalPaisa;
      } else {
        partMap.set(jp.partId, {
          partId: jp.partId,
          name: jp.part.name,
          sku: jp.part.sku,
          qtySold: jp.quantity,
          revenuePaisa: jp.totalPaisa,
        });
      }
    }
  }

  const partsSalesPaisa = posPartsPaisa + jobPartsPaisa;
  const discountsPaisa = saleDiscountsPaisa + jobDiscountsPaisa;
  const cogsPaisa = saleCogsPaisa + jobCogsPaisa;
  const operatingExpensesPaisa = expensesAgg._sum.amountPaisa ?? 0;
  const staffSalariesPaisa = staffAgg._sum.amountPaisa ?? 0;
  const totalExpensesPaisa = operatingExpensesPaisa + staffSalariesPaisa;

  const profit = calculateProfitSummary({
    partsSalesPaisa,
    serviceChargesPaisa,
    discountsPaisa,
    returnsPaisa,
    cogsPaisa,
    expensesPaisa: totalExpensesPaisa,
  });

  const stockCostValuePaisa = allParts.reduce(
    (s, p) => s + p.quantity * p.costPricePaisa,
    0
  );
  const stockSellValuePaisa = allParts.reduce(
    (s, p) => s + p.quantity * p.sellingPricePaisa,
    0
  );

  const bestSellingParts = Array.from(partMap.values())
    .sort((a, b) => b.qtySold - a.qtySold)
    .slice(0, 10);

  return {
    partsSalesPaisa,
    serviceChargesPaisa,
    discountsPaisa,
    returnsPaisa,
    revenuePaisa: profit.revenuePaisa,
    cogsPaisa,
    grossProfitPaisa: profit.grossProfitPaisa,
    operatingExpensesPaisa,
    staffSalariesPaisa,
    totalExpensesPaisa,
    netProfitPaisa: profit.netProfitPaisa,
    moneyReceivedPaisa: paymentsAgg._sum.amountPaisa ?? 0,
    outstandingDuesPaisa:
      (allSalesDue._sum.duePaisa ?? 0) + (allJobsDue._sum.duePaisa ?? 0),
    stockCostValuePaisa,
    stockSellValuePaisa,
    jobsCompletedCount: jobs.length,
    partsSoldCount,
    bestSellingParts,
  };
}
