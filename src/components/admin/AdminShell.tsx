"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  ShoppingCart,
  Wrench,
  CalendarCheck,
  Package,
  Truck,
  Users,
  Receipt,
  UserCog,
  Calculator,
  BarChart3,
  GitCompare,
  Settings,
  LogOut,
  Menu,
  X,
  Bike,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { signOut } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/generated/prisma/client";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Home", icon: Home, roles: ["OWNER", "MANAGER", "STAFF"] },
  { href: "/admin/pos", label: "Parts POS", icon: ShoppingCart, roles: ["OWNER", "MANAGER", "STAFF"] },
  { href: "/admin/jobs", label: "Service Jobs", icon: Wrench, roles: ["OWNER", "MANAGER", "STAFF"] },
  { href: "/admin/daily-service", label: "Daily Service", icon: CalendarCheck, roles: ["OWNER", "MANAGER", "STAFF"] },
  { href: "/admin/inventory", label: "Inventory", icon: Package, roles: ["OWNER", "MANAGER"] },
  { href: "/admin/suppliers", label: "Suppliers", icon: Truck, roles: ["OWNER", "MANAGER"] },
  { href: "/admin/customers", label: "Customers", icon: Users, roles: ["OWNER", "MANAGER", "STAFF"] },
  { href: "/admin/expenses", label: "Expenses", icon: Receipt, roles: ["OWNER", "MANAGER"] },
  { href: "/admin/staff", label: "Staff", icon: UserCog, roles: ["OWNER"] },
  { href: "/admin/closing", label: "Daily Closing", icon: Calculator, roles: ["OWNER", "MANAGER"] },
  { href: "/admin/reports", label: "Reports", icon: BarChart3, roles: ["OWNER"] },
  { href: "/admin/comparison", label: "Comparison", icon: GitCompare, roles: ["OWNER"] },
  { href: "/admin/settings", label: "Settings", icon: Settings, roles: ["OWNER"] },
];

export function AdminShell({
  user,
  garageName,
  children,
}: {
  user: { id: string; name: string; email: string; role: UserRole };
  garageName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const allowedItems = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const bottomItems = allowedItems.slice(0, 4);

  async function handleSignOut() {
    await signOut();
    toast.success("Signed out");
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-zinc-800 bg-zinc-900/95">
        <div className="flex h-16 items-center gap-3 px-5 border-b border-zinc-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500 text-white">
            <Bike className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">{garageName}</p>
            <p className="text-xs text-orange-400 font-medium">{user.role}</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {allowedItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-orange-500 text-white shadow-sm"
                    : "text-zinc-300 hover:bg-zinc-800 hover:text-white"
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-zinc-800 p-3 space-y-2">
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
          >
            <ExternalLink className="h-4 w-4" />
            View Public Site
          </Link>
          <div className="flex items-center justify-between rounded-lg bg-zinc-950/70 px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-zinc-200">{user.name}</p>
              <p className="truncate text-[11px] text-zinc-500">{user.email}</p>
            </div>
            <button
              onClick={handleSignOut}
              title="Sign Out"
              className="p-1.5 text-zinc-400 hover:text-red-400 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="no-print md:hidden sticky top-0 z-40 flex h-14 items-center justify-between border-b border-zinc-800 bg-zinc-900/95 px-4 backdrop-blur">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500 text-white">
            <Bike className="h-4 w-4" />
          </div>
          <span className="font-bold text-sm text-white truncate max-w-[180px]">
            {garageName}
          </span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200"
        >
          <Menu className="h-4 w-4" />
          Menu
        </button>
      </header>

      {/* Mobile Full Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 bg-zinc-950/95 p-4 flex flex-col md:hidden">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
            <div>
              <p className="font-bold text-white">{user.name}</p>
              <p className="text-xs text-orange-400">{user.role}</p>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg bg-zinc-800 p-2 text-zinc-300"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto py-4 grid grid-cols-2 gap-2.5 content-start">
            {allowedItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex flex-col items-center justify-center gap-2 rounded-xl border p-4 text-center text-sm font-medium",
                    active
                      ? "border-orange-500 bg-orange-500/15 text-orange-400"
                      : "border-zinc-800 bg-zinc-900 text-zinc-300"
                  )}
                >
                  <Icon className="h-6 w-6" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-zinc-800 flex gap-3">
            <Link
              href="/"
              className="flex-1 flex items-center justify-center gap-2 rounded-lg border border-zinc-700 py-3 text-sm text-zinc-300"
            >
              <ExternalLink className="h-4 w-4" />
              Public Site
            </Link>
            <button
              onClick={handleSignOut}
              className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-red-600/20 border border-red-600/40 py-3 text-sm font-medium text-red-400"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 md:pl-64 pb-20 md:pb-8">
        <div className="mx-auto max-w-7xl p-4 md:p-6">{children}</div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-zinc-800 bg-zinc-900/95 backdrop-blur grid grid-cols-5 h-16">
        {bottomItems.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 text-[11px] font-medium",
                active ? "text-orange-400" : "text-zinc-400"
              )}
            >
              <Icon className="h-5 w-5" />
              <span className="truncate max-w-[64px]">{item.label}</span>
            </Link>
          );
        })}
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-zinc-400"
        >
          <Menu className="h-5 w-5" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
