import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { ExpensesClient } from "@/components/admin/ExpensesClient";

export const dynamic = "force-dynamic";

export default async function ExpensesPage() {
  await requireRole(["OWNER", "MANAGER"]);

  const [expenses, categories] = await Promise.all([
    prisma.expense.findMany({
      include: { category: { select: { name: true } } },
      orderBy: { expenseDate: "desc" },
      take: 60,
    }),
    prisma.expenseCategory.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <ExpensesClient
      expenses={expenses.map((e) => ({
        id: e.id,
        title: e.title,
        categoryName: e.category.name,
        amountPaisa: e.amountPaisa,
        method: e.method,
        receiptUrl: e.receiptUrl,
        expenseDate: e.expenseDate.toISOString(),
        isVoided: e.isVoided,
      }))}
      categories={categories}
    />
  );
}
