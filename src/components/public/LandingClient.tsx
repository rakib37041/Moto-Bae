"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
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
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { signOut } from "@/lib/auth-client";
import { formatBdt } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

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
  const [bWebsite, setBWebsite] = useState(""); // Honeypot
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
    { href: "#about", label: "About" },
    { href: "#services", label: "Services" },
    { href: "#parts", label: "Parts" },
    { href: "#reviews", label: "Reviews" },
    { href: "#faq", label: "FAQ" },
    { href: "#book", label: "Book" },
    { href: "#contact", label: "Contact" },
  ];

  const telHref = `tel:${settings.phone.replace(/\s+/g, "")}`;
  const waHref = `https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <a href="#" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500 text-white">
              <Bike className="h-5 w-5" />
            </div>
            <span className="font-bold text-base sm:text-lg text-white">
              {settings.name}
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-5 text-sm text-zinc-300">
            {navLinks.map((l) => (
              <a key={l.href} href={l.href} className="hover:text-orange-400 transition-colors">
                {l.label}
              </a>
            ))}
            <a href="#book">
              <Button size="sm">Book Service</Button>
            </a>
            {currentUser ? (
              <div className="flex items-center gap-2 pl-2 border-l border-zinc-800">
                <Link
                  href={currentUser.role === "CUSTOMER" ? "/portal" : "/admin"}
                >
                  <Button size="sm" variant="outline" className="gap-1.5">
                    <LayoutDashboard className="h-4 w-4 text-orange-400" />
                    {currentUser.role === "CUSTOMER"
                      ? "My Portal"
                      : `Dashboard (${currentUser.role})`}
                  </Button>
                </Link>
                <Button
                  size="sm"
                  variant="ghost"
                  title="Sign Out"
                  onClick={async () => {
                    await signOut();
                    toast.success("Signed out");
                    router.refresh();
                  }}
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <Link href="/login">
                <Button size="sm" variant="outline" className="gap-1.5">
                  <UserCircle className="h-4 w-4 text-orange-400" />
                  Account
                </Button>
              </Link>
            )}
          </nav>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden rounded-lg border border-zinc-800 p-2 text-zinc-200"
            aria-label="Toggle Menu"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden border-t border-zinc-800 bg-zinc-900 px-4 py-4 space-y-2">
            {navLinks.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-zinc-200 hover:bg-zinc-800"
              >
                {l.label}
              </a>
            ))}
            <div className="pt-2 flex gap-2">
              <a href={telHref} className="flex-1">
                <Button variant="outline" className="w-full gap-1.5">
                  <Phone className="h-4 w-4" /> Call
                </Button>
              </a>
              <a href="#book" onClick={() => setMenuOpen(false)} className="flex-1">
                <Button className="w-full">Book Service</Button>
              </a>
            </div>
            <div className="pt-1">
              {currentUser ? (
                <Link
                  href={currentUser.role === "CUSTOMER" ? "/portal" : "/admin"}
                  onClick={() => setMenuOpen(false)}
                >
                  <Button variant="secondary" className="w-full gap-2">
                    <LayoutDashboard className="h-4 w-4 text-orange-400" />
                    {currentUser.role === "CUSTOMER"
                      ? "My Portal"
                      : `Dashboard (${currentUser.role})`}
                  </Button>
                </Link>
              ) : (
                <Link href="/login" onClick={() => setMenuOpen(false)}>
                  <Button variant="secondary" className="w-full gap-2">
                    <UserCircle className="h-4 w-4 text-orange-400" />
                    Account / Sign In
                  </Button>
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-zinc-900 bg-gradient-to-b from-zinc-900/60 to-zinc-950 py-16 sm:py-24 px-4">
        <div className="mx-auto max-w-5xl text-center space-y-6">
          <Badge className="px-3 py-1 text-xs">
            {settings.openingHours}
          </Badge>
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white">
            {settings.tagline}
          </h1>
          <p className="mx-auto max-w-2xl text-base sm:text-lg text-zinc-400">
            {settings.aboutText}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <a href="#book" className="w-full sm:w-auto">
              <Button size="lg" className="w-full sm:w-auto text-base px-8">
                Book Service Now
              </Button>
            </a>
            <a href={telHref} className="w-full sm:w-auto">
              <Button size="lg" variant="outline" className="w-full sm:w-auto gap-2">
                <Phone className="h-4 w-4 text-orange-400" />
                Call {settings.phone}
              </Button>
            </a>
            <a href={waHref} target="_blank" rel="noreferrer" className="w-full sm:w-auto">
              <Button size="lg" variant="secondary" className="w-full sm:w-auto gap-2">
                <MessageCircle className="h-4 w-4 text-emerald-400" />
                WhatsApp
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* About & Why Choose Us */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-16 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            Why Riders Trust {settings.name}
          </h2>
          <p className="text-zinc-400 text-sm sm:text-base">
            Transparent pricing, genuine parts, and certified motorcycle mechanics.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: ShieldCheck,
              title: "100% Genuine Parts",
              desc: "OEM & trusted aftermarket parts with clear billing.",
            },
            {
              icon: Wrench,
              title: "Expert Mechanics",
              desc: "Trained on commuter, sports, and EFI motorcycles.",
            },
            {
              icon: Clock,
              title: "On-Time Delivery",
              desc: "Same-day periodic servicing with status tracking.",
            },
            {
              icon: CheckCircle2,
              title: "Transparent Bills",
              desc: "Printed invoice for every part and labour charge.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title}>
                <CardContent className="p-5 space-y-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-500/15 text-orange-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-white">{item.title}</h3>
                  <p className="text-sm text-zinc-400">{item.desc}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Services */}
      <section id="services" className="border-y border-zinc-900 bg-zinc-900/30 py-16 px-4">
        <div className="mx-auto max-w-7xl space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Our Services</h2>
            <p className="text-zinc-400 text-sm">Starting prices for standard bikes</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {services.map((s) => (
              <Card key={s.id}>
                <CardContent className="p-5 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="font-bold text-white text-lg">{s.title}</h3>
                    <p className="text-sm text-zinc-400">{s.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[11px] text-zinc-500 uppercase">Starts at</p>
                    <p className="text-lg font-bold text-orange-400">
                      {formatBdt(s.startingPricePaisa)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Parts Catalog (Availability Only) */}
      <section id="parts" className="mx-auto max-w-7xl px-4 py-16 space-y-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Spare Parts &amp; Oils
            </h2>
            <p className="text-sm text-zinc-400">
              Live availability from our store. Call or visit to purchase.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
              <Input
                placeholder="Search part or bike model..."
                value={partSearch}
                onChange={(e) => setPartSearch(e.target.value)}
                className="pl-9 sm:w-64"
              />
            </div>
            <Select
              value={partCat}
              onChange={(e) => setPartCat(e.target.value)}
              className="sm:w-48"
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredParts.map((p) => (
            <Card key={p.id}>
              <CardContent className="p-4 flex flex-col justify-between h-full gap-3">
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-white">{p.name}</h3>
                    <Badge variant={p.inStock ? "success" : "destructive"}>
                      {p.inStock ? "Available" : "Out of Stock"}
                    </Badge>
                  </div>
                  <p className="text-xs text-zinc-400">
                    {p.categoryName} {p.brand ? `• ${p.brand}` : ""}
                  </p>
                  {p.compatibleModels.length > 0 && (
                    <p className="text-xs text-zinc-500">
                      Fits: {p.compatibleModels.join(", ")}
                    </p>
                  )}
                </div>
                <div className="pt-2 border-t border-zinc-800 flex items-center justify-between">
                  <span className="text-lg font-bold text-orange-400">
                    {formatBdt(p.sellingPricePaisa)}
                  </span>
                  <a href={waHref} target="_blank" rel="noreferrer">
                    <Button size="sm" variant="outline">
                      Inquire
                    </Button>
                  </a>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Photo Gallery (when items exist) */}
      {gallery.length > 0 && (
        <section className="border-t border-zinc-900 py-16 px-4">
          <div className="mx-auto max-w-7xl space-y-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-white text-center">
              Workshop Gallery
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {gallery.map((g) => (
                <div key={g.id} className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
                  <img src={g.imageUrl} alt={g.title} className="h-48 w-full object-cover" />
                  <p className="p-2.5 text-xs text-zinc-300">{g.title}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Customer Reviews */}
      {reviews.length > 0 && (
        <section id="reviews" className="border-y border-zinc-900 bg-zinc-900/30 py-16 px-4">
          <div className="mx-auto max-w-7xl space-y-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-white text-center">
              What Riders Say
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {reviews.map((r) => (
                <Card key={r.id}>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex gap-1 text-amber-400">
                      {Array.from({ length: r.rating }).map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <p className="text-sm text-zinc-300">&ldquo;{r.comment}&rdquo;</p>
                    <div className="text-xs text-zinc-400">
                      <span className="font-semibold text-white">{r.customerName}</span>
                      {r.bikeModel ? ` • ${r.bikeModel}` : ""}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      {faqs.length > 0 && (
        <section id="faq" className="mx-auto max-w-3xl px-4 py-16 space-y-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-white text-center">
            Frequently Asked Questions
          </h2>
          <div className="space-y-2.5">
            {faqs.map((f) => {
              const open = openFaq === f.id;
              return (
                <div
                  key={f.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/70 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : f.id)}
                    className="w-full flex items-center justify-between p-4 text-left font-medium text-white cursor-pointer"
                  >
                    <span>{f.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-zinc-400 transition-transform ${
                        open ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {open && (
                    <div className="px-4 pb-4 text-sm text-zinc-400">{f.answer}</div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Service Booking Form */}
      <section id="book" className="border-t border-zinc-900 bg-zinc-900/40 py-16 px-4">
        <div className="mx-auto max-w-xl">
          <Card>
            <CardContent className="p-6 space-y-4">
              <div className="text-center space-y-1">
                <h2 className="text-2xl font-bold text-white">Book a Service</h2>
                <p className="text-sm text-zinc-400">
                  Reserve your slot online and skip the waiting queue
                </p>
              </div>

              {submitted ? (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center space-y-3">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
                  <p className="font-semibold text-white">Booking Request Received!</p>
                  <p className="text-sm text-zinc-300">
                    Our team will call you shortly to confirm your slot.
                  </p>
                  <Button variant="outline" onClick={() => setSubmitted(false)}>
                    Book Another Bike
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleBookingSubmit} className="space-y-3.5">
                  {/* Honeypot field hidden from real users */}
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label>Your Name *</Label>
                      <Input
                        value={bName}
                        onChange={(e) => setBName(e.target.value)}
                        required
                        placeholder="e.g. Arif Rahman"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Phone / WhatsApp *</Label>
                      <Input
                        value={bPhone}
                        onChange={(e) => setBPhone(e.target.value)}
                        required
                        placeholder="01711-000000"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label>Bike Model *</Label>
                      <Input
                        value={bModel}
                        onChange={(e) => setBModel(e.target.value)}
                        required
                        placeholder="e.g. Yamaha R15 V4"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Preferred Date *</Label>
                      <Input
                        type="date"
                        min={todayStr}
                        value={bDate}
                        onChange={(e) => setBDate(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label>Problem / Service Needed *</Label>
                    <Textarea
                      value={bProblem}
                      onChange={(e) => setBProblem(e.target.value)}
                      required
                      placeholder="e.g. Master service + engine oil change + front brake noise"
                    />
                  </div>

                  <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                    {submitting ? "Submitting..." : "Submit Booking Request"}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Contact & Map */}
      <section id="contact" className="mx-auto max-w-7xl px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Visit Our Garage</h2>
            <div className="space-y-3 text-sm text-zinc-300">
              <p className="flex items-start gap-2.5">
                <MapPin className="h-5 w-5 text-orange-400 shrink-0" />
                <span>{settings.address}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Clock className="h-5 w-5 text-orange-400 shrink-0" />
                <span>{settings.openingHours}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-5 w-5 text-orange-400 shrink-0" />
                <a href={telHref} className="hover:text-orange-400 font-medium">
                  {settings.phone}
                </a>
              </p>
            </div>
            <div className="flex gap-3 pt-2">
              <a href={telHref}>
                <Button variant="outline" className="gap-2">
                  <Phone className="h-4 w-4" /> Call Now
                </Button>
              </a>
              <a href={waHref} target="_blank" rel="noreferrer">
                <Button className="gap-2">
                  <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
                </Button>
              </a>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900 overflow-hidden h-64 flex items-center justify-center text-sm text-zinc-500">
            {settings.mapEmbedUrl ? (
              <iframe
                src={settings.mapEmbedUrl}
                className="w-full h-full border-0"
                loading="lazy"
                title="Garage Location Map"
              />
            ) : (
              <div className="text-center p-6 space-y-1">
                <MapPin className="mx-auto h-8 w-8 text-orange-400" />
                <p className="text-zinc-300 font-medium">{settings.address}</p>
                <p className="text-xs text-zinc-500">
                  Add Google Maps embed URL in Admin → Settings
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-800 py-8 px-4 text-center text-xs text-zinc-500">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            © {new Date().getFullYear()} {settings.name}. All rights reserved.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-300"
          >
            <Lock className="h-3.5 w-3.5" />
            Staff Login
          </Link>
        </div>
      </footer>
    </div>
  );
}
