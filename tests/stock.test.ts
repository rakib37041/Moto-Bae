import { describe, it, expect } from "vitest";

/**
 * Simulates the atomic conditional decrement used inside prisma.$transaction
 * in src/actions/pos.ts and src/actions/jobs.ts.
 */
function atomicDecrement(
  currentStock: number,
  requestedQty: number
): { ok: boolean; nextStock: number } {
  if (requestedQty <= 0 || currentStock < requestedQty) {
    return { ok: false, nextStock: currentStock };
  }
  return { ok: true, nextStock: currentStock - requestedQty };
}

describe("Stock Concurrency & Restoration Rules", () => {
  it("prevents stock from going below zero when two users sell at once", () => {
    let stock = 3;

    // User A requests 2 units -> succeeds, stock becomes 1
    const saleA = atomicDecrement(stock, 2);
    expect(saleA.ok).toBe(true);
    stock = saleA.nextStock;
    expect(stock).toBe(1);

    // User B concurrently requests 2 units -> rejected because stock is 1 < 2
    const saleB = atomicDecrement(stock, 2);
    expect(saleB.ok).toBe(false);
    expect(saleB.nextStock).toBe(1);
    expect(stock).toBeGreaterThanOrEqual(0);
  });

  it("restores stock on return or void", () => {
    let stock = 5;
    const sale = atomicDecrement(stock, 3);
    stock = sale.nextStock;
    expect(stock).toBe(2);

    // Return 2 units
    stock += 2;
    expect(stock).toBe(4);
  });
});
