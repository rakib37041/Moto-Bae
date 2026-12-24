"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bike,
  Phone,
  MessageCircle,
  Wrench,
  ShieldCheck,
  Clock,
  CheckCircle2,
  Search,
  Star,
  MapPin,
  Menu,
  X,
  ChevronDown,
  Lock,
  UserCircle,
  LayoutDashboard,
  LogOut,
  ArrowUpRight,
} from "lucide-react";
import { toast } from "sonner";
import { signOut } from "@/lib/auth-client";
import { useLang } from "@/lib/i18n";
import { LangToggle } from "@/components/shared/LangToggle";
import { formatBdt } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface PublicSettings {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  whatsapp: string;
  openingHours: string;
  mapEmbedUrl: string | null;
  aboutText: string;
}

interface PublicPart {
  id: string;
  name: string;
  brand: string | null;
  categoryId: string;
  categoryName: string;
  compatibleModels: string[];
  sellingPricePaisa: number;
  inStock: boolean;
  imageUrl: string | null;
}

export function LandingClient({
  currentUser,
  settings,
  services,
  parts,
  categories,
  gallery,
  reviews,
  faqs,
  todayStr,
}: {
  currentUser: { name: string; email: string; role: string } | null;
  settings: PublicSettings;
  services: {
    id: string;
    title: string;
    description: string;
    startingPricePaisa: number;
  }[];
  parts: PublicPart[];
  categories: { id: string; name: string }[];
  gallery: { id: string; title: string; imageUrl: string }[];
  reviews: {
    id: string;
    customerName: string;
    bikeModel: string | null;
    rating: number;
    comment: string;
  }[];
  faqs: { id: string; question: string; answer: string }[];
  todayStr: string;
}) {
  const router = useRouter();
  const { t } = useLang();
  const [menuOpen, setMenuOpen] = useState(false);
  const [partSearch, setPartSearch] = useState("");
  const [partCat, setPartCat] = useState("ALL");
  const [openFaq, setOpenFaq] = useState<string | null>(faqs[0]?.id ?? null);

  // Booking form
  const [bName, setBName] = useState("");
  const [bPhone, setBPhone] = useState("");
  const [bModel, setBModel] = useState("");
  const [bProblem, setBProblem] = useState("");
  const [bDate, setBDate] = useState(todayStr);
  const [bWebsite, setBWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const filteredParts = useMemo(() => {
    const q = partSearch.trim().toLowerCase();
    return parts.filter((p) => {
      if (partCat !== "ALL" && p.categoryId !== partCat) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.brand && p.brand.toLowerCase().includes(q)) ||
        p.compatibleModels.some((m) => m.toLowerCase().includes(q))
      );
    });
  }, [parts, partSearch, partCat]);

  async function handleBookingSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: bName,
          phone: bPhone,
          bikeModel: bModel,
          problem: bProblem,
          preferredDate: bDate,
          website: bWebsite,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not submit booking");
      } else {
        toast.success(data.message || "Booking submitted!");
        setSubmitted(true);
        setBName("");
        setBPhone("");
        setBModel("");
        setBProblem("");
      }
    } catch {
      toast.error("Network error. Please try calling us directly.");
    } finally {
      setSubmitting(false);
    }
  }

  const navLinks = [
    { href: "#about", label: t("Studio", "স্টুডিও") },
    { href: "#services", label: t("Services", "সার্ভিস") },
    { href: "#parts", label: t("Parts", "পার্টস") },
    { href: "#reviews", label: t("Reviews", "রিভিউ") },
    { href: "#faq", label: t("FAQ", "প্রশ্ন") },
    { href: "#contact", label: t("Contact", "যোগাযোগ") },
  ];

  const telHref = `tel:${settings.phone.replace(/\s+/g, "")}`;
  const waHref = `https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`;

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-white text-zinc-950 antialiased">
      {/* Minimal White Glass Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-14 sm:h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <a href="#" className="flex items-center gap-2 group">
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-orange-500 text-white shadow-xs shadow-orange-500/25 transition-transform group-hover:scale-105">
              <Bike className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
            <span className="font-semibold tracking-tight text-sm sm:text-base text-zinc-950">
              {settings.name}
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium text-zinc-600">
            {navLinks.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="hover:text-black transition-colors"
              >
                {l.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <LangToggle />
            {currentUser ? (
              <>
                <Link href={currentUser.role === "CUSTOMER" ? "/portal" : "/admin"}>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-9 rounded-full border-zinc-300 bg-white px-4 text-xs text-zinc-900 hover:bg-zinc-100"
                  >
                    <LayoutDashboard className="h-3.5 w-3.5" />
                    {currentUser.role === "CUSTOMER"
                      ? t("My Portal", "আমার পোর্টাল")
                      : `${t("Dashboard", "ড্যাশবোর্ড")} (${currentUser.role})`}
                  </Button>
                </Link>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-9 w-9 rounded-full p-0 text-zinc-500 hover:text-black hover:bg-zinc-100"
                  title="Sign Out"
                  onClick={async () => {
                    await signOut();
                    toast.success("Signed out");
                    router.refresh();
                  }}
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </>
            ) : (
              <Link href="/login">
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-9 rounded-full px-3.5 text-xs text-zinc-700 hover:text-black hover:bg-zinc-100"
                >
                  <UserCircle className="h-4 w-4" />
                  {t("Account", "অ্যাকাউন্ট")}
                </Button>
              </Link>
            )}
            <a href="#book">
              <Button
                size="sm"
                className="h-9 rounded-full bg-orange-500 text-white hover:bg-orange-600 px-4 text-xs font-semibold shadow-sm shadow-orange-500/20"
              >
                {t("Book Service", "বুক করুন")}
              </Button>
            </a>
          </div>

          <div className="flex md:hidden items-center gap-1.5">
            <LangToggle />
            <Link
              href={currentUser ? (currentUser.role === "CUSTOMER" ? "/portal" : "/admin") : "/login"}
              className="rounded-full border border-zinc-200 bg-zinc-50 p-2 text-zinc-800"
              aria-label="Account"
            >
              <UserCircle className="h-4 w-4" />
            </Link>
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="rounded-full border border-zinc-200 bg-zinc-50 p-2 text-zinc-900"
              aria-label="Toggle Menu"
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="md:hidden border-t border-zinc-200 bg-white px-4 py-4 space-y-1.5">
            {navLinks.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 hover:text-black"
              >
                {l.label}
              </a>
            ))}
            <div className="pt-3 flex gap-2">
              <a href={telHref} className="flex-1">
                <Button variant="outline" className="w-full rounded-full border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100 gap-1.5">
                  <Phone className="h-4 w-4" /> Call
                </Button>
              </a>
              <a href="#book" onClick={() => setMenuOpen(false)} className="flex-1">
                <Button className="w-full rounded-full bg-zinc-950 text-white hover:bg-zinc-800">
                  Book Service
                </Button>
              </a>
            </div>
            <div className="pt-1.5">
              {currentUser ? (
                <Link
                  href={currentUser.role === "CUSTOMER" ? "/portal" : "/admin"}
                  onClick={() => setMenuOpen(false)}
                >
                  <Button variant="secondary" className="w-full rounded-full bg-zinc-100 text-zinc-900 hover:bg-zinc-200 gap-2">
                    <LayoutDashboard className="h-4 w-4" />
                    {currentUser.role === "CUSTOMER"
                      ? "My Portal"
                      : `Dashboard (${currentUser.role})`}
                  </Button>
                </Link>
              ) : (
                <Link href="/login" onClick={() => setMenuOpen(false)}>
                  <Button variant="secondary" className="w-full rounded-full bg-zinc-100 text-zinc-900 hover:bg-zinc-200 gap-2">
                    <UserCircle className="h-4 w-4" />
                    Account / Sign In
                  </Button>
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Asymmetric Split Editorial Hero */}
      <section className="relative overflow-hidden pt-10 pb-14 sm:pt-20 sm:pb-24 px-4 sm:px-6">
        <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-5 sm:space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-[11px] sm:text-xs text-orange-700 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-500 animate-pulse" />
              <span>{settings.openingHours}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-zinc-950 leading-[1.06]">
              {settings.tagline}
            </h1>

            <p className="mx-auto lg:mx-0 max-w-xl text-sm sm:text-base text-zinc-600 leading-relaxed">
              {settings.aboutText}
            </p>

            <div className="flex flex-col sm:flex-row items-center lg:justify-start justify-center gap-2.5 sm:gap-3 pt-1">
              <a href="#book" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  className="w-full sm:w-auto rounded-full bg-orange-500 text-white hover:bg-orange-600 px-7 h-11 sm:h-12 text-sm font-semibold shadow-lg shadow-orange-500/20"
                >
                  {t("Book Service Now", "এখনই সার্ভিস বুক করুন")}
                  <ArrowUpRight className="h-4 w-4" />
                </Button>
              </a>
              <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto">
                <a href={telHref} className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-full sm:w-auto rounded-full h-11 sm:h-12 px-4 sm:px-5 border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100 text-xs sm:text-sm gap-1.5"
                  >
                    <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    {t("Call", "কল করুন")}
                  </Button>
                </a>
                <a href={waHref} target="_blank" rel="noreferrer" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-full sm:w-auto rounded-full h-11 sm:h-12 px-4 sm:px-5 border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100 text-xs sm:text-sm gap-1.5"
                  >
                    <MessageCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    {t("WhatsApp", "হোয়াটসঅ্যাপ")}
                  </Button>
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-zinc-200 bg-zinc-50 shadow-xl shadow-black/5">
              <img
                src="/images/hero-moto.jpg"
                alt="Moto Bae Garage Studio Motorcycle"
                className="w-full aspect-[16/10] object-cover"
              />
              <div className="hidden sm:flex absolute bottom-4 left-4 rounded-2xl border border-white/60 bg-white/90 backdrop-blur-md px-4 py-2 items-center gap-2.5 shadow-sm">
                <div className="h-2 w-2 rounded-full bg-zinc-950 shrink-0" />
                <p className="text-xs font-medium text-zinc-900">
                  25-Point Inspection • Genuine OEM Parts
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Studio Showcase & Value Grid */}
      <section id="about" className="border-y border-zinc-200 bg-zinc-50/70 py-12 sm:py-16 lg:py-20 px-4 sm:px-6">
        <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
          <div className="lg:col-span-6 relative overflow-hidden rounded-2xl sm:rounded-3xl border border-zinc-200 bg-white aspect-[16/10] lg:aspect-auto lg:min-h-[320px]">
            <img
              src="/images/workshop-studio.jpg"
              alt="Modern Motorcycle Service Bay"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <p className="text-[11px] uppercase tracking-widest text-zinc-300 font-medium">
                The Workshop
              </p>
              <p className="text-lg sm:text-xl font-semibold tracking-tight mt-0.5">
                Clean Bays. Precision Diagnostics.
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-3 sm:gap-4">
            {[
              {
                num: "01",
                icon: ShieldCheck,
                title: "100% Genuine Parts",
                desc: "OEM & trusted aftermarket parts with clear billing.",
              },
              {
                num: "02",
                icon: Wrench,
                title: "Certified Mechanics",
                desc: "Trained on commuter, sports, and EFI motorcycles.",
              },
              {
                num: "03",
                icon: Clock,
                title: "Same-Day Service",
                desc: "Scheduled bay slots with live job status tracking.",
              },
              {
                num: "04",
                icon: CheckCircle2,
                title: "Transparent Bills",
                desc: "Itemized digital & printed invoices for every job.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-center justify-between">
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-orange-500" />
                    <span className="text-[11px] font-mono text-zinc-400">
                      {item.num}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-semibold text-zinc-950 text-sm tracking-tight">
                      {item.title}
                    </h3>
                    <p className="text-xs text-zinc-600 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-20 space-y-8 sm:space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-orange-600">
              Workshop Services
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-zinc-950">
              Precision Care for Every Bike
            </h2>
          </div>
          <p className="text-xs text-zinc-500">Starting prices for standard motorcycles</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {services.map((s, idx) => (
            <div
              key={s.id}
              className="group rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 transition-all duration-300 hover:border-zinc-900 hover:shadow-sm"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-mono text-zinc-400">
                    0{idx + 1}
                  </span>
                  <h3 className="font-semibold text-zinc-950 text-base sm:text-lg tracking-tight">
                    {s.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                    {s.description}
                  </p>
                </div>
                <div className="text-right shrink-0 pl-2">
                  <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">
                    From
                  </span>
                  <span className="text-base sm:text-lg font-bold text-zinc-950 tabular-nums">
                    {formatBdt(s.startingPricePaisa)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Parts Catalog */}
      <section id="parts" className="border-t border-zinc-200 bg-zinc-50 py-16 sm:py-20 px-4 sm:px-6">
        <div className="mx-auto max-w-6xl space-y-6 sm:space-y-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-widest text-orange-600">
                Genuine Store
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-zinc-950">
                Spare Parts &amp; Lubricants
              </h2>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-zinc-400" />
              <Input
                placeholder="Search part or bike model..."
                value={partSearch}
                onChange={(e) => setPartSearch(e.target.value)}
                className="pl-10 rounded-full border-zinc-300 bg-white h-10 text-sm text-zinc-950 placeholder:text-zinc-400 focus-visible:ring-black"
              />
            </div>
          </div>

          {/* Pill Category Filter (horizontal scroll on mobile) */}
          <div className="flex flex-nowrap overflow-x-auto sm:flex-wrap gap-2 pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setPartCat("ALL")}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                partCat === "ALL"
                  ? "bg-orange-500 text-white"
                  : "border border-zinc-300 bg-white text-zinc-600 hover:text-black"
              }`}
            >
              All
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setPartCat(c.id)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  partCat === c.id
                    ? "bg-orange-500 text-white"
                    : "border border-zinc-300 bg-white text-zinc-600 hover:text-black"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredParts.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl border border-zinc-200 bg-white overflow-hidden flex flex-col justify-between hover:border-zinc-900 transition-colors"
              >
                <div className="aspect-[16/10] w-full bg-zinc-100 border-b border-zinc-100 overflow-hidden flex items-center justify-center">
                  {p.imageUrl ? (
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Wrench className="h-8 w-8 text-zinc-300" />
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-zinc-500 font-medium">
                        {p.categoryName} {p.brand ? `• ${p.brand}` : ""}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 font-medium ${
                          p.inStock ? "text-emerald-700" : "text-zinc-400"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            p.inStock ? "bg-emerald-500" : "bg-zinc-300"
                          }`}
                        />
                        {p.inStock ? t("In Stock", "স্টকে আছে") : t("Out of Stock", "স্টক শেষ")}
                      </span>
                    </div>
                    <h3 className="font-semibold text-zinc-950 text-base leading-snug">
                      {p.name}
                    </h3>
                    {p.compatibleModels.length > 0 && (
                      <p className="text-xs text-zinc-500 line-clamp-1">
                        Fits: {p.compatibleModels.join(", ")}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-zinc-100 flex items-center justify-between">
                    <span className="text-lg font-bold text-zinc-950 tabular-nums">
                      {formatBdt(p.sellingPricePaisa)}
                    </span>
                    <a href={waHref} target="_blank" rel="noreferrer">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-full text-xs text-zinc-900 hover:bg-zinc-100"
                      >
                        Inquire
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Button>
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery (custom items if added in Settings) */}
      {gallery.length > 0 && (
        <section className="border-t border-zinc-200 py-16 sm:py-20 px-4 sm:px-6 bg-white">
          <div className="mx-auto max-w-6xl space-y-8">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950">
              Gallery
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {gallery.map((g) => (
                <div
                  key={g.id}
                  className="overflow-hidden rounded-2xl border border-zinc-200 bg-white"
                >
                  <img
                    src={g.imageUrl}
                    alt={g.title}
                    className="h-48 w-full object-cover grayscale hover:grayscale-0 transition-all duration-500"
                  />
                  <p className="p-3 text-xs text-zinc-700">{g.title}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Reviews */}
      {reviews.length > 0 && (
        <section id="reviews" className="border-t border-zinc-200 py-16 sm:py-20 px-4 sm:px-6 bg-white">
          <div className="mx-auto max-w-6xl space-y-8 sm:space-y-10">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
                Rider Feedback
              </p>
              <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-zinc-950">
                Trusted by Daily Riders
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {reviews.map((r) => (
                <div
                  key={r.id}
                  className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex gap-1 text-orange-500">
                      {Array.from({ length: r.rating }).map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-current" />
                      ))}
                    </div>
                    <p className="text-sm text-zinc-700 leading-relaxed">
                      &ldquo;{r.comment}&rdquo;
                    </p>
                  </div>
                  <div className="text-xs text-zinc-500 pt-3 border-t border-zinc-200">
                    <span className="font-semibold text-zinc-950">{r.customerName}</span>
                    {r.bikeModel ? ` • ${r.bikeModel}` : ""}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      {faqs.length > 0 && (
        <section id="faq" className="border-t border-zinc-200 py-16 sm:py-20 px-4 sm:px-6 bg-white">
          <div className="mx-auto max-w-3xl space-y-8">
            <div className="text-center space-y-1">
              <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
                FAQ
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950">
                Common Questions
              </h2>
            </div>
            <div className="divide-y divide-zinc-200 border-y border-zinc-200">
              {faqs.map((f) => {
                const open = openFaq === f.id;
                return (
                  <div key={f.id}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? null : f.id)}
                      className="w-full flex items-center justify-between py-4 sm:py-5 text-left font-medium text-zinc-950 text-sm sm:text-base cursor-pointer hover:text-zinc-600 transition-colors"
                    >
                      <span>{f.question}</span>
                      <ChevronDown
                        className={`h-4 w-4 text-zinc-400 shrink-0 transition-transform duration-200 ${
                          open ? "rotate-180 text-black" : ""
                        }`}
                      />
                    </button>
                    {open && (
                      <div className="pb-4 sm:pb-5 text-sm text-zinc-600 leading-relaxed">
                        {f.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Booking & Contact Split Section */}
      <section id="book" className="border-t border-zinc-200 bg-zinc-50 py-16 sm:py-20 px-4 sm:px-6">
        <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Booking Form */}
          <div className="lg:col-span-7 rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-sm">
            <div className="space-y-1.5 mb-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
                Online Reservation
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950">
                Book Your Service Slot
              </h2>
              <p className="text-sm text-zinc-600">
                Skip the queue. Tell us your bike model and preferred date.
              </p>
            </div>

            {submitted ? (
              <div className="rounded-2xl border border-zinc-300 bg-zinc-50 p-6 text-center space-y-3">
                <CheckCircle2 className="mx-auto h-10 w-10 text-black" />
                <p className="font-semibold text-zinc-950">Booking Request Received!</p>
                <p className="text-sm text-zinc-600">
                  Our team will call you shortly to confirm your slot.
                </p>
                <Button
                  variant="outline"
                  className="rounded-full border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100"
                  onClick={() => setSubmitted(false)}
                >
                  Book Another Bike
                </Button>
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit} className="space-y-4">
                <input
                  type="text"
                  name="website"
                  value={bWebsite}
                  onChange={(e) => setBWebsite(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  className="hidden"
                  aria-hidden="true"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-zinc-700">Your Name *</Label>
                    <Input
                      value={bName}
                      onChange={(e) => setBName(e.target.value)}
                      required
                      placeholder="Arif Rahman"
                      className="bg-white border-zinc-300 text-zinc-950 placeholder:text-zinc-400 focus-visible:ring-black"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-zinc-700">Phone / WhatsApp *</Label>
                    <Input
                      value={bPhone}
                      onChange={(e) => setBPhone(e.target.value)}
                      required
                      placeholder="01711-000000"
                      className="bg-white border-zinc-300 text-zinc-950 placeholder:text-zinc-400 focus-visible:ring-black"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-zinc-700">Bike Model *</Label>
                    <Input
                      value={bModel}
                      onChange={(e) => setBModel(e.target.value)}
                      required
                      placeholder="Yamaha R15 V4"
                      className="bg-white border-zinc-300 text-zinc-950 placeholder:text-zinc-400 focus-visible:ring-black"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-zinc-700">Preferred Date *</Label>
                    <Input
                      type="date"
                      min={todayStr}
                      value={bDate}
                      onChange={(e) => setBDate(e.target.value)}
                      required
                      className="bg-white border-zinc-300 text-zinc-950 focus-visible:ring-black"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-zinc-700">Problem / Service Needed *</Label>
                  <Textarea
                    value={bProblem}
                    onChange={(e) => setBProblem(e.target.value)}
                    required
                    placeholder="Master service + engine oil change + brake check"
                    className="bg-white border-zinc-300 text-zinc-950 placeholder:text-zinc-400 focus-visible:ring-black"
                  />
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full rounded-full h-12 bg-orange-500 text-white hover:bg-orange-600 font-semibold shadow-md shadow-orange-500/20"
                  disabled={submitting}
                >
                  {submitting ? "Submitting..." : "Confirm Booking Request"}
                </Button>
              </form>
            )}
          </div>

          {/* Contact & Map */}
          <div id="contact" className="lg:col-span-5 space-y-6">
            <div className="rounded-3xl border border-zinc-200 bg-white p-6 space-y-5 shadow-sm">
              <h3 className="text-xl font-bold text-zinc-950 tracking-tight">
                Visit the Workshop
              </h3>
              <div className="space-y-3.5 text-sm text-zinc-700">
                <p className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-black shrink-0 mt-0.5" />
                  <span>{settings.address}</span>
                </p>
                <p className="flex items-center gap-3">
                  <Clock className="h-4 w-4 text-black shrink-0" />
                  <span>{settings.openingHours}</span>
                </p>
                <p className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-black shrink-0" />
                  <a href={telHref} className="hover:underline font-medium text-zinc-950">
                    {settings.phone}
                  </a>
                </p>
              </div>
              <div className="flex gap-2.5 pt-1">
                <a href={telHref} className="flex-1">
                  <Button variant="outline" className="w-full rounded-full border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100 gap-2 text-xs">
                    <Phone className="h-3.5 w-3.5" /> Call Now
                  </Button>
                </a>
                <a href={waHref} target="_blank" rel="noreferrer" className="flex-1">
                  <Button className="w-full rounded-full bg-orange-500 text-white hover:bg-orange-600 gap-2 text-xs font-semibold">
                    <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                  </Button>
                </a>
              </div>
            </div>

            <div className="rounded-3xl border border-zinc-200 bg-white overflow-hidden h-56 flex items-center justify-center text-sm text-zinc-500">
              {settings.mapEmbedUrl ? (
                <iframe
                  src={settings.mapEmbedUrl}
                  className="w-full h-full border-0 grayscale"
                  loading="lazy"
                  title="Garage Location Map"
                />
              ) : (
                <div className="text-center p-6 space-y-1.5">
                  <MapPin className="mx-auto h-6 w-6 text-black" />
                  <p className="text-zinc-900 text-xs font-medium">{settings.address}</p>
                  <p className="text-[11px] text-zinc-500">
                    Add Google Maps embed URL in Admin → Settings
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="border-t border-zinc-200 bg-white py-8 px-4 sm:px-6 text-xs text-zinc-500">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            © {new Date().getFullYear()} {settings.name}. Crafted for riders.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/portal" className="hover:text-black">
              Customer Portal
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1 hover:text-black"
            >
              <Lock className="h-3 w-3" />
              Staff Login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
