import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import type { UserRole } from "@/generated/prisma/client";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
}

export const ROLE_PERMISSIONS = {
  OWNER: {
    canViewCostAndProfit: true,
    canViewReports: true,
    canManageInventory: true,
    canManageSuppliers: true,
    canManageExpenses: true,
    canManageStaff: true,
    canManageClosing: true,
    canManageSettings: true,
    canVoidFinancials: true,
    canAccessPOS: true,
    canAccessJobs: true,
  },
  MANAGER: {
    canViewCostAndProfit: true,
    canViewReports: false,
    canManageInventory: true,
    canManageSuppliers: true,
    canManageExpenses: true,
    canManageStaff: false,
    canManageClosing: true,
    canManageSettings: false,
    canVoidFinancials: true,
    canAccessPOS: true,
    canAccessJobs: true,
  },
  STAFF: {
    canViewCostAndProfit: false,
    canViewReports: false,
    canManageInventory: false,
    canManageSuppliers: false,
    canManageExpenses: false,
    canManageStaff: false,
    canManageClosing: false,
    canManageSettings: false,
    canVoidFinancials: false,
    canAccessPOS: true,
    canAccessJobs: true,
  },
  CUSTOMER: {
    canViewCostAndProfit: false,
    canViewReports: false,
    canManageInventory: false,
    canManageSuppliers: false,
    canManageExpenses: false,
    canManageStaff: false,
    canManageClosing: false,
    canManageSettings: false,
    canVoidFinancials: false,
    canAccessPOS: false,
    canAccessJobs: false,
  },
} as const;

export async function getCurrentUser(): Promise<SessionUser | null> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) return null;

  const user = session.user as unknown as SessionUser;
  if (!user.isActive) return null;

  return user;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireRole(allowedRoles: UserRole[]): Promise<SessionUser> {
  const user = await requireUser();
  if (!allowedRoles.includes(user.role)) {
    redirect("/admin?error=forbidden");
  }
  return user;
}

export async function requireApiRole(allowedRoles: UserRole[]): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  if (!allowedRoles.includes(user.role)) {
    throw new Error("FORBIDDEN");
  }
  return user;
}
