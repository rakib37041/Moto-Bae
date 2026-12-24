import { z } from "zod";
import { moneyBdtSchema, paymentMethodSchema } from "./common";

export const createSaleSchema = z.object({
  customerId: z.string().optional().or(z.literal("")),
  customerName: z.string().trim().optional().or(z.literal("")),
  customerPhone: z.string().trim().optional().or(z.literal("")),
  discountBdt: moneyBdtSchema.default(0),
  paidBdt: moneyBdtSchema.default(0),
  paymentMethod: paymentMethodSchema.default("CASH"),
  items: z
    .array(
      z.object({
        partId: z.string().min(1),
        quantity: z.coerce.number().int().min(1),
      })
    )
    .min(1, "Cart is empty"),
});

export const saleReturnSchema = z.object({
  saleId: z.string().min(1),
  reason: z.string().trim().min(3, "Return reason is required").max(250),
  items: z
    .array(
      z.object({
        saleItemId: z.string().min(1),
        quantity: z.coerce.number().int().min(1),
      })
    )
    .min(1, "Select at least one item to return"),
});
