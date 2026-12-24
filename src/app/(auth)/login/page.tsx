"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bike, Lock, Mail, ArrowLeft, User, Phone } from "lucide-react";
import { toast } from "sonner";
import { signIn, signUp } from "@/lib/auth-client";
import { loginSchema } from "@/lib/validations/auth";
import { useLang } from "@/lib/i18n";
import { LangToggle } from "@/components/shared/LangToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function LoginPage() {
  const router = useRouter();
  const { t } = useLang();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (mode === "signin") {
      const parsed = loginSchema.safeParse({ email, password });
      if (!parsed.success) {
        toast.error(parsed.error.issues[0]?.message || "Invalid login input");
        return;
      }

      setLoading(true);
      try {
        const res = await signIn.email({
          email: parsed.data.email,
          password: parsed.data.password,
        });

        if (res.error) {
          toast.error(res.error.message || "Invalid email or password");
          setLoading(false);
          return;
        }

        const role = (res.data?.user as { role?: string } | undefined)?.role;
        toast.success("Signed in successfully");
        router.push(role === "CUSTOMER" ? "/portal" : "/admin");
        router.refresh();
      } catch {
        toast.error("Something went wrong. Please try again.");
        setLoading(false);
      }
    } else {
      if (name.trim().length < 2) {
        toast.error("Please enter your name");
        return;
      }
      if (password.length < 8) {
        toast.error("Password must be at least 8 characters");
        return;
      }

      setLoading(true);
      try {
        const res = await signUp.email({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim() || undefined,
        } as Parameters<typeof signUp.email>[0]);

        if (res.error) {
          toast.error(res.error.message || "Could not create account");
          setLoading(false);
          return;
        }

        toast.success("Account created! Welcome to Moto Bae Garage.");
        router.push("/portal");
        router.refresh();
      } catch {
        toast.error("Something went wrong. Please try again.");
        setLoading(false);
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-50 text-zinc-950 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-end">
          <LangToggle />
        </div>
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500 text-white shadow-md shadow-orange-500/25 mb-3">
            <Bike className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            Moto Bae Garage
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            {t("Customer Portal & Staff Management", "কাস্টমার পোর্টাল ও স্টাফ ম্যানেজমেন্ট")}
          </p>
        </div>

        <Card>
          <CardHeader>
            <div className="grid grid-cols-2 gap-2 rounded-lg bg-zinc-100 p-1 border border-zinc-200 mb-2">
              <button
                type="button"
                onClick={() => setMode("signin")}
                className={`rounded-md py-2 text-sm font-medium transition-colors cursor-pointer ${
                  mode === "signin"
                    ? "bg-orange-500 text-white"
                    : "text-zinc-600 hover:text-zinc-950"
                }`}
              >
                {t("Sign In", "সাইন ইন")}
              </button>
              <button
                type="button"
                onClick={() => setMode("signup")}
                className={`rounded-md py-2 text-sm font-medium transition-colors cursor-pointer ${
                  mode === "signup"
                    ? "bg-orange-500 text-white"
                    : "text-zinc-600 hover:text-zinc-950"
                }`}
              >
                {t("Create Account", "অ্যাকাউন্ট খুলুন")}
              </button>
            </div>
            <CardTitle>
              {mode === "signin" ? t("Sign In", "সাইন ইন") : t("Create Customer Account", "কাস্টমার অ্যাকাউন্ট খুলুন")}
            </CardTitle>
            <CardDescription>
              {mode === "signin"
                ? t("Sign in to view your portal or staff dashboard", "আপনার পোর্টাল বা ড্যাশবোর্ডে যেতে সাইন ইন করুন")
                : t("Track your bike service status, bookings & invoices", "বাইকের সার্ভিস স্ট্যাটাস, বুকিং ও বিল দেখুন")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
                      <Input
                        id="name"
                        placeholder="e.g. Arif Rahman"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="pl-9"
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number (to link service history)</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
                      <Input
                        id="phone"
                        placeholder="01711-000000"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="pl-9"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-9"
                    required
                    autoComplete="email"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9"
                    required
                    autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  />
                </div>
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading
                  ? "Please wait..."
                  : mode === "signin"
                  ? "Sign In"
                  : "Create Account"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-zinc-200"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}
