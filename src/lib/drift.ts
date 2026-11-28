/** Promise Drift Detector + Hisaab Milao reconciliation math.
 * These never mutate the original agreement — they only measure the gap
 * between what was recorded and what a party is now claiming. */

export function rateDiscrepancyPaise(originalRatePaise: number, claimedRatePaise: number, quantity: number): number {
  return Math.round((originalRatePaise - claimedRatePaise) * quantity);
}

export function paymentDiscrepancyPaise(recordedTotalPaise: number, claimedAmountPaise: number): number {
  return Math.abs(recordedTotalPaise - claimedAmountPaise);
}

export function earnedPaise(deliveredQuantity: number, unitRatePaise: number): number {
  return Math.round(deliveredQuantity * unitRatePaise);
}

export function outstandingPaise(earnedAmountPaise: number, totalPaidPaise: number): number {
  return earnedAmountPaise - totalPaidPaise;
}
