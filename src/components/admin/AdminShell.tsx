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
  Bell,
  AlertTriangle,
  CalendarCheck2,
  RotateCcw,
  CalendarDays,
  Cake,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { signOut } from "@/lib/auth-client";
import { toggleReminderComplete } from "@/actions/calendar";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/i18n";
import { LangToggle } from "@/components/shared/LangToggle";
import { RevertApprovalActions } from "@/components/admin/RevertApprovalActions";
import type { UserRole } from "@/generated/prisma/client";

interface NavItem {
  href: string;
  label: string;
  labelBn: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { href: "/admin", label: "Home", labelBn: "হোম", icon: Home, roles: ["OWNER", "MANAGER", "STAFF"] },
  { href: "/admin/pos", label: "Parts POS", labelBn: "পার্টস বিক্রি", icon: ShoppingCart, roles: ["OWNER", "MANAGER", "STAFF"] },
  { href: "/admin/jobs", label: "Service Jobs", labelBn: "সার্ভিস জব", icon: Wrench, roles: ["OWNER", "MANAGER", "STAFF"] },
  { href: "/admin/daily-service", label: "Daily Service", labelBn: "দৈনিক সার্ভিস", icon: CalendarCheck, roles: ["OWNER", "MANAGER", "STAFF"] },
  { href: "/admin/calendar", label: "Calendar", labelBn: "ক্যালেন্ডার", icon: CalendarDays, roles: ["OWNER", "MANAGER", "STAFF"] },
  { href: "/admin/inventory", label: "Inventory", labelBn: "ইনভেন্টরি", icon: Package, roles: ["OWNER", "MANAGER"] },
  { href: "/admin/suppliers", label: "Suppliers", labelBn: "সাপ্লায়ার", icon: Truck, roles: ["OWNER", "MANAGER"] },
  { href: "/admin/customers", label: "Customers", labelBn: "কাস্টমার", icon: Users, roles: ["OWNER", "MANAGER", "STAFF"] },
  { href: "/admin/expenses", label: "Expenses", labelBn: "দৈনন্দিন খরচ", icon: Receipt, roles: ["OWNER", "MANAGER"] },
  { href: "/admin/staff", label: "Staff", labelBn: "স্টাফ ও বেতন", icon: UserCog, roles: ["OWNER"] },
  { href: "/admin/closing", label: "Daily Closing", labelBn: "দৈনিক ক্লোজিং", icon: Calculator, roles: ["OWNER", "MANAGER"] },
  { href: "/admin/reports", label: "Reports", labelBn: "রিপোর্ট", icon: BarChart3, roles: ["OWNER"] },
  { href: "/admin/comparison", label: "Comparison", labelBn: "তুলনা", icon: GitCompare, roles: ["OWNER"] },
  { href: "/admin/settings", label: "Settings", labelBn: "সেটিংস", icon: Settings, roles: ["OWNER"] },
];

interface AdminNotifications {
  reverts: {
    id: string;
    jobId: string;
    jobNo: string;
    fromStatus: string;
    toStatus: string;
    note: string | null;
    requestedByName: string;
  }[];
  bookings: { id: string; name: string; bikeModel: string }[];
  lowStock: { id: string; name: string; quantity: number }[];
  reminders: { id: string; title: string; remindDate: string }[];
  birthdays: { id: string; name: string; phone: string | null; kind: string }[];
}

