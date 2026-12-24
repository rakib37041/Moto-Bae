"use client";

import { useState, useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  BellPlus,
  Cake,
  CheckCircle2,
  Trash2,
  CalendarDays,
  MessageCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  createReminder,
  toggleReminderComplete,
  deleteReminder,
  setCustomerBirthDate,
} from "@/actions/calendar";
import { formatDhakaDate } from "@/lib/timezone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PrintButton } from "@/components/shared/PrintButton";

interface ReminderItem {
  id: string;
  title: string;
  notes: string | null;
  remindDate: string; // YYYY-MM-DD
  type: string;
  customerName: string | null;
  isCompleted: boolean;
}

interface BookingEvent {
  id: string;
  name: string;
  bikeModel: string;
  dateStr: string;
  status: string;
}

interface BirthdayPerson {
  id: string;
  kind: "CUSTOMER" | "STAFF";
  name: string;
  phone: string | null;
  month: number; // 1-12
  day: number; // 1-31
}

export function CalendarClient({
  todayStr,
  reminders,
  bookings,
  birthdays,
  customers,
}: {
  todayStr: string;
  reminders: ReminderItem[];
  bookings: BookingEvent[];
  birthdays: BirthdayPerson[];
  customers: { id: string; name: string; phone: string }[];
}) {
  const [initY, initM] = todayStr.split("-").map(Number);
  const [year, setYear] = useState(initY);
  const [month, setMonth] = useState(initM); // 1-12
  const [selectedDate, setSelectedDate] = useState(todayStr);

  // New reminder form
  const [title, setTitle] = useState("");
  const [type, setType] = useState<"GENERAL" | "SERVICE_FOLLOWUP" | "BIRTHDAY" | "PAYMENT_DUE">("GENERAL");
  const [customerId, setCustomerId] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // Quick set customer birthday
  const [bdayCustomerId, setBdayCustomerId] = useState(customers[0]?.id || "");
  const [bdayDate, setBdayDate] = useState("");

  const monthName = new Date(year, month - 1, 1).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });

  const daysInMonth = new Date(year, month, 0).getDate();
  const firstDayOfWeek = new Date(year, month - 1, 1).getDay(); // 0=Sun

  const calendarCells = useMemo(() => {
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [firstDayOfWeek, daysInMonth]);

  function pad(n: number) {
    return String(n).padStart(2, "0");
  }

  function prevMonth() {
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  }

  async function handleAddReminder(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await createReminder({
        title,
        remindDate: selectedDate,
        type,
        customerId,
        notes,
      });
      if (res.error) return toast.error(res.error);
      toast.success("Reminder added");
      setTitle("");
      setNotes("");
    } catch {
      toast.error("Failed to save reminder");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(id: string) {
    await toggleReminderComplete(id);
  }

  async function handleDelete(id: string) {
    await deleteReminder(id);
    toast.success("Reminder deleted");
  }

  async function handleSaveBirthday(e: React.FormEvent) {
    e.preventDefault();
    if (!bdayCustomerId || !bdayDate) return;
    setSaving(true);
    try {
      await setCustomerBirthDate(bdayCustomerId, bdayDate);
      toast.success("Birthday saved!");
      setBdayDate("");
    } catch {
      toast.error("Failed to save birthday");
    } finally {
      setSaving(false);
    }
  }

  const selectedReminders = reminders.filter((r) => r.remindDate === selectedDate);
  const selectedBookings = bookings.filter((b) => b.dateStr === selectedDate);
  const [, selM, selD] = selectedDate.split("-").map(Number);
  const selectedBirthdays = birthdays.filter(
    (b) => b.month === selM && b.day === selD
  );
  const monthBirthdays = birthdays.filter((b) => b.month === month);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-950">Calendar &amp; Reminders</h1>
          <p className="text-sm text-zinc-500">
            Schedule reminders, track bookings, and celebrate customer &amp; staff birthdays
          </p>
        </div>
        <PrintButton
          label="Print Schedule"
          excel={{
            filename: `calendar-${year}-${pad(month)}.xlsx`,
            sheets: [
              {
                name: "Reminders",
                columns: ["Date", "Title", "Type", "Customer", "Done", "Notes"],
                rows: reminders.map((r) => [
                  r.remindDate,
                  r.title,
                  r.type,
                  r.customerName || "",
                  r.isCompleted ? "Yes" : "No",
                  r.notes || "",
                ]),
              },
            ],
          }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Calendar Grid */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <CalendarDays className="h-5 w-5 text-orange-500" />
              {monthName}
            </CardTitle>
            <div className="flex items-center gap-1.5">
              <Button size="icon" variant="outline" onClick={prevMonth} className="h-8 w-8">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setYear(initY);
                  setMonth(initM);
                  setSelectedDate(todayStr);
                }}
                className="h-8 text-xs"
              >
                Today
              </Button>
              <Button size="icon" variant="outline" onClick={nextMonth} className="h-8 w-8">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-zinc-500 pb-2">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((day, idx) => {
                if (!day) return <div key={`e-${idx}`} className="h-14 sm:h-16" />;
                const dateStr = `${year}-${pad(month)}-${pad(day)}`;
                const isToday = dateStr === todayStr;
                const isSelected = dateStr === selectedDate;
                const hasRem = reminders.some((r) => r.remindDate === dateStr && !r.isCompleted);
                const hasBook = bookings.some((b) => b.dateStr === dateStr);
                const hasBday = birthdays.some((b) => b.month === month && b.day === day);

                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => setSelectedDate(dateStr)}
                    className={`h-14 sm:h-16 rounded-lg border p-1.5 flex flex-col items-center justify-between transition-colors cursor-pointer ${
                      isSelected
                        ? "border-orange-500 bg-orange-50 text-orange-950 font-bold"
                        : isToday
                        ? "border-zinc-900 bg-zinc-100 font-semibold"
                        : "border-zinc-200 bg-white hover:bg-zinc-50"
                    }`}
                  >
                    <span className="text-xs sm:text-sm">{day}</span>
                    <div className="flex items-center gap-1">
                      {hasRem && <span className="h-1.5 w-1.5 rounded-full bg-orange-500" title="Reminder" />}
                      {hasBook && <span className="h-1.5 w-1.5 rounded-full bg-sky-500" title="Booking" />}
                      {hasBday && <span className="h-1.5 w-1.5 rounded-full bg-pink-500" title="Birthday" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-4 pt-4 mt-4 border-t border-zinc-200 text-xs text-zinc-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-orange-500" /> Reminder
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-sky-500" /> Booking
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-pink-500" /> Birthday
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Right Panel: Selected Date + Add Reminder */}
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <BellPlus className="h-4 w-4 text-orange-500" />
                Add Reminder for {selectedDate}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddReminder} className="space-y-3">
                <div className="space-y-1">
                  <Label className="text-xs">Title *</Label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Call Arif for 3,000km oil change"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Type</Label>
                    <Select value={type} onChange={(e) => setType(e.target.value as typeof type)}>
                      <option value="GENERAL">General</option>
                      <option value="SERVICE_FOLLOWUP">Service Follow-up</option>
                      <option value="PAYMENT_DUE">Due Follow-up</option>
                      <option value="BIRTHDAY">Birthday</option>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Customer (Optional)</Label>
                    <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                      <option value="">None</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </Select>
                  </div>
                </div>
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional notes..."
                />
                <Button type="submit" className="w-full" disabled={saving}>
                  {saving ? "Saving..." : "Save Reminder"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Day Agenda */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Agenda for {selectedDate}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {selectedBirthdays.map((b) => (
                <div
                  key={`${b.kind}-${b.id}`}
                  className="rounded-lg border border-pink-200 bg-pink-50 p-3 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2">
                    <Cake className="h-4 w-4 text-pink-600 shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-pink-950">
                        {b.name}&apos;s Birthday!
                      </p>
                      <p className="text-xs text-pink-700">{b.kind}</p>
                    </div>
                  </div>
                  {b.phone && (
                    <a
                      href={`https://wa.me/${b.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
                        `Happy Birthday ${b.name}! Wishing you safe rides from Moto Bae Garage.`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Button size="sm" variant="outline" className="h-8 text-xs gap-1">
                        <MessageCircle className="h-3.5 w-3.5" /> Wish
                      </Button>
                    </a>
                  )}
                </div>
              ))}

              {selectedBookings.map((bk) => (
                <div
                  key={bk.id}
                  className="rounded-lg border border-sky-200 bg-sky-50 p-3 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold text-sky-950">
                      Booking: {bk.name} ({bk.bikeModel})
                    </p>
                    <p className="text-xs text-sky-700">Status: {bk.status}</p>
                  </div>
                  <Badge variant="info">{bk.status}</Badge>
                </div>
              ))}

              {selectedReminders.length === 0 &&
                selectedBirthdays.length === 0 &&
                selectedBookings.length === 0 && (
                  <p className="text-sm text-zinc-500">Nothing scheduled for this date.</p>
                )}

              {selectedReminders.map((r) => (
                <div
                  key={r.id}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => handleToggle(r.id)}
                    className="flex items-start gap-2.5 text-left flex-1 cursor-pointer"
                  >
                    <CheckCircle2
                      className={`h-4 w-4 mt-0.5 shrink-0 ${
                        r.isCompleted ? "text-emerald-600" : "text-zinc-400"
                      }`}
                    />
                    <div>
                      <p
                        className={`text-sm font-medium ${
                          r.isCompleted ? "line-through text-zinc-400" : "text-zinc-950"
                        }`}
                      >
                        {r.title}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {r.type}
                        {r.customerName ? ` • ${r.customerName}` : ""}
                        {r.notes ? ` • ${r.notes}` : ""}
                      </p>
                    </div>
                  </button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-zinc-400 hover:text-red-600"
                    onClick={() => handleDelete(r.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Birthdays This Month & Quick Set */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Cake className="h-4 w-4 text-pink-500" />
              Birthdays in {monthName} ({monthBirthdays.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {monthBirthdays.length === 0 ? (
              <p className="text-sm text-zinc-500">No birthdays this month.</p>
            ) : (
              monthBirthdays.map((b) => (
                <div
                  key={`${b.kind}-${b.id}`}
                  className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm"
                >
                  <div>
                    <span className="font-semibold text-zinc-950">{b.name}</span>{" "}
                    <span className="text-xs text-zinc-500">
                      ({b.kind} • {pad(b.day)}/{pad(b.month)})
                    </span>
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
                      Send Wish
                    </a>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Save Customer Birthday</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveBirthday} className="flex flex-col sm:flex-row gap-2">
              <Select
                value={bdayCustomerId}
                onChange={(e) => setBdayCustomerId(e.target.value)}
                className="flex-1"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </Select>
              <Input
                type="date"
                value={bdayDate}
                onChange={(e) => setBdayDate(e.target.value)}
                className="sm:w-44"
                required
              />
              <Button type="submit" disabled={saving}>
                Save
              </Button>
            </form>
            <p className="text-xs text-zinc-500 mt-2">
              Birthdays automatically appear on the calendar and trigger a notification in the Bell on that day.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
