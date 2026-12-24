"use server";

import { revalidatePath } from "next/cache";
import { hashPassword } from "better-auth/crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/rbac";
import { writeAuditLog } from "@/lib/audit";
import { moneyBdtSchema, paymentMethodSchema, voidReasonSchema } from "@/lib/validations/common";
import { createUserSchema } from "@/lib/validations/auth";

const expenseSchema = z.object({
  categoryId: z.string().min(1, "Select a category"),
  title: z.string().trim().min(2, "Title is required").max(150),
  amountBdt: moneyBdtSchema.refine((v) => v > 0, "Amount must be > 0"),
  method: paymentMethodSchema.default("CASH"),
  receiptUrl: z.string().trim().optional().or(z.literal("")),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
});

export async function createExpense(input: unknown) {
  const user = await requireApiRole(["OWNER", "MANAGER"]);
  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid expense" };
  }

  const d = parsed.data;
  const expense = await prisma.expense.create({
    data: {
      categoryId: d.categoryId,
      title: d.title,
      amountPaisa: d.amountBdt,
      method: d.method,
      receiptUrl: d.receiptUrl || null,
      notes: d.notes || null,
      createdById: user.id,
    },
  });

  await writeAuditLog({
    userId: user.id,
    action: "EXPENSE_CREATED",
    entityType: "Expense",
    entityId: expense.id,
    details: { title: d.title, amountPaisa: d.amountBdt, method: d.method },
  });

  revalidatePath("/admin/expenses");
  revalidatePath("/admin");
  return { success: true };
}

export async function createExpenseCategory(name: string) {
  const user = await requireApiRole(["OWNER", "MANAGER"]);
  const clean = name.trim();
  if (clean.length < 2) return { error: "Category name too short" };

  try {
    const cat = await prisma.expenseCategory.create({ data: { name: clean } });
    await writeAuditLog({
      userId: user.id,
      action: "EXPENSE_CATEGORY_CREATED",
      entityType: "ExpenseCategory",
      entityId: cat.id,
      details: { name: clean },
    });
    revalidatePath("/admin/expenses");
    return { success: true, category: cat };
  } catch {
    return { error: "Category already exists" };
  }
}

export async function voidExpense(expenseId: string, reasonInput: string) {
  const user = await requireApiRole(["OWNER", "MANAGER"]);
  const parsed = voidReasonSchema.safeParse({ reason: reasonInput });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || "Reason required" };

  await prisma.expense.update({
    where: { id: expenseId },
    data: { isVoided: true, voidReason: parsed.data.reason, voidedAt: new Date() },
  });

  await writeAuditLog({
    userId: user.id,
    action: "EXPENSE_VOIDED",
    entityType: "Expense",
    entityId: expenseId,
    details: { reason: parsed.data.reason },
  });

  revalidatePath("/admin/expenses");
  revalidatePath("/admin");
  return { success: true };
}

const staffPaySchema = z.object({
  userId: z.string().min(1),
  type: z.enum(["SALARY", "ADVANCE", "BONUS"]),
  amountBdt: moneyBdtSchema.refine((v) => v > 0, "Amount must be > 0"),
  method: paymentMethodSchema.default("CASH"),
  notes: z.string().trim().max(250).optional().or(z.literal("")),
});

export async function recordStaffPayment(input: unknown) {
  const user = await requireApiRole(["OWNER"]);
  const parsed = staffPaySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid staff payment" };
  }

  const d = parsed.data;
  const sp = await prisma.staffPayment.create({
    data: {
      userId: d.userId,
      type: d.type,
      amountPaisa: d.amountBdt,
      method: d.method,
      notes: d.notes || null,
      createdById: user.id,
    },
  });

  await writeAuditLog({
    userId: user.id,
    action: "STAFF_PAYMENT",
    entityType: "StaffPayment",
    entityId: sp.id,
    details: { staffUserId: d.userId, type: d.type, amountPaisa: d.amountBdt },
  });

  revalidatePath("/admin/staff");
  revalidatePath("/admin");
  return { success: true };
}

const closingSchema = z.object({
  closingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  openingCashBdt: moneyBdtSchema,
  cashInPaisa: z.number().int(),
  cashOutPaisa: z.number().int(),
  countedCashBdt: moneyBdtSchema,
  notes: z.string().trim().max(300).optional().or(z.literal("")),
});

export async function submitDailyClosing(input: unknown) {
  const user = await requireApiRole(["OWNER", "MANAGER"]);
  const parsed = closingSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid closing data" };
  }

  const d = parsed.data;
  const expectedCashPaisa = d.openingCashBdt + d.cashInPaisa - d.cashOutPaisa;
  const differencePaisa = d.countedCashBdt - expectedCashPaisa;

  const closing = await prisma.dailyClosing.upsert({
    where: { closingDate: d.closingDate },
    update: {
      openingCashPaisa: d.openingCashBdt,
      cashInPaisa: d.cashInPaisa,
      cashOutPaisa: d.cashOutPaisa,
      expectedCashPaisa,
      countedCashPaisa: d.countedCashBdt,
      differencePaisa,
      notes: d.notes || null,
      closedById: user.id,
    },
    create: {
      closingDate: d.closingDate,
      openingCashPaisa: d.openingCashBdt,
      cashInPaisa: d.cashInPaisa,
      cashOutPaisa: d.cashOutPaisa,
      expectedCashPaisa,
      countedCashPaisa: d.countedCashBdt,
      differencePaisa,
      notes: d.notes || null,
      closedById: user.id,
    },
  });

  await writeAuditLog({
    userId: user.id,
    action: "DAILY_CLOSING",
    entityType: "DailyClosing",
    entityId: closing.id,
    details: { closingDate: d.closingDate, expectedCashPaisa, countedCashPaisa: d.countedCashBdt, differencePaisa },
  });

  revalidatePath("/admin/closing");
  return { success: true };
}

export async function updateGarageSettings(input: {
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
}) {
  const user = await requireApiRole(["OWNER"]);
  await prisma.garageSettings.upsert({
    where: { id: "default" },
    update: input,
    create: { id: "default", ...input },
  });
  await writeAuditLog({
    userId: user.id,
    action: "SETTINGS_UPDATED",
    entityType: "GarageSettings",
    entityId: "default",
    details: { name: input.name },
  });
  revalidatePath("/admin/settings");
  revalidatePath("/");
  return { success: true };
}

export async function createStaffUser(input: unknown) {
  const admin = await requireApiRole(["OWNER"]);
  const parsed = createUserSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid user data" };
  }

  const d = parsed.data;
  const passwordHash = await hashPassword(d.password);
  const salaryPaisa = Math.round(Number(d.baseSalaryBdt || 0) * 100);
  const userId = `usr_${Date.now()}`;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.user.create({
        data: {
          id: userId,
          name: d.name,
          email: d.email.toLowerCase(),
          emailVerified: true,
          role: d.role,
          phone: d.phone || null,
          baseSalaryPaisa: salaryPaisa,
          isActive: true,
        },
      });
      await tx.account.create({
        data: {
          id: `acc_${userId}`,
          accountId: d.email.toLowerCase(),
          providerId: "credential",
          userId,
          password: passwordHash,
        },
      });
      await writeAuditLog({
        tx,
        userId: admin.id,
        action: "USER_CREATED",
        entityType: "User",
        entityId: userId,
        details: { email: d.email, role: d.role },
      });
    });

    revalidatePath("/admin/settings");
    revalidatePath("/admin/staff");
    return { success: true };
  } catch {
    return { error: "A user with this email already exists" };
  }
}
