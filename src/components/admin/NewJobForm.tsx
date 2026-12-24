"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createServiceJob } from "@/actions/jobs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function NewJobForm({
  mechanics,
  initialBooking,
}: {
  mechanics: { id: string; name: string }[];
  initialBooking?: {
    id: string;
    name: string;
    phone: string;
    bikeModel: string;
    problem: string;
  } | null;
}) {
  const router = useRouter();
  const [customerName, setCustomerName] = useState(initialBooking?.name || "");
  const [customerPhone, setCustomerPhone] = useState(initialBooking?.phone || "");
  const [registrationNo, setRegistrationNo] = useState("");
  const [bikeModel, setBikeModel] = useState(initialBooking?.bikeModel || "");
  const [mileage, setMileage] = useState("");
  const [problem, setProblem] = useState(initialBooking?.problem || "");
  const [assignedMechanicId, setAssignedMechanicId] = useState(mechanics[0]?.id || "");
  const [labourChargeBdt, setLabourChargeBdt] = useState("0");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await createServiceJob({
      customerName,
      customerPhone,
      registrationNo,
      bikeModel,
      mileage: mileage ? Number(mileage) : undefined,
      problem,
      assignedMechanicId,
      labourChargeBdt: labourChargeBdt || "0",
      bookingId: initialBooking?.id,
    });
    setSaving(false);

    if (res.error) {
      toast.error(res.error);
      return;
    }

    toast.success("Service job created!");
    router.push(`/admin/jobs/${res.jobId}`);
    router.refresh();
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>
          {initialBooking ? "Convert Booking to Service Job" : "New Service Job"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Customer Name *</Label>
              <Input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                required
                placeholder="e.g. Arif Rahman"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Phone Number *</Label>
              <Input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                required
                placeholder="01711-000000"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Bike Registration No *</Label>
              <Input
                value={registrationNo}
                onChange={(e) => setRegistrationNo(e.target.value)}
                required
                placeholder="DHAKA METRO-LA-45-8821"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Bike Model *</Label>
              <Input
                value={bikeModel}
                onChange={(e) => setBikeModel(e.target.value)}
                required
                placeholder="Yamaha FZS V3"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Mileage (km)</Label>
              <Input
                type="number"
                min="0"
                value={mileage}
                onChange={(e) => setMileage(e.target.value)}
                placeholder="14500"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Assigned Mechanic</Label>
              <Select
                value={assignedMechanicId}
                onChange={(e) => setAssignedMechanicId(e.target.value)}
              >
                <option value="">Unassigned</option>
                {mechanics.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <Label>Problem / Service Requested *</Label>
              <Textarea
                value={problem}
                onChange={(e) => setProblem(e.target.value)}
                required
                placeholder="Describe the issue or requested service..."
              />
            </div>
            <div className="space-y-1.5">
              <Label>Estimated Labour Charge (৳)</Label>
              <Input
                type="number"
                min="0"
                step="1"
                value={labourChargeBdt}
                onChange={(e) => setLabourChargeBdt(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200">
            <Button type="button" size="lg" variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button type="submit" size="lg" disabled={saving}>
              {saving ? "Creating..." : "Create Job"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
