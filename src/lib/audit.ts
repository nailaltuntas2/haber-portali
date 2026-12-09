import { db } from "./db";
import { clientIp } from "./request";
import type { Prisma } from "@prisma/client";

export async function audit(
  userId: string | null,
  action: string,
  opts: { entityType?: string; entityId?: string; summary?: string; details?: Prisma.InputJsonValue } = {},
) {
  try {
    await db.auditLog.create({ data: { userId, action, ...opts, ip: await clientIp().catch(() => null) } });
  } catch (e) {
    console.error("[audit]", e);
  }
}