export function AdminShell({
  user,
  garageName,
  notifications,
  children,
}: {
  user: { id: string; name: string; email: string; role: UserRole };
  garageName: string;
  notifications: AdminNotifications;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { lang } = useLang();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const totalNotifs =
    notifications.reverts.length +
    notifications.bookings.length +
    notifications.lowStock.length +
    notifications.reminders.length +
    notifications.birthdays.length;

  const allowedItems = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const bottomItems = allowedItems.slice(0, 4);

  async function handleSignOut() {
    await signOut();
    toast.success("Signed out");
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-zinc-50 text-zinc-950 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-zinc-200 bg-white">
        <div className="flex h-16 items-center justify-between gap-2 px-4 border-b border-zinc-200">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500 text-white shadow-xs shadow-orange-500/25 shrink-0">
              <Bike className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-zinc-950">{garageName}</p>
              <p className="text-xs text-orange-600 font-semibold">{user.role}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setNotifOpen(true)}
            className="relative rounded-full border border-zinc-200 bg-zinc-50 p-2 text-zinc-700 hover:bg-zinc-100 cursor-pointer shrink-0"
            title="Notifications & Approvals"
          >
            <Bell className="h-4 w-4" />
            {totalNotifs > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold text-white">
                {totalNotifs}
              </span>
            )}
          </button>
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
                    ? "bg-orange-500 text-white shadow-xs shadow-orange-500/20"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{lang === "bn" ? item.labelBn : item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-zinc-200 p-3 space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-medium text-zinc-500">
              {lang === "bn" ? "ভাষা" : "Language"}
            </span>
            <LangToggle />
          </div>
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
          >
            <ExternalLink className="h-4 w-4" />
            {lang === "bn" ? "পাবলিক সাইট" : "View Public Site"}
          </Link>
          <div className="flex items-center justify-between rounded-lg bg-zinc-100 px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-zinc-900">{user.name}</p>
              <p className="truncate text-[11px] text-zinc-500">{user.email}</p>
            </div>
            <button
              onClick={handleSignOut}
              title="Sign Out"
              className="p-1.5 text-zinc-500 hover:text-red-600 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="no-print md:hidden sticky top-0 z-40 flex h-12 items-center justify-between border-b border-zinc-200 bg-white/95 px-4 backdrop-blur">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-orange-500 text-white">
            <Bike className="h-3.5 w-3.5" />
          </div>
          <span className="font-semibold text-sm text-zinc-950 truncate max-w-[200px]">
            {garageName}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <LangToggle />
          <button
            type="button"
            onClick={() => setNotifOpen(true)}
            className="relative rounded-full border border-zinc-200 bg-zinc-50 p-1.5 text-zinc-800"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {totalNotifs > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-500 px-1 text-[9px] font-bold text-white">
                {totalNotifs}
              </span>
            )}
          </button>
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-full border border-zinc-200 bg-zinc-50 p-1.5 text-zinc-900"
            aria-label="Open Menu"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Mobile Full Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 bg-white p-4 flex flex-col md:hidden">
          <div className="flex items-center justify-between pb-4 border-b border-zinc-200">
            <div>
              <p className="font-bold text-zinc-950">{user.name}</p>
              <p className="text-xs text-zinc-500">{user.role}</p>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg bg-zinc-100 p-2 text-zinc-700"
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
                      ? "border-zinc-950 bg-zinc-950 text-white"
                      : "border-zinc-200 bg-zinc-50 text-zinc-700"
                  )}
                >
                  <Icon className="h-6 w-6" />
                  <span>{lang === "bn" ? item.labelBn : item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-zinc-200 flex gap-3">
            <Link
              href="/"
              className="flex-1 flex items-center justify-center gap-2 rounded-lg border border-zinc-300 py-3 text-sm text-zinc-800"
            >
              <ExternalLink className="h-4 w-4" />
              Public Site
            </Link>
            <button
              onClick={handleSignOut}
              className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-red-50 border border-red-200 py-3 text-sm font-medium text-red-700"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="admin-light flex-1 min-w-0 md:pl-64 pb-20 md:pb-8 bg-zinc-50">
        <div className="mx-auto max-w-7xl p-3.5 sm:p-5 lg:p-6">{children}</div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-zinc-200 bg-white/95 backdrop-blur grid grid-cols-5 h-14">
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
                "flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium",
                active ? "text-zinc-950 font-semibold" : "text-zinc-500"
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate max-w-[56px]">
                {lang === "bn" ? item.labelBn : item.label}
              </span>
            </Link>
          );
        })}
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-zinc-500"
        >
          <Menu className="h-4 w-4" />
          <span>More</span>
        </button>
      </nav>

      {/* Notifications & Approvals Drawer */}
      {notifOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
          onClick={() => setNotifOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white h-full shadow-2xl border-l border-zinc-200 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b border-zinc-200">
              <div className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-orange-500" />
                <h2 className="font-bold text-zinc-950">
                  {lang === "bn" ? "নোটিফিকেশন ও অনুমোদন" : "Notifications & Approvals"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="rounded-lg bg-zinc-100 p-1.5 text-zinc-600 hover:text-zinc-950"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {totalNotifs === 0 ? (
                <p className="text-sm text-zinc-500 text-center py-12">
                  {lang === "bn" ? "কোনো নতুন নোটিফিকেশন নেই।" : "All caught up! No pending notifications."}
                </p>
              ) : (
                <>
                  {notifications.reverts.length > 0 && (
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
                        <RotateCcw className="h-3.5 w-3.5" />
                        Status Revert Approvals ({notifications.reverts.length})
                      </p>
                      {notifications.reverts.map((r) => (
                        <div
                          key={r.id}
                          className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-2.5"
                        >
                          <Link
                            href={`/admin/jobs/${r.jobId}`}
                            onClick={() => setNotifOpen(false)}
                            className="block"
                          >
                            <p className="text-sm font-semibold text-zinc-950">
                              {r.jobNo}: {r.fromStatus.replace("_", " ")} →{" "}
                              {r.toStatus.replace("_", " ")}
                            </p>
                            <p className="text-xs text-zinc-600">
                              By {r.requestedByName}
                              {r.note ? ` • "${r.note}"` : ""}
                            </p>
                          </Link>
                          <RevertApprovalActions requestId={r.id} compact />
                        </div>
                      ))}
                    </div>
                  )}

                  {notifications.birthdays.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-pink-700 flex items-center gap-1.5">
                        <Cake className="h-3.5 w-3.5" />
                        Today&apos;s Birthdays ({notifications.birthdays.length})
                      </p>
                      {notifications.birthdays.map((b) => (
                        <div
                          key={`${b.kind}-${b.id}`}
                          className="flex items-center justify-between rounded-xl border border-pink-200 bg-pink-50/70 p-3"
                        >
                          <div>
                            <p className="text-sm font-semibold text-pink-950">{b.name}</p>
                            <p className="text-xs text-pink-700">{b.kind} Birthday Today!</p>
                          </div>
                          {b.phone && (
                            <a
                              href={`https://wa.me/${b.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
                                `Happy Birthday ${b.name}! Best wishes from Moto Bae Garage.`
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs font-semibold text-orange-600 hover:underline"
                            >
                              WhatsApp Wish
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {notifications.reminders.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-orange-700 flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5" />
                        Reminders Due ({notifications.reminders.length})
                      </p>
                      {notifications.reminders.map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3"
                        >
                          <Link
                            href="/admin/calendar"
                            onClick={() => setNotifOpen(false)}
                            className="min-w-0 flex-1"
                          >
                            <p className="text-sm font-medium text-zinc-950 truncate">{r.title}</p>
                            <p className="text-xs text-zinc-500">Due: {r.remindDate}</p>
                          </Link>
                          <button
                            type="button"
                            onClick={async () => {
                              await toggleReminderComplete(r.id);
                              toast.success("Reminder marked done");
                              router.refresh();
                            }}
                            className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800 hover:bg-zinc-100 flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            <Check className="h-3 w-3" /> Done
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {notifications.bookings.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-sky-700 flex items-center gap-1.5">
                        <CalendarCheck2 className="h-3.5 w-3.5" />
                        Pending Online Bookings ({notifications.bookings.length})
                      </p>
                      {notifications.bookings.map((b) => (
                        <Link
                          key={b.id}
                          href="/admin/daily-service"
                          onClick={() => setNotifOpen(false)}
                          className="block rounded-xl border border-zinc-200 bg-zinc-50 p-3 hover:border-zinc-400"
                        >
                          <p className="text-sm font-medium text-zinc-950">
                            {b.name} • {b.bikeModel}
                          </p>
                          <p className="text-xs text-zinc-500">Tap to review in Daily Service</p>
                        </Link>
                      ))}
                    </div>
                  )}

                  {notifications.lowStock.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-red-700 flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Low Stock Alerts ({notifications.lowStock.length})
                      </p>
                      {notifications.lowStock.map((p) => (
                        <Link
                          key={p.id}
                          href={`/admin/inventory/${p.id}`}
                          onClick={() => setNotifOpen(false)}
                          className="flex items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 p-3 hover:border-zinc-400"
                        >
                          <span className="text-sm font-medium text-zinc-950 truncate">
                            {p.name}
                          </span>
                          <span className="text-xs font-bold text-red-600 shrink-0 ml-2">
                            {p.quantity} left
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
