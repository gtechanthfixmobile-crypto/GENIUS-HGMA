/**
 * statistics.js
 * Descriptive statistics, variance, standard deviation & linear regression.
 */

function assertDataset(data, name = "dataset") {
  if (
    !Array.isArray(data) ||
    data.length === 0 ||
    !data.every((n) => typeof n === "number" && Number.isFinite(n))
  ) {
    throw new Error(`Invalid ${name}: expected a non-empty array of finite numbers.`);
  }
}

export function mean(data) {
  assertDataset(data);
  return data.reduce((sum, v) => sum + v, 0) / data.length;
}

export function median(data) {
  assertDataset(data);
  const sorted = [...data].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

export function mode(data) {
  assertDataset(data);
  const counts = new Map();
  let maxCount = 0;
  for (const val of data) {
    const next = (counts.get(val) || 0) + 1;
    counts.set(val, next);
    if (next > maxCount) maxCount = next;
  }
  return [...counts.entries()]
    .filter(([, count]) => count === maxCount)
    .map(([val]) => val);
}

export function variance(data, sample = true) {
  assertDataset(data);
  if (sample && data.length < 2) {
    throw new Error("Sample variance requires at least 2 data points.");
  }
  const avg = mean(data);
  const sqDiffSum = data.reduce((sum, v) => sum + Math.pow(v - avg, 2), 0);
  return sqDiffSum / (sample ? data.length - 1 : data.length);
}

export function stdDev(data, sample = true) {
  return Math.sqrt(variance(data, sample));
}

export function linearRegression(xs, ys) {
  assertDataset(xs, "x values");
  assertDataset(ys, "y values");
  if (xs.length !== ys.length || xs.length < 2) {
    throw new Error("Linear regression requires two equal-length arrays with at least 2 points.");
  }
  const xMean = mean(xs);
  const yMean = mean(ys);

  let numerator = 0;
  let denominator = 0;
  for (let i = 0; i < xs.length; i++) {
    const dx = xs[i] - xMean;
    numerator += dx * (ys[i] - yMean);
    denominator += dx * dx;
  }
  if (denominator === 0) {
    throw new Error("Cannot compute linear regression: all x values are identical.");
  }

  const slope = numerator / denominator;
  const intercept = yMean - slope * xMean;
  return {
    slope,
    intercept,
    predict: (x) => slope * x + intercept
  };
}
