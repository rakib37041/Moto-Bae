"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/rbac";

const reminderSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(150),
  remindDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid date required"),
  type: z.enum(["GENERAL", "SERVICE_FOLLOWUP", "BIRTHDAY", "PAYMENT_DUE"]).default("GENERAL"),
  customerId: z.string().optional().or(z.literal("")),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
});

export async function createReminder(input: unknown) {
  const user = await requireApiRole(["OWNER", "MANAGER", "STAFF"]);
  const parsed = reminderSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid reminder" };
  }

  const d = parsed.data;
  const remindAt = new Date(`${d.remindDate}T09:00:00+06:00`);

  await prisma.reminder.create({
    data: {
      title: d.title,
      remindAt,
      type: d.type,
      customerId: d.customerId || null,
      notes: d.notes || null,
      createdById: user.id,
    },
  });

  revalidatePath("/admin/calendar");
  revalidatePath("/admin");
  return { success: true };
}

export async function toggleReminderComplete(id: string) {
  await requireApiRole(["OWNER", "MANAGER", "STAFF"]);
  const r = await prisma.reminder.findUniqueOrThrow({ where: { id } });
  await prisma.reminder.update({
    where: { id },
    data: { isCompleted: !r.isCompleted },
  });
  revalidatePath("/admin/calendar");
  revalidatePath("/admin");
  return { success: true };
}

export async function deleteReminder(id: string) {
  await requireApiRole(["OWNER", "MANAGER", "STAFF"]);
  await prisma.reminder.delete({ where: { id } });
  revalidatePath("/admin/calendar");
  revalidatePath("/admin");
  return { success: true };
}

export async function setCustomerBirthDate(customerId: string, birthDateStr: string) {
  await requireApiRole(["OWNER", "MANAGER", "STAFF"]);
  const birthDate = birthDateStr ? new Date(`${birthDateStr}T00:00:00+06:00`) : null;
  await prisma.customer.update({
    where: { id: customerId },
    data: { birthDate },
  });
  revalidatePath("/admin/calendar");
  revalidatePath(`/admin/customers/${customerId}`);
  return { success: true };
}
