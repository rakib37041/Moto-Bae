import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { bdPhoneSchema } from "@/lib/validations/common";

const bookingSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(100),
  phone: bdPhoneSchema,
  bikeModel: z.string().trim().min(2, "Bike model is required").max(100),
  problem: z.string().trim().min(5, "Describe the problem or service needed").max(500),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid date"),
  website: z.string().optional(), // Honeypot field
});

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const ipHash = crypto.createHash("sha256").update(ip).digest("hex").slice(0, 16);

  const rl = checkRateLimit(`booking:${ipHash}`, 5, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = bookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid booking details" },
      { status: 400 }
    );
  }

  // Honeypot check: bots often fill hidden fields
  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    return NextResponse.json({ success: true });
  }

  const preferredDate = new Date(`${parsed.data.preferredDate}T09:00:00+06:00`);
  if (Number.isNaN(preferredDate.getTime())) {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  }

  await prisma.booking.create({
    data: {
      name: parsed.data.name,
      phone: parsed.data.phone,
      bikeModel: parsed.data.bikeModel,
      problem: parsed.data.problem,
      preferredDate,
      ipHash,
    },
  });

  return NextResponse.json({
    success: true,
    message: "Booking received! We will confirm via phone shortly.",
  });
}
