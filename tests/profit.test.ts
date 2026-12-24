import { describe, it, expect } from "vitest";
import {
  bdtToPaisa,
  calculateProfitSummary,
  formatBdt,
} from "../src/lib/money";
import { getMonthComparisonRanges } from "../src/lib/timezone";

describe("Money & Profit Calculations", () => {
  it("converts BDT to integer paisa without floating point drift", () => {
    expect(bdtToPaisa("19.99")).toBe(1999);
    expect(bdtToPaisa(1450)).toBe(145000);
    expect(formatBdt(145000)).toBe("৳1,450");
    expect(formatBdt(1999)).toBe("৳19.99");
  });

  it("calculates revenue, gross profit, and net profit correctly", () => {
    const result = calculateProfitSummary({
      partsSalesPaisa: 500000, // ৳5,000
      serviceChargesPaisa: 200000, // ৳2,000
      discountsPaisa: 50000, // ৳500
      returnsPaisa: 100000, // ৳1,000
      cogsPaisa: 300000, // ৳3,000
      expensesPaisa: 120000, // ৳1,200 (operating + salaries, NOT stock purchases)
    });

    // Revenue = 5000 + 2000 - 500 - 1000 = 5500 (550000 paisa)
    expect(result.revenuePaisa).toBe(550000);
    // Gross profit = 5500 - 3000 = 2500 (250000 paisa)
    expect(result.grossProfitPaisa).toBe(250000);
    // Net profit = 2500 - 1200 = 1300 (130000 paisa)
    expect(result.netProfitPaisa).toBe(130000);
  });

  it("compares unfinished month against same number of days in previous month", () => {
    const dec10 = new Date("2026-12-10T12:00:00+06:00");
    const ranges = getMonthComparisonRanges(dec10);
    expect(ranges.daysElapsed).toBe(10);
    expect(ranges.currentStart.toISOString()).toBe(
      new Date("2026-12-01T00:00:00+06:00").toISOString()
    );
    expect(ranges.previousStart.toISOString()).toBe(
      new Date("2026-11-01T00:00:00+06:00").toISOString()
    );
    expect(ranges.previousEnd.toISOString()).toBe(
      new Date("2026-11-11T00:00:00+06:00").toISOString()
    );
  });
});
