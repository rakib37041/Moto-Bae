"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/rbac";
import { bdPhoneSchema } from "@/lib/validations/common";

export async function updateCustomerPhone(phoneInput: string) {
  const user = await requireUser();
  const parsed = bdPhoneSchema.safeParse(phoneInput);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid phone number" };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { phone: parsed.data },
  });

  revalidatePath("/portal");
  return { success: true };
}
