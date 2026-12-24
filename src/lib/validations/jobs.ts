import { z } from "zod";
import { bdPhoneSchema, moneyBdtSchema, paymentMethodSchema } from "./common";

export const createJobSchema = z.object({
  customerName: z.string().trim().min(2, "Customer name is required").max(120),
  customerPhone: bdPhoneSchema,
  registrationNo: z.string().trim().min(2, "Bike registration number is required").max(60),
  bikeModel: z.string().trim().min(2, "Bike model is required").max(100),
  mileage: z.coerce.number().int().min(0).optional(),
  problem: z.string().trim().min(3, "Problem description is required").max(500),
  assignedMechanicId: z.string().optional().or(z.literal("")),
  labourChargeBdt: moneyBdtSchema.default(0),
  bookingId: z.string().optional(),
});

export const addJobPartSchema = z.object({
  jobId: z.string().min(1),
  partId: z.string().min(1),
  quantity: z.coerce.number().int().min(1),
});

export const jobPaymentSchema = z.object({
  jobId: z.string().min(1),
  amountBdt: moneyBdtSchema.refine((v) => v > 0, "Amount must be > 0"),
  method: paymentMethodSchema,
  notes: z.string().trim().max(200).optional().or(z.literal("")),
});

export const dueCollectionSchema = z.object({
  customerId: z.string().min(1),
  targetType: z.enum(["SALE", "JOB"]),
  targetId: z.string().min(1),
  amountBdt: moneyBdtSchema.refine((v) => v > 0, "Amount must be > 0"),
  method: paymentMethodSchema,
  notes: z.string().trim().max(200).optional().or(z.literal("")),
});
