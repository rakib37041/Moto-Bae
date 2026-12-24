import Link from "next/link";
import { Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/rbac";
import { formatBdt } from "@/lib/money";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PrintButton } from "@/components/shared/PrintButton";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  await requireUser();

  const customers = await prisma.customer.findMany({
    include: {
      bikes: { select: { registrationNo: true, model: true } },
      sales: { where: { isVoided: false }, select: { duePaisa: true } },
      jobs: { where: { isVoided: false }, select: { duePaisa: true } },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Customers &amp; Dues</h1>
          <p className="text-sm text-zinc-400">
            View service history, purchases, and collect customer dues
          </p>
        </div>
        <PrintButton
          label="Print Customers & Dues"
          excel={{
            filename: "moto-bae-customers.xlsx",
            sheets: [
              {
                name: "Customers",
                columns: ["Name", "Phone", "Bikes", "Total Due (BDT)"],
                rows: customers.map((c) => {
                  const totalDue =
                    c.sales.reduce((s, x) => s + x.duePaisa, 0) +
                    c.jobs.reduce((s, x) => s + x.duePaisa, 0);
                  return [
                    c.name,
                    c.phone,
                    c.bikes.map((b) => `${b.model} (${b.registrationNo})`).join(", "),
                    totalDue / 100,
                  ];
                }),
              },
            ],
          }}
        />
      </div>

      {customers.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-zinc-500">
            <Users className="mx-auto h-10 w-10 mb-2 opacity-50" />
            No customers yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {customers.map((c) => {
            const totalDue =
              c.sales.reduce((s, x) => s + x.duePaisa, 0) +
              c.jobs.reduce((s, x) => s + x.duePaisa, 0);
            return (
              <Link key={c.id} href={`/admin/customers/${c.id}`}>
                <Card className="h-full hover:border-orange-500/50 transition-colors">
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-white">{c.name}</p>
                        <p className="text-xs text-zinc-400">{c.phone}</p>
                      </div>
                      <Badge variant={totalDue > 0 ? "warning" : "success"}>
                        {totalDue > 0 ? `Due: ${formatBdt(totalDue)}` : "No Due"}
                      </Badge>
                    </div>
                    {c.bikes.length > 0 && (
                      <p className="text-xs text-zinc-500 truncate">
                        Bikes: {c.bikes.map((b) => `${b.model} (${b.registrationNo})`).join(", ")}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
