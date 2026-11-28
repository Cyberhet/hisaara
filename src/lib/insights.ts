/** True Earnings and Fair Rate Calculator — pure financial math, paise in/out. */

export function trueEarnings(grossPaise: number, workExpensesPaise: number, totalHours: number) {
  const netPaise = grossPaise - workExpensesPaise;
  const effectiveHourlyPaise = totalHours > 0 ? Math.round((netPaise / totalHours) * 100) / 100 : 0;
  return { grossPaise, workExpensesPaise, netPaise, effectiveHourlyPaise };
}

export function estimateProfitability(input: {
  quantity: number;
  unitRatePaise: number;
  expectedExpensesPaise: number;
  expectedHours: number;
}) {
  const grossPaise = Math.round(input.quantity * input.unitRatePaise);
  const netPaise = grossPaise - input.expectedExpensesPaise;
  const hourlyPaise = input.expectedHours > 0 ? Math.round((netPaise / input.expectedHours) * 100) / 100 : 0;
  return { grossPaise, netPaise, hourlyPaise };
}

export function requiredPieceRatePaise(input: {
  targetHourlyPaise: number;
  expectedHours: number;
  quantity: number;
  expectedExpensesPaise: number;
}): number {
  if (input.quantity <= 0) return 0;
  const targetNetPaise = input.targetHourlyPaise * input.expectedHours;
  const grossNeededPaise = targetNetPaise + input.expectedExpensesPaise;
  return Math.round((grossNeededPaise / input.quantity) * 100) / 100;
}
