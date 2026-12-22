/**
 * calculus.js
 * Numerical differentiation, integration, limits & gradients.
 */

function assertFn(fn) {
  if (typeof fn !== "function") {
    throw new Error("Expected a valid mathematical function.");
  }
}

export function derivative(fn, x, h = 1e-6) {
  assertFn(fn);
  if (h <= 0) throw new Error("Step size h must be positive.");
  return (fn(x + h) - fn(x - h)) / (2 * h);
}

export function secondDerivative(fn, x, h = 1e-4) {
  assertFn(fn);
  if (h <= 0) throw new Error("Step size h must be positive.");
  return (fn(x + h) - 2 * fn(x) + fn(x - h)) / (h * h);
}

/**
 * Numerical definite integral using Simpson's rule.
 */
export function integrate(fn, a, b, segments = 1000) {
  assertFn(fn);
  let n = Math.max(2, Math.trunc(segments));
  if (n % 2 !== 0) n += 1;

  const h = (b - a) / n;
  let sum = fn(a) + fn(b);

  for (let i = 1; i < n; i++) {
    const x = a + i * h;
    sum += (i % 2 === 0 ? 2 : 4) * fn(x);
  }
  return (h / 3) * sum;
}

export function limit(fn, x, side = "both", h = 1e-6) {
  assertFn(fn);
  const left = fn(x - h);
  const right = fn(x + h);

  if (side === "left") return left;
  if (side === "right") return right;
  if (Math.abs(left - right) > 1e-3) {
    return { exists: false, left, right };
  }
  return { exists: true, value: (left + right) / 2, left, right };
}

export function gradient(fn, point, h = 1e-6) {
  assertFn(fn);
  if (!Array.isArray(point) || point.length === 0) {
    throw new Error("Point must be a non-empty array of numbers.");
  }
  return point.map((_, i) => {
    const plus = [...point];
    const minus = [...point];
    plus[i] += h;
    minus[i] -= h;
    return (fn(plus) - fn(minus)) / (2 * h);
  });
}
