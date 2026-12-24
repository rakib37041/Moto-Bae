"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { updateGarageSettings, createStaffUser } from "@/actions/operations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface SettingsData {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  whatsapp: string;
  openingHours: string;
  accentColor: string;
  invoiceHeader: string;
  invoiceFooter: string;
  aboutText: string;
}

export function SettingsClient({
  settings,
  users,
}: {
  settings: SettingsData;
  users: { id: string; name: string; email: string; role: string }[];
}) {
  const router = useRouter();
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);

  // New user form
  const [uName, setUName] = useState("");
  const [uEmail, setUEmail] = useState("");
  const [uPassword, setUPassword] = useState("");
  const [uRole, setURole] = useState<"OWNER" | "MANAGER" | "STAFF">("STAFF");
  const [uPhone, setUPhone] = useState("");
  const [uSalary, setUSalary] = useState("15000");

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await updateGarageSettings(form);
    setSaving(false);
    toast.success("Garage settings saved");
    router.refresh();
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await createStaffUser({
      name: uName,
      email: uEmail,
      password: uPassword,
      role: uRole,
      phone: uPhone,
      baseSalaryBdt: uSalary,
    });
    setSaving(false);
    if (res.error) return toast.error(res.error);
    toast.success("User account created");
    setUName("");
    setUEmail("");
    setUPassword("");
    setUPhone("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-sm text-zinc-400">
          Garage details, invoice format, landing page content &amp; user accounts
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Garage Info &amp; Invoice Format</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveSettings} className="space-y-3.5">
              <div className="space-y-1">
                <Label>Garage Name</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Tagline</Label>
                <Input
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Address</Label>
                <Input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label>Phone</Label>
                  <Input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>WhatsApp (digits)</Label>
                  <Input
                    value={form.whatsapp}
                    onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                    placeholder="88017..."
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Opening Hours</Label>
                <Input
                  value={form.openingHours}
                  onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>About Garage (Landing Page)</Label>
                <Textarea
                  value={form.aboutText}
                  onChange={(e) => setForm({ ...form, aboutText: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Invoice Header</Label>
                <Input
                  value={form.invoiceHeader}
                  onChange={(e) => setForm({ ...form, invoiceHeader: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>Invoice Footer</Label>
                <Input
                  value={form.invoiceFooter}
                  onChange={(e) => setForm({ ...form, invoiceFooter: e.target.value })}
                />
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : "Save Settings"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-orange-400" />
                Add User Account
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateUser} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label>Name</Label>
                    <Input value={uName} onChange={(e) => setUName(e.target.value)} required />
                  </div>
                  <div className="space-y-1">
                    <Label>Role</Label>
                    <Select value={uRole} onChange={(e) => setURole(e.target.value as typeof uRole)}>
                      <option value="STAFF">Staff</option>
                      <option value="MANAGER">Manager</option>
                      <option value="OWNER">Owner</option>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Email</Label>
                  <Input type="email" value={uEmail} onChange={(e) => setUEmail(e.target.value)} required />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label>Password (min 8 chars)</Label>
                    <Input type="password" minLength={8} value={uPassword} onChange={(e) => setUPassword(e.target.value)} required />
                  </div>
                  <div className="space-y-1">
                    <Label>Base Salary (৳)</Label>
                    <Input type="number" min="0" value={uSalary} onChange={(e) => setUSalary(e.target.value)} />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={saving}>
                  Create User
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Active Users ({users.length})</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-zinc-800">
              {users.map((u) => (
                <div key={u.id} className="py-2.5 flex justify-between items-center text-sm">
                  <div>
                    <p className="font-medium text-white">{u.name}</p>
                    <p className="text-xs text-zinc-400">{u.email}</p>
                  </div>
                  <span className="text-xs font-semibold text-orange-400">{u.role}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
