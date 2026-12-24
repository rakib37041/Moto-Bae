import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";

export async function writeAuditLog(params: {
  tx?: Prisma.TransactionClient;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  details: Prisma.InputJsonValue;
}) {
  const db = params.tx ?? prisma;
  await db.auditLog.create({
    data: {
      userId: params.userId,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      details: params.details,
    },
  });
}
