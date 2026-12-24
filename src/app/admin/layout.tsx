import { redirect } from "next/navigation";
import { requireUser } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  if (user.role === "CUSTOMER") {
    redirect("/portal");
  }
  const settings = await prisma.garageSettings.findUnique({
    where: { id: "default" },
    select: { name: true },
  });

  return (
    <AdminShell
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      }}
      garageName={settings?.name || "Moto Bae Garage"}
    >
      {children}
    </AdminShell>
  );
}
