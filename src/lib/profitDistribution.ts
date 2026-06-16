/**
 * Generate an array of `count` random profit values that sum to exactly `totalProfit`.
 * Each value is rounded to 2 decimal places; rounding error is corrected on the last item.
 */
export function generateProfitDistribution(totalProfit: number, count: number): number[] {
  if (count <= 0) return [];
  if (count === 1) return [Math.round(totalProfit * 100) / 100];

  // Generate random weights
  const weights: number[] = [];
  for (let i = 0; i < count; i++) {
    weights.push(Math.random() + 0.1); // avoid zero
  }
  const weightSum = weights.reduce((a, b) => a + b, 0);

  // Distribute proportionally and round
  const distribution: number[] = [];
  let runningTotal = 0;
  for (let i = 0; i < count - 1; i++) {
    const value = Math.round((weights[i] / weightSum) * totalProfit * 100) / 100;
    distribution.push(value);
    runningTotal += value;
  }

  // Last order gets the remainder to ensure exact total
  const lastValue = Math.round((totalProfit - runningTotal) * 100) / 100;
  distribution.push(lastValue);

  return distribution;
}
