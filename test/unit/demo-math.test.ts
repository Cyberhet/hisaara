import { describe, it, expect } from "vitest";
import { earnedPaise, outstandingPaise, rateDiscrepancyPaise, paymentDiscrepancyPaise } from "@/lib/drift";
import { trueEarnings } from "@/lib/insights";

// Reproduces the exact numbers from the mandatory hackathon demo script.
describe("mandatory demo script math", () => {
  const agreedValuePaise = 72000; // 40 kurte * Rs 18
  const unitRatePaise = 1800;
  const deliveredQuantity = 35;

  it("agreed value is Rs 720", () => {
    expect(agreedValuePaise).toBe(72000);
  });

  it("earned after 35 delivered is Rs 630", () => {
    expect(earnedPaise(deliveredQuantity, unitRatePaise)).toBe(63000);
  });

  it("outstanding after Rs 300 received is Rs 330", () => {
    const earned = earnedPaise(deliveredQuantity, unitRatePaise);
    expect(outstandingPaise(earned, 30000)).toBe(33000);
  });

  it("remaining pieces is 5", () => {
    expect(40 - deliveredQuantity).toBe(5);
  });

  it("conflicting rate of Rs 15 flags a Rs 120 full-order discrepancy", () => {
    expect(rateDiscrepancyPaise(1800, 1500, 40)).toBe(12000);
  });

  it("conflicting payment claim of Rs 400 flags a Rs 100 discrepancy", () => {
    expect(paymentDiscrepancyPaise(30000, 40000)).toBe(10000);
  });

  it("settlement of Rs 330 brings outstanding to zero", () => {
    const earned = earnedPaise(deliveredQuantity, unitRatePaise);
    const totalPaid = 30000 + 33000;
    expect(outstandingPaise(earned, totalPaid)).toBe(0);
  });

  it("effective hourly earnings is Rs 71.25 after work expenses", () => {
    const gross = earnedPaise(deliveredQuantity, unitRatePaise); // 63000 (Rs 630)
    const workExpenses = 6000; // Rs 60
    const result = trueEarnings(gross, workExpenses, 8);
    expect(result.netPaise).toBe(57000);
    expect(result.effectiveHourlyPaise).toBeCloseTo(7125, 5); // Rs 71.25 in paise
  });
});
