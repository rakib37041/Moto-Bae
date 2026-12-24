import { z } from "zod";

export const bdPhoneSchema = z
  .string()
  .trim()
  .min(10, "Phone number must be at least 10 digits")
  .max(20, "Phone number is too long")
  .regex(/^[+0-9\-\s]+$/, "Invalid phone number format");

export const moneyBdtSchema = z
  .union([z.number(), z.string()])
  .transform((val) => {
    const str = String(val).trim();
    if (!/^\d+(\.\d{1,2})?$/.test(str)) {
      throw new Error("Enter a valid non-negative amount");
    }
    const [whole, frac = ""] = str.split(".");
    return parseInt(whole, 10) * 100 + parseInt(frac.padEnd(2, "0"), 10);
  });

export const paymentMethodSchema = z.enum(["CASH", "BKASH", "NAGAD", "CARD"]);

export const voidReasonSchema = z.object({
  reason: z.string().trim().min(3, "Please enter a reason (min 3 characters)").max(300),
});
