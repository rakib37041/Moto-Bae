import { z } from "zod";
import { moneyBdtSchema, paymentMethodSchema } from "./common";

export const partSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Part name is required").max(150),
  sku: z.string().trim().min(2, "SKU is required").max(60),
  barcode: z.string().trim().max(60).optional().or(z.literal("")),
  categoryId: z.string().min(1, "Category is required"),
  brand: z.string().trim().max(80).optional().or(z.literal("")),
  compatibleModels: z.string().trim().optional().default(""),
  costPriceBdt: moneyBdtSchema,
  sellingPriceBdt: moneyBdtSchema,
  quantity: z.coerce.number().int().min(0, "Quantity cannot be negative").default(0),
  minStockLevel: z.coerce.number().int().min(0).default(3),
  imageUrl: z.string().trim().optional().or(z.literal("")),
});

export const stockAdjustSchema = z.object({
  partId: z.string().min(1),
  delta: z.coerce.number().int().refine((v) => v !== 0, "Adjustment cannot be zero"),
  reason: z.string().trim().min(3, "Please provide a reason").max(250),
});

export const supplierSchema = z.object({
  name: z.string().trim().min(2, "Supplier name is required").max(120),
  phone: z.string().trim().max(25).optional().or(z.literal("")),
  address: z.string().trim().max(200).optional().or(z.literal("")),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
});

export const purchaseSchema = z.object({
  supplierId: z.string().min(1, "Select a supplier"),
  invoiceNo: z.string().trim().min(2, "Invoice number is required").max(60),
  paidBdt: moneyBdtSchema,
  notes: z.string().trim().max(300).optional().or(z.literal("")),
  items: z
    .array(
      z.object({
        partId: z.string().min(1),
        quantity: z.coerce.number().int().min(1, "Qty must be at least 1"),
        unitCostBdt: moneyBdtSchema,
      })
    )
    .min(1, "Add at least one part"),
});

export const supplierPaymentSchema = z.object({
  supplierId: z.string().min(1),
  amountBdt: moneyBdtSchema.refine((v) => v > 0, "Amount must be greater than 0"),
  method: paymentMethodSchema,
  notes: z.string().trim().max(250).optional().or(z.literal("")),
});
